import { activeTemplate } from "@/config/grid";
import placeholders from "@/config/placeholders";
import { isRecordValid } from "./record-validation";

async function fetchPayload(url, signal, config) {
  const labels = placeholders.templates[config.labelKey];
  const response = await fetch(url, { signal });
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
  if (
    !Array.isArray(rows) ||
    !rows.every((row) => isRecordValid(row, config)) ||
    new Set(rows.map((row) => row[config.rowId])).size !== rows.length
  ) {
    throw new Error(placeholders.errors.invalidData(labels.apiName));
  }
  return { rows, payload };
}

export async function fetchRecords(url, signal, config = activeTemplate) {
  return (await fetchPayload(url, signal, config)).rows;
}

export function recordPageUrl(url, query, parameters = {}) {
  const [path, existing = ""] = url.split("?");
  const params = new URLSearchParams(existing);
  params.set("query", query);
  for (const [key, value] of Object.entries(parameters)) params.set(key, value);
  return `${path}?${params}`;
}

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
    throw new Error(placeholders.errors.invalidData(placeholders.templates[config.labelKey].apiName));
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
      placeholders.templates[config.labelKey].apiName,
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
      placeholders.templates[config.labelKey].apiName,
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
      placeholders.templates[config.labelKey].apiName,
    ), { cause: error });
  }
  if (!isRecordValid(payload?.record, config)) throw new Error(placeholders.create.invalidResponse);
  return payload.record;
}
