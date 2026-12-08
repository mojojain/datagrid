import { getMessages } from "../locales/index.js";
import { isRecordValid } from "@datagrid/core/validation";
import { readChartResponse } from "@datagrid/charts/data";
import { groupPathKey } from "../data/grid-layout.js";

// Consumer APIs do not need a registered demo label.
export function recordLabels(config) {
  const { apiName, subject } = getMessages(config.formatting?.locale).records;
  return config.labels ?? { apiName, subject };
}

// Reject malformed or duplicate rows before handing them to the grid.
export function validateRecordRows(rows, config) {
  const placeholders = getMessages(config.formatting?.locale);
  if (!Array.isArray(rows) || !rows.every((row) => isRecordValid(row, config)) ||
      new Set(rows.map((row) => row[config.rowId])).size !== rows.length) {
    throw new Error(placeholders.errors.invalidData(recordLabels(config).apiName));
  }
  return rows;
}

// Fetch records and validate their shape and IDs against the dataset config.
async function fetchPayload(url, signal, config, options) {
  const placeholders = getMessages(config?.formatting?.locale);
  if (!config) throw new Error(placeholders.configuration.configObject);
  const labels = recordLabels(config);
  const response = await fetch(url, { ...options, signal });
  if (!response.ok) {
    throw new Error(placeholders.errors.http(response.status, labels.subject));
  }

  let payload;
  try {
    payload = await response.json();
  } catch (error) {
    throw new Error(placeholders.errors.invalidJson(labels.apiName), { cause: error });
  }

  const rows = config.api.dataKey ? payload?.[config.api.dataKey] : payload;
  return { rows: validateRecordRows(rows, config), payload };
}

export async function fetchRecords(url, signal, config) {
  return (await fetchPayload(url, signal, config)).rows;
}

// Add grid query parameters to the API URL, not the browser address bar.
export function recordPageUrl(url, query, parameters = {}) {
  const [path, existing = ""] = url.split("?");
  const params = new URLSearchParams(existing);
  params.set("query", query);
  for (const [key, value] of Object.entries(parameters)) params.set(key, value);
  return `${path}?${params}`;
}

function aggregateResult(payload, query, config) {
  const placeholders = getMessages(config.formatting?.locale);
  const expected = Object.keys(query.aggregations ?? {});
  const values = payload.aggregates;
  if (expected.length && (!values || typeof values !== "object" || Array.isArray(values) ||
      !expected.every((id) => Object.hasOwn(values, id) && (values[id] === null || Number.isFinite(values[id]))))) {
    throw new Error(placeholders.errors.invalidData(recordLabels(config).apiName));
  }
  return values === undefined ? {} : { aggregates: values };
}

function groupedResult(payload, query, config, rows, total) {
  const placeholders = getMessages(config.formatting?.locale);
  if (!Array.isArray(query.groupBy)) return {};
  const groups = payload.groupAggregates;
  const expected = Object.keys(query.aggregations ?? {});
  const keys = new Map();
  if (!Array.isArray(groups) || !groups.every((group) => {
    if (!group || !Array.isArray(group.path) || !group.path.length || group.path.length > query.groupBy.length ||
        !group.path.every((part, index) => part && part.columnId === query.groupBy[index] &&
          (part.value === null || typeof part.value === "string" || typeof part.value === "boolean" || Number.isFinite(part.value))) ||
        !Number.isSafeInteger(group.count) || group.count < 1 || group.count > total ||
        !group.aggregates || Array.isArray(group.aggregates) || typeof group.aggregates !== "object" ||
        !expected.every((id) => Object.hasOwn(group.aggregates, id)) ||
        !Object.values(group.aggregates).every((value) => value === null || Number.isFinite(value))) return false;
    const key = groupPathKey(group.path);
    if (keys.has(key)) return false;
    keys.set(key, group);
    return true;
  })) throw new Error(placeholders.errors.invalidData(recordLabels(config).apiName));
  for (const row of rows) {
    const path = [];
    for (const id of query.groupBy) {
      const column = config.columns.find((item) => item.id === id);
      if (!column) throw new Error(placeholders.errors.invalidData(recordLabels(config).apiName));
      path.push({ columnId: id, value: (column.accessor ? column.accessor(row) : row[column.field]) ?? null });
      if (!keys.has(groupPathKey(path))) throw new Error(placeholders.errors.invalidData(recordLabels(config).apiName));
    }
  }
  return { groupAggregates: groups };
}

// Verify that the server's page metadata matches the request and returned rows.
export async function fetchRecordPage(url, query, signal, config) {
  const placeholders = getMessages(config.formatting?.locale);
  const { rows, payload } = await fetchPayload(recordPageUrl(url, query), signal, config);
  const pagination = payload?.pagination;
  const { pageSize } = JSON.parse(query);
  if (!pagination || !["total", "page", "pageCount", "start", "end"].every((key) =>
    Number.isSafeInteger(pagination[key])) || pagination.total < 0 ||
      pagination.page < 1 || pagination.page > pagination.pageCount ||
      pagination.pageCount !== Math.max(1, Math.ceil(pagination.total / pageSize)) ||
      pagination.start !== (pagination.total ? (pagination.page - 1) * pageSize + 1 : 0) ||
      pagination.end !== Math.min(pagination.page * pageSize, pagination.total) ||
      rows.length !== (pagination.total ? pagination.end - pagination.start + 1 : 0)) {
    throw new Error(placeholders.errors.invalidData(recordLabels(config).apiName));
  }
  return { rows, pagination, ...aggregateResult(payload, JSON.parse(query), config),
    ...groupedResult(payload, JSON.parse(query), config, rows, pagination.total) };
}

