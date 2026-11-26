import placeholders from "@/config/placeholders";
import { isRecordValid } from "./record-validation";

// Consumer APIs do not need a registered demo label.
export function recordLabels(config) {
  return placeholders.templates[config.labelKey] ?? { apiName: "Records", subject: "records" };
}

// Reject malformed or duplicate rows before handing them to the grid.
export function validateRecordRows(rows, config) {
  if (!Array.isArray(rows) || !rows.every((row) => isRecordValid(row, config)) ||
      new Set(rows.map((row) => row[config.rowId])).size !== rows.length) {
    throw new Error(placeholders.errors.invalidData(recordLabels(config).apiName));
  }
  return rows;
}

// Fetch records and validate their shape and IDs against the dataset config.
async function fetchPayload(url, signal, config, options) {
  if (!config) throw new Error(placeholders.configuration.invalid("config", placeholders.configs.requiredBinding));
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

// Verify that the server's page metadata matches the request and returned rows.
export async function fetchRecordPage(url, query, signal, config) {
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
  return { rows, pagination };
}

export async function saveRecord(row, column, value, config) {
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
  return payload.record;
}

async function bulkRequest(method, ids, config, changes = {}) {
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
    return await response.json();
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
  const payload = await bulkRequest("PATCH", ids, config, { field: column.field, value });
  const records = payload?.records;
  if (!Array.isArray(records) ||
      !records.every((row) => isRecordValid(row, config) && row[column.field] === value) ||
      !matchingIds(ids, records.map((row) => row[config.rowId]))) {
    throw new Error(placeholders.selection.invalidResponse);
  }
  return records;
}

export async function deleteRecords(ids, config) {
  const payload = await bulkRequest("DELETE", ids, config);
  if (!matchingIds(ids, payload?.deletedIds)) {
    throw new Error(placeholders.selection.invalidResponse);
  }
  return payload.deletedIds;
}

export async function createRecord(values, config) {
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
  return payload.record;
}

// Convert the public API's rows/total response to the grid's internal page metadata.
export function normalizeRecordPage(result, query, config) {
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
  return { rows, pagination: { total, page, pageCount, start, end } };
}

// Bind only configured endpoints; omitted operations must not inherit the read URL.
export function createEndpointAdapter(config) {
  const api = config.api;
  const readUrl = api?.mode === "client" ? api.listUrl : api?.mode === "server" ? api.queryUrl : null;
  if (typeof readUrl !== "string" || !readUrl.trim()) {
    throw new Error(placeholders.configuration.invalid("api", placeholders.configuration.invalidApiMode));
  }
  const requestConfig = { ...config, api: { ...api, dataKey: api.dataKey ?? "rows" } };
  return {
    mode: api.mode,
    list: api.mode === "client" ? (signal) => fetchRecords(readUrl, signal, requestConfig) : undefined,
    query: api.mode === "server" ? async (query, signal) => {
      const { rows, payload } = await fetchPayload(readUrl, signal, requestConfig, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(query),
      });
      return { rows, total: payload.total };
    } : undefined,
    update: api.updateUrl ? ({ id, field, value }) =>
      saveRecord({ [config.rowId]: id }, { field }, value, requestConfig) : undefined,
    remove: api.deleteUrl ? (ids) => deleteRecords(ids, requestConfig) : undefined,
  };
}

// Adapt the original demo routes without changing their query or mutation contracts.
export function createDemoRecordsAdapter(config, serverSide) {
  const url = config.api.url;
  return {
    mode: serverSide ? "server" : "client",
    list: (signal) => fetchRecords(url, signal, config),
    query: async (query, signal) => {
      const { rows, pagination } = await fetchRecordPage(url, JSON.stringify(query), signal, config);
      return { rows, total: pagination.total };
    },
    update: ({ id, field, value }) => saveRecord({ [config.rowId]: id }, { field }, value, config),
    remove: (ids) => deleteRecords(ids, config),
    bulkUpdate: (ids, column, value) => bulkEditRecords(ids, column, value, config),
    create: (values) => createRecord(values, config),
  };
}
