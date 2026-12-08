import settings from "@/configs/app";
import { getDemoPermissions } from "@/lib/demo-config";
import placeholders from "@/configs/placeholders";
import { getRecordStore } from "./record-store.js";
import { isRowIdValid, validateEdit, validateNewValues } from "@datagrid/core/validation";
import { replayHistoryResponse } from "./mutation-history.js";

function validIds(ids, config) {
  return Array.isArray(ids) && ids.length > 0 &&
    new Set(ids).size === ids.length && ids.every((id) => isRowIdValid(id, config));
}

function containsAllRows(store, template, ids, config, size) {
  const rows = size === 100 ? store.read(template) : store.readMany(template, ids, size);
  const existing = new Set(rows.map((row) => row[config.rowId]));
  return ids.every((id) => existing.has(id));
}

export function recordsResponse(template) {
  try {
    const config = settings.datasets[template];
    return Response.json({ [config.api.dataKey]: getRecordStore().read(template) });
  } catch (error) {
    console.error(placeholders.edit.persistence, error);
    return Response.json({ error: placeholders.edit.persistence }, { status: 500 });
  }
}

export async function saveRecordResponse(request, template, size = 100) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: placeholders.edit.invalidRequest }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body) ||
      typeof body.field !== "string" || !Object.hasOwn(body, "value")) {
    return Response.json({ error: placeholders.edit.invalidRequest }, { status: 400 });
  }
  const config = settings.datasets[template];
  const permissions = getDemoPermissions(template);
  if (!permissions.editing) {
    return Response.json({ error: placeholders.edit.disabled }, { status: 403 });
  }
  const bulk = Object.hasOwn(body, "ids");
  const ids = bulk ? body.ids : [body.id];
  if (!validIds(ids, config) || (bulk && Object.hasOwn(body, "id"))) {
    return Response.json({ error: placeholders.edit.invalidRequest }, { status: 400 });
  }
  if (bulk && !permissions.bulkEdit) {
    return Response.json({ error: placeholders.selection.disabled }, { status: 403 });
  }
  const column = config.columns.find((item) => item.field === body.field);
  if (!column?.editor || body.field === config.rowId) {
    return Response.json({ error: placeholders.edit.readOnly }, { status: 400 });
  }
  if (bulk && column.editor.type !== "select") {
    return Response.json({ error: placeholders.selection.dropdownOnly }, { status: 400 });
  }
  const labels = placeholders.templates[config.labelKey];
  const validationError = validateEdit(body.value, {
    ...column,
    header: column.header ?? labels.columns[column.id],
  });
  if (validationError) return Response.json({ error: validationError }, { status: 400 });

  try {
    const store = getRecordStore();
    if (!containsAllRows(store, template, ids, config, size)) {
      return Response.json({ error: placeholders.edit.notFound }, { status: 404 });
    }
    if (bulk) {
      const records = store.saveMany(template, ids, body.field, body.value, size);
      return Response.json({ records }, { headers: { "X-Grid-History": store.historyToken } });
    }
    const record = store.save(template, body.id, body.field, body.value, size);
    return Response.json({ record }, { headers: { "X-Grid-History": store.historyToken } });
  } catch (error) {
    console.error(placeholders.edit.persistence, error);
    return Response.json({ error: placeholders.edit.persistence }, { status: 500 });
  }
}

export async function deleteRecordsResponse(request, template, size = 100) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: placeholders.edit.invalidRequest }, { status: 400 });
  }

  const config = settings.datasets[template];
  if (!validIds(body?.ids, config)) {
    return Response.json({ error: placeholders.edit.invalidRequest }, { status: 400 });
  }
  if (!getDemoPermissions(template).deletion) {
    return Response.json({ error: placeholders.selection.disabled }, { status: 403 });
  }
  try {
    const store = getRecordStore();
    if (!containsAllRows(store, template, body.ids, config, size)) {
      return Response.json({ error: placeholders.edit.notFound }, { status: 404 });
    }
    store.deleteMany(template, body.ids, size);
    return Response.json({ deletedIds: body.ids }, { headers: { "X-Grid-History": store.historyToken } });
  } catch (error) {
    console.error(placeholders.edit.persistence, error);
    return Response.json({ error: placeholders.edit.persistence }, { status: 500 });
  }
}

export async function createRecordResponse(request, template, size = 100) {
  const config = settings.datasets[template];
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: placeholders.edit.invalidRequest }, { status: 400 });
  }
  if (body?.history) {
    return replayHistoryResponse(body.history, {
      get: (token) => getRecordStore().getHistory(template, token, size),
      replay: (token, direction) => getRecordStore().replay(template, token, direction, size),
    }, getDemoPermissions(template));
  }
  if (!getDemoPermissions(template).creation) {
    return Response.json({ error: placeholders.create.disabled }, { status: 403 });
  }
  const error = validateNewValues(body?.values, config);
  if (error) return Response.json({ error }, { status: 400 });
  try {
    const store = getRecordStore();
    const record = store.create(template, body.values, size);
    return Response.json({ record }, { status: 201, headers: { "X-Grid-History": store.historyToken } });
  } catch (error) {
    console.error(placeholders.edit.persistence, error);
    return Response.json({ error: placeholders.edit.persistence }, { status: 500 });
  }
}