export async function saveRecord(row, column, value, config) {
  const placeholders = getMessages(config.formatting?.locale);
  const response = await fetch(config.api.updateUrl ?? config.api.url, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id: row[config.rowId], field: column.field, value }),
  });
  if (!response.ok) throw new Error(placeholders.edit.saveHttp(response.status));

  let payload;
  try {
    payload = await response.json();
  } catch (error) {
    throw new Error(placeholders.errors.invalidJson(
      recordLabels(config).apiName,
    ), { cause: error });
  }
  if (!isRecordValid(payload?.record, config) ||
      payload.record[config.rowId] !== row[config.rowId]) {
    throw new Error(placeholders.edit.invalidResponse);
  }
  config.onMutation?.(response.headers.get("X-Grid-History"));
  return payload.record;
}

async function bulkRequest(method, ids, config, changes = {}) {
  const placeholders = getMessages(config.formatting?.locale);
  const url = method === "PATCH"
    ? (config.api.bulkUrl ?? config.api.url)
    : (config.api.deleteUrl ?? config.api.url);
  const response = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ids, ...changes }),
  });
  if (!response.ok) throw new Error(placeholders.selection.http(response.status));
  try {
    return { payload: await response.json(), token: response.headers?.get("X-Grid-History") };
  } catch (error) {
    throw new Error(placeholders.errors.invalidJson(
      recordLabels(config).apiName,
    ), { cause: error });
  }
}

function matchingIds(expected, actual) {
  const selected = new Set(expected);
  return Array.isArray(actual) && actual.length === expected.length &&
    new Set(actual).size === expected.length && actual.every((id) => selected.has(id));
}

export async function bulkEditRecords(ids, column, value, config) {
  const placeholders = getMessages(config.formatting?.locale);
  const { payload, token } = await bulkRequest("PATCH", ids, config, { field: column.field, value });
  const records = payload?.records;
  if (!Array.isArray(records) ||
      !records.every((row) => isRecordValid(row, config) && row[column.field] === value) ||
      !matchingIds(ids, records.map((row) => row[config.rowId]))) {
    throw new Error(placeholders.selection.invalidResponse);
  }
  config.onMutation?.(token);
  return records;
}

/**
 * @typedef {{records: object[], failed: {id: string | number, message: string, retryable: boolean}[], retry?: object}} BulkUpdateResult
 */
export function normalizeBulkUpdate(result, ids, column, value, config) {
  const placeholders = getMessages(config.formatting?.locale);
  const records = Array.isArray(result) ? result : result?.records;
  const failed = Array.isArray(result) ? [] : result?.failed;
  if (!Array.isArray(records) || !Array.isArray(failed) ||
      !records.every((row) => isRecordValid(row, config) && Object.is(row[column.field], value)) ||
      !failed.every((item) => item && (typeof item.id === "string" || Number.isSafeInteger(item.id)) &&
        typeof item.message === "string" && item.message.trim() && typeof item.retryable === "boolean") ||
      !matchingIds(ids, [...records.map((row) => row[config.rowId]), ...failed.map((item) => item.id)])) {
    throw new Error(placeholders.selection.invalidResponse);
  }
  return { records, failed, ...(result?.retry === undefined ? {} : { retry: result.retry }) };
}

export async function deleteRecords(ids, config) {
  const placeholders = getMessages(config.formatting?.locale);
  const { payload, token } = await bulkRequest("DELETE", ids, config);
  if (!matchingIds(ids, payload?.deletedIds)) {
    throw new Error(placeholders.selection.invalidResponse);
  }
  config.onMutation?.(token);
  return payload.deletedIds;
}

export async function createRecord(values, config) {
  const placeholders = getMessages(config.formatting?.locale);
  const response = await fetch(config.api.createUrl ?? config.api.url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ values }),
  });
  if (!response.ok) throw new Error(placeholders.create.http(response.status));
  let payload;
  try {
    payload = await response.json();
  } catch (error) {
    throw new Error(placeholders.errors.invalidJson(
      recordLabels(config).apiName,
    ), { cause: error });
  }
  if (!isRecordValid(payload?.record, config)) throw new Error(placeholders.create.invalidResponse);
  config.onMutation?.(response.headers.get("X-Grid-History"));
  return payload.record;
}

function historyBinding(config, url) {
  const placeholders = getMessages(config.formatting?.locale);
  const listeners = new Set();
  return {
    config: { ...config, onMutation: (token) => {
      if (token) for (const listener of listeners) listener(token);
    } },
    subscribeHistory(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    async replay(token, direction) {
      const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ history: { token, direction } }) });
      const payload = await response.json();
      if (!response.ok || payload?.history !== true) throw new Error(payload?.error ?? placeholders.history.failed);
    },
  };
}

async function exportBlob(response, format, config) {
  const labels = getMessages(config.formatting?.locale).tools;
  if (!response.ok) {
    const payload = await response.json();
    throw new Error(payload?.error ?? labels.exportHttp(response.status));
  }
  const expected = { csv: "text/csv", xlsx: "spreadsheetml", pdf: "application/pdf" }[format];
  if (!response.headers.get("content-type")?.includes(expected)) throw new Error(labels.invalidExportFormat);
  return response.blob();
}

async function chartResponse(response, options, config) {
  return readChartResponse(response, options, config.columns, config.formatting?.locale, config.charts);
}

// Convert the public API's rows/total response to the grid's internal page metadata.
export function normalizeRecordPage(result, query, config) {
  const placeholders = getMessages(config.formatting?.locale);
  const { rows, total } = result ?? {};
  const { pageSize } = query;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(query.page, pageCount);
  const start = total ? (page - 1) * pageSize + 1 : 0;
  const end = Math.min(page * pageSize, total);
  if (!Number.isSafeInteger(total) || total < 0 ||
      validateRecordRows(rows, config).length !== (total ? end - start + 1 : 0)) {
    throw new Error(placeholders.errors.invalidData(recordLabels(config).apiName));
  }
  return { rows, pagination: { total, page, pageCount, start, end },
    ...aggregateResult(result, query, config), ...groupedResult(result, query, config, rows, total) };
}

// Bind only configured endpoints; omitted operations must not inherit the read URL.
export function createEndpointAdapter(config) {
  const placeholders = getMessages(config.formatting?.locale);
  const api = config.api;
  const readUrl = api?.mode === "client" ? api.listUrl : api?.mode === "server" ? api.queryUrl : null;
  if (typeof readUrl !== "string" || !readUrl.trim()) {
    throw new Error(placeholders.configuration.invalid("api", placeholders.configuration.invalidApiMode));
  }
  const history = api.historyUrl ? historyBinding(config, api.historyUrl) : null;
  const requestConfig = { ...(history?.config ?? config), api: { ...api, dataKey: api.dataKey ?? "rows" } };
  return {
    mode: api.mode,
    list: api.mode === "client" ? (signal) => fetchRecords(readUrl, signal, requestConfig) : undefined,
    query: api.mode === "server" ? async (query, signal) => {
      const { rows, payload } = await fetchPayload(readUrl, signal, requestConfig, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(query),
      });
      return { rows, total: payload.total, ...(payload.aggregates === undefined ? {} : { aggregates: payload.aggregates }) };
    } : undefined,
    update: api.updateUrl ? ({ id, field, value }) =>
      saveRecord({ [config.rowId]: id }, { field }, value, requestConfig) : undefined,
    remove: api.deleteUrl ? (ids) => deleteRecords(ids, requestConfig) : undefined,
    ...(history ? { subscribeHistory: history.subscribeHistory, replay: history.replay } : {}),
    ...(api.chartUrl ? { chartData: async (query, options, signal) => chartResponse(await fetch(api.chartUrl, {
      method: "POST", signal, headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...query, chart: options }),
    }), options, config) } : {}),
    ...(api.exportUrl ? { exportRows: async (query, options) => exportBlob(await fetch(api.exportUrl, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...query, ...options }),
    }), options.format, config) } : {}),
  };
}

// Adapt the original demo routes without changing their query or mutation contracts.
export function createDemoRecordsAdapter(config, serverSide) {
  const url = config.api.url;
  const history = historyBinding(config, url);
  const requestConfig = history.config;
  return {
    mode: serverSide ? "server" : "client",
    list: (signal) => fetchRecords(url, signal, config),
    query: async (query, signal) => {
      const { rows, pagination, aggregates } = await fetchRecordPage(url, JSON.stringify(query), signal, config);
      return { rows, total: pagination.total, ...(aggregates === undefined ? {} : { aggregates }) };
    },
    update: ({ id, field, value }) => saveRecord({ [config.rowId]: id }, { field }, value, requestConfig),
    remove: (ids) => deleteRecords(ids, requestConfig),
    bulkUpdate: (ids, column, value) => bulkEditRecords(ids, column, value, requestConfig),
    create: (values) => createRecord(values, requestConfig),
    subscribeHistory: history.subscribeHistory,
    replay: history.replay,
    chartData: async (query, options, signal) => chartResponse(await fetch(recordPageUrl(url, JSON.stringify(query), {
      chart: JSON.stringify(options),
    }), { signal }), options, config),
    exportRows: async (query, options) => exportBlob(await fetch(recordPageUrl(url, JSON.stringify(query), {
      format: options.format, columns: JSON.stringify(options.columns), direction: options.direction,
      ...(options.ids ? { ids: JSON.stringify(options.ids) } : {}),
    })), options.format, config),
  };
}
