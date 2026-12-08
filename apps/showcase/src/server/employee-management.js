import { setImmediate } from "node:timers/promises";
import { employeeManagementConfig as config } from "@/configs/employee-management";
import placeholders from "@/configs/placeholders";
import { aggregateRows } from "@datagrid/core/aggregates";
import { getColumnOptions } from "@datagrid/core/column-options";
import { validCondition } from "@datagrid/data-grid/filters";
import { buildChartData, readChartOptions } from "@datagrid/charts/data";
import { sortComparators } from "@datagrid/core/functions";
import { filterRows, paginateRows, sortRows } from "@datagrid/data-grid/model";
import { processingColumns } from "@datagrid/core/query";
import { createCsvLine } from "@datagrid/data-grid/csv";
import { fileExportResponse } from "./file-export-response.js";
import { replayHistoryResponse } from "./mutation-history.js";
import { getRecordStore } from "./record-store.js";
import { isRowIdValid, validateEdit } from "@datagrid/core/validation";

const object = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const positiveInteger = (value) => Number.isSafeInteger(value) && value > 0;
const onlyKeys = (value, keys) => Object.keys(value).every((key) => keys.includes(key));
const columnById = (id) => config.columns.find((column) => column.id === id);
const noStore = { "Cache-Control": "no-store" };

class EmployeeRequestError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

function json(value, status = 200, headers = {}) {
  return Response.json(value, { status, headers: { ...noStore, ...headers } });
}

function checkCancelled(signal) {
  if (signal?.aborted) throw new DOMException("Request cancelled.", "AbortError");
}

function errorResponse(error, signal) {
  if (signal?.aborted || error.name === "AbortError") return json({ error: "Request cancelled." }, 499);
  if (error instanceof EmployeeRequestError) return json({ error: error.message }, error.status);
  console.error(placeholders.edit.persistence, error);
  return json({ error: placeholders.edit.persistence }, 500);
}

function parseJson(value, label) {
  try {
    return JSON.parse(value);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    throw new EmployeeRequestError(`${label} must contain valid JSON.`);
  }
}

function requestScope(request, allowed = []) {
  checkCancelled(request.signal);
  const params = new URL(request.url).searchParams;
  for (const key of params.keys()) {
    if (!["size", ...allowed].includes(key) || params.getAll(key).length !== 1) {
      throw new EmployeeRequestError(`Unsupported or repeated parameter: ${key}.`);
    }
  }
  const size = params.get("size") ?? "100";
  if (!["100", "50000"].includes(size)) throw new EmployeeRequestError("Size must be 100 or 50000.");
  return { params, size: Number(size) };
}

function readQuery(params) {
  const input = params.has("query") ? parseJson(params.get("query"), "Query") : {};
  const keys = ["page", "pageSize", "search", "filters", "conditions", "match", "sorting",
    "searchMode", "aggregations", "comparators", "groupBy", "version"];
  if (!object(input) || !onlyKeys(input, keys) ||
      Object.hasOwn(input, "version") && input.version !== config.persistence.version) {
    throw new EmployeeRequestError(placeholders.errors.invalidQuery);
  }
  const query = {
    page: 1, pageSize: config.pagination.defaultPageSize, search: "", filters: {},
    conditions: [], match: config.filtering.defaultMatch, sorting: [], searchMode: "substring",
    aggregations: {}, comparators: {}, groupBy: [], ...input,
  };
  if (!positiveInteger(query.page) || !config.pagination.pageSizes.includes(query.pageSize) ||
      typeof query.search !== "string" || !object(query.filters) ||
      !Object.entries(query.filters).every(([id, value]) => {
        const column = columnById(id);
        const choices = column && getColumnOptions(column);
        return column?.filter && typeof value === "string" &&
          (column.filter !== "select" || !value.trim() || !choices || choices.includes(value));
      }) ||
      !["and", "or"].includes(query.match) ||
      !Array.isArray(query.sorting) || !query.sorting.every((sort) => object(sort) &&
        onlyKeys(sort, ["columnId", "direction"]) &&
        typeof sort.columnId === "string" && columnById(sort.columnId)?.sortable !== false &&
        columnById(sort.columnId) && ["asc", "desc"].includes(sort.direction)) ||
      new Set(query.sorting.map((sort) => sort.columnId)).size !== query.sorting.length ||
      !Array.isArray(query.conditions) || !query.conditions.every((condition) => object(condition) &&
        onlyKeys(condition, ["id", "columnId", "operator", "value"]) &&
        positiveInteger(condition.id) && typeof condition.columnId === "string" &&
        typeof condition.operator === "string" && typeof condition.value === "string" &&
        validCondition(condition, columnById(condition.columnId), config.filtering.operators)) ||
      new Set(query.conditions.map((condition) => condition.id)).size !== query.conditions.length ||
      !Array.isArray(query.groupBy) || query.groupBy.length > 3 ||
      new Set(query.groupBy).size !== query.groupBy.length ||
      !query.groupBy.every((id) => typeof id === "string" && columnById(id)?.groupable === true) ||
      !object(query.comparators) || !Object.values(query.comparators).every((option) => object(option) &&
        onlyKeys(option, ["name", "sortValues"]) && typeof option.name === "string" &&
        (!Object.hasOwn(option, "sortValues") || option.name === "priority"))) {
    throw new EmployeeRequestError(placeholders.errors.invalidQuery);
  }
  try {
    processingColumns(query, config.columns);
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    throw new EmployeeRequestError(error.message);
  }
  return query;
}

function extendEmployee(record) {
  if (!record) return undefined;
  const index = record.id - 1;
  return {
    designation: columnById("designation").options[index % 4],
    email: `employee${record.id}@example.com`,
    location: columnById("location").options[index % 3],
    employment: index % 5 === 0 ? "Contractor" : "Full-time",
    performance: 60 + (index * 7) % 41,
    ...record,
  };
}

function employeeSource(store, size) {
  const source = store.getSource("employees", size);
  // Defaults stay outside the store: history must compare its original raw snapshots.
  return {
    indices: source.indices,
    get: (index) => extendEmployee(source.get(index)),
    getById: (id) => extendEmployee(source.getById(id)),
  };
}

async function matchingIndices(source, query, signal, selectedIds) {
  const columns = processingColumns(query, config.columns);
  const selected = selectedIds && new Set(selectedIds);
  const activeFilters = !selected && (query.search.trim() ||
    Object.values(query.filters).some((value) => value.trim()) || query.conditions.length);
  const filteredColumns = columns.map((column) => ({
    ...column, accessor: (item) => column.accessor(item.row),
  }));
  const indices = [];
  let batch = [];
  const appendBatch = () => {
    indices.push(...filterRows(batch, filteredColumns, query.filters, query.conditions, query.match,
      config.formatting.timeZone, query.search, config.filtering.operators, query.searchMode).map((item) => item.index));
    batch = [];
  };
  let visited = 0;
  for (const index of source.indices()) {
    const row = activeFilters || selected ? source.get(index) : undefined;
    if (!selected || selected.has(row.id)) {
      if (activeFilters) batch.push({ index, row });
      else indices.push(index);
    }
    if (++visited % 1000 === 0) {
      checkCancelled(signal);
      if (activeFilters) appendBatch();
      await setImmediate();
    }
  }
  if (batch.length) appendBatch();
  checkCancelled(signal);
  const sorting = [
    ...query.groupBy.map((columnId) =>
      query.sorting.find((sort) => sort.columnId === columnId) ?? { columnId, direction: "asc" }),
    ...query.sorting.filter((sort) => !query.groupBy.includes(sort.columnId)),
  ];
  if (!sorting.length) return indices;
  const collator = new Intl.Collator(config.formatting.locale, { sensitivity: "base", numeric: true });
  return sortRows(indices, columns.map((column) => ({
    ...column,
    // Equal custom comparator ranks must not interleave different grouping values.
    ...(query.groupBy.includes(column.id) && column.comparator ? {
      comparator: (left, right, leftRow, rightRow, definition) =>
        sortComparators[column.comparator](left, right, leftRow, rightRow, definition) ||
        collator.compare(String(left), String(right)),
    } : {}),
    accessor: (index) => {
      checkCancelled(signal);
      return column.accessor(source.get(index));
    },
  })), sorting, config.formatting.locale);
}

function* selectedRows(source, indices, signal) {
  for (const index of indices) {
    checkCancelled(signal);
    yield source.get(index);
  }
}

function validIds(ids) {
  return Array.isArray(ids) && ids.length > 0 && new Set(ids).size === ids.length &&
    ids.every((id) => isRowIdValid(id, config));
}

function selectIndices(source, indices, ids, message) {
  const selected = new Set(ids);
  const result = indices.filter((index) => selected.has(source.get(index).id));
  if (result.length !== ids.length) throw new EmployeeRequestError(message, 422);
  return result;
}

function readChart(params) {
  if (!params.has("chart")) return null;
  if (["format", "columns", "ids", "direction"].some((key) => params.has(key))) {
    throw new EmployeeRequestError(placeholders.charts.invalidOptions);
  }
  const input = parseJson(params.get("chart"), "Chart");
  if (!object(input) || !onlyKeys(input, ["mode", "category", "fields", "aggregation", "ids", "limits"])) {
    throw new EmployeeRequestError(placeholders.charts.invalidOptions);
  }
  try {
    const chart = readChartOptions(input, config.columns, config.formatting?.locale, config.charts);
    if (chart.mode !== "sets" && input.aggregation === "count" && input.fields.length) {
      // Check ignored measure IDs without changing the requested Count aggregation.
      readChartOptions({ ...input, aggregation: "avg", limits: chart.limits }, config.columns, config.formatting?.locale);
    }
    if (chart.ids && !validIds(chart.ids)) throw new RangeError(placeholders.charts.invalidSelection);
    return chart;
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    throw new EmployeeRequestError(error.message);
  }
}

function readExport(params) {
  if (!params.has("format")) {
    if (["columns", "ids", "direction"].some((key) => params.has(key))) {
      throw new EmployeeRequestError("Export options require a format.");
    }
    return null;
  }
  const format = params.get("format");
  if (!["csv", "xlsx", "pdf"].includes(format)) throw new EmployeeRequestError("Unsupported export format.");
  if (!params.has("columns")) throw new EmployeeRequestError("Export columns are required.");
  const ids = parseJson(params.get("columns"), "Export columns");
  if (!Array.isArray(ids) || !ids.length || new Set(ids).size !== ids.length ||
      !ids.every((id) => typeof id === "string" && columnById(id))) {
    throw new EmployeeRequestError("Send unique, supported export columns.");
  }
  const selectedIds = params.has("ids") ? parseJson(params.get("ids"), "Export IDs") : undefined;
  if (selectedIds !== undefined && !validIds(selectedIds)) {
    throw new EmployeeRequestError("Send unique, positive integer export IDs.");
  }
  const direction = params.get("direction") ?? "ltr";
  if (!["ltr", "rtl"].includes(direction)) throw new EmployeeRequestError("Direction must be ltr or rtl.");
  return { format, columns: ids.map(columnById), selectedIds, direction };
}

function emptySummary() {
  return { count: 0, totalSalary: 0, salaryCount: 0 };
}

function addToSummary(summary, row) {
  summary.count++;
  if (row.salary != null) {
    summary.totalSalary += row.salary;
    summary.salaryCount++;
  }
}

function summaryValues(summary) {
  const averageSalary = summary.salaryCount ? summary.totalSalary / summary.salaryCount : null;
  return {
    employeeCount: summary.count, totalSalary: summary.totalSalary,
    averageSalary, salary: averageSalary,
  };
}

function employeeAggregates(source, indices, query, signal) {
  const total = emptySummary();
  const groups = new Map();
  const columns = processingColumns(query, config.columns);
  for (const index of indices) {
    checkCancelled(signal);
    const row = source.get(index);
    addToSummary(total, row);
    const path = [];
    for (const columnId of query.groupBy) {
      path.push({ columnId, value: row[columnById(columnId).field] });
      const key = JSON.stringify(path);
      let group = groups.get(key);
      if (!group) {
        group = { path: [...path], summary: emptySummary(), indices: [] };
        groups.set(key, group);
      }
      addToSummary(group.summary, row);
      group.indices.push(index);
    }
  }
  return {
    aggregates: {
      ...summaryValues(total),
      ...aggregateRows(selectedRows(source, indices, signal), columns),
    },
    groupAggregates: [...groups.values()].map(({ path, summary, indices: groupIndices }) => ({
      path, count: summary.count, aggregates: {
        ...summaryValues(summary),
        ...aggregateRows(selectedRows(source, groupIndices, signal), columns),
      },
    })),
  };
}

function csvResponse(source, indices, columns, signal) {
  const encoder = new TextEncoder();
  let offset = 0;
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode(`\uFEFF${createCsvLine(columns.map((column) => column.header))}\r\n`));
    },
    pull(controller) {
      if (signal?.aborted) {
        controller.close();
        return;
      }
      const lines = [];
      const end = Math.min(offset + 500, indices.length);
      for (; offset < end; offset++) {
        const row = source.get(indices[offset]);
        lines.push(createCsvLine(columns.map((column) => row[column.field])));
      }
      if (lines.length) controller.enqueue(encoder.encode(`${lines.join("\r\n")}\r\n`));
      if (offset >= indices.length) controller.close();
    },
  });
  return new Response(stream, { headers: {
    ...noStore, "Content-Type": "text/csv;charset=utf-8",
    "Content-Disposition": 'attachment; filename="employees.csv"',
  } });
}

export async function employeeManagementResponse(request) {
  try {
    const { params, size } = requestScope(request, ["query", "chart", "format", "columns", "ids", "direction"]);
    const query = readQuery(params);
    const chart = readChart(params);
    const exporting = readExport(params);
    const source = employeeSource(getRecordStore(), size);
    let indices = await matchingIndices(source, query, request.signal, chart?.ids ?? exporting?.selectedIds);
    if (chart) {
      if (chart.ids) indices = selectIndices(source, indices, chart.ids, placeholders.charts.missingSelection);
      try {
        return json(buildChartData(selectedRows(source, indices, request.signal),
          processingColumns(query, config.columns), chart, config.formatting?.locale, config.charts));
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        throw new EmployeeRequestError(error.message, 422);
      }
    }
    if (exporting) {
      const { format, columns, selectedIds, direction } = exporting;
      if (selectedIds) indices = selectIndices(source, indices, selectedIds, "Some selected employees are missing. Refresh before exporting.");
      if (format === "csv") return csvResponse(source, indices, columns, request.signal);
      return fileExportResponse(selectedRows(source, indices, request.signal),
        columns.map((column) => ({ ...column, accessor: (row) => row[column.field] })),
        format, "employees", { direction });
    }
    const { rows } = paginateRows(indices, query.page, query.pageSize);
    return json({
      rows: rows.map(source.get), total: indices.length,
      ...employeeAggregates(source, indices, query, request.signal),
    });
  } catch (error) {
    return errorResponse(error, request.signal);
  }
}

async function readBody(request) {
  checkCancelled(request.signal);
  try {
    return await request.json();
  } catch (error) {
    checkCancelled(request.signal);
    if (!(error instanceof SyntaxError)) throw error;
    throw new EmployeeRequestError(placeholders.edit.invalidRequest);
  }
}

export async function saveEmployeeManagementResponse(request) {
  try {
    const { size } = requestScope(request);
    const body = await readBody(request);
    if (!object(body) || typeof body.field !== "string" || !Object.hasOwn(body, "value")) {
      throw new EmployeeRequestError(placeholders.edit.invalidRequest);
    }
    const bulk = Object.hasOwn(body, "ids");
    const keys = bulk ? ["ids", "field", "value", "simulatePartialFailures", "attempt"] : ["id", "field", "value"];
    const ids = bulk ? body.ids : [body.id];
    if (!onlyKeys(body, keys) || !validIds(ids) ||
        Object.hasOwn(body, "simulatePartialFailures") && typeof body.simulatePartialFailures !== "boolean" ||
        Object.hasOwn(body, "attempt") && (!positiveInteger(body.attempt) || body.attempt === Number.MAX_SAFE_INTEGER)) {
      throw new EmployeeRequestError(placeholders.edit.invalidRequest);
    }
    const column = config.columns.find((item) => item.field === body.field);
    if (!column?.editor || body.field === config.rowId) throw new EmployeeRequestError(placeholders.edit.readOnly);
    const validationError = validateEdit(body.value, column);
    if (validationError) throw new EmployeeRequestError(validationError);
    checkCancelled(request.signal);
    const store = getRecordStore();
    const source = employeeSource(store, size);
    if (!bulk) {
      if (!source.getById(body.id)) throw new EmployeeRequestError(placeholders.edit.notFound, 404);
      const record = extendEmployee(store.save("employees", body.id, body.field, body.value, size));
      return json({ record }, 200, { "X-Grid-History": store.historyToken });
    }
    const attempt = body.attempt ?? 1;
    const simulatePartialFailures = body.simulatePartialFailures ?? false;
    const successfulIds = [];
    const failed = [];
    for (const [index, id] of ids.entries()) {
      checkCancelled(request.signal);
      if (!source.getById(id)) failed.push({ id, message: placeholders.edit.notFound, retryable: false });
      // Explicit demo fault injection, never a permission or authorization decision.
      else if (simulatePartialFailures && attempt === 1 && (ids.length === 1 || index % 3 === 1)) {
        failed.push({ id, message: "Simulated temporary failure. Retry this employee.", retryable: true });
      } else successfulIds.push(id);
    }
    const records = successfulIds.length
      ? store.saveMany("employees", successfulIds, body.field, body.value, size).map(extendEmployee) : [];
    return json({
      records, failed, retry: { attempt: attempt + 1, simulatePartialFailures },
    }, 200, successfulIds.length ? { "X-Grid-History": store.historyToken } : {});
  } catch (error) {
    return errorResponse(error, request.signal);
  }
}

export async function replayEmployeeManagementResponse(request) {
  try {
    const { size } = requestScope(request);
    const body = await readBody(request);
    if (!object(body) || !onlyKeys(body, ["history"]) || !object(body.history) ||
        !onlyKeys(body.history, ["token", "direction"])) {
      throw new EmployeeRequestError("Send a valid history token and direction.");
    }
    checkCancelled(request.signal);
    const response = replayHistoryResponse(body.history, {
      get: (token) => getRecordStore().getHistory("employees", token, size),
      replay: (token, direction) => getRecordStore().replay("employees", token, direction, size),
    }, { editing: true, bulkEdit: true, creation: false, deletion: false });
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return errorResponse(error, request.signal);
  }
}

const departmentDetails = {
  Engineering: {
    skills: ["JavaScript", "System design", "Code review"],
    projects: ["Customer Portal", "Platform Reliability"],
  },
  Sales: {
    skills: ["Account strategy", "Negotiation", "CRM analytics"],
    projects: ["Enterprise Expansion", "Customer Partnerships"],
  },
  Design: {
    skills: ["Product design", "User research", "Accessibility"],
    projects: ["Design System", "Customer Experience"],
  },
  Operations: {
    skills: ["Process improvement", "Resource planning", "Risk management"],
    projects: ["Operational Excellence", "Regional Planning"],
  },
};

function shiftYear(day, amount) {
  const date = new Date(day);
  date.setUTCFullYear(date.getUTCFullYear() + amount);
  return date.toISOString().split("T")[0];
}

function employeeDetails(record) {
  const id = record.id;
  const department = departmentDetails[record.department];
  const joined = record.joinedAt ?? `${2020 + id % 5}-01-01`;
  const years = Math.max(0, new Date().getUTCFullYear() - new Date(joined).getUTCFullYear());
  const primaryAllocation = 50 + (id % 4) * 10;
  const previousEnd = new Date(Date.parse(joined) - 86400000).toISOString().split("T")[0];
  return {
    skills: department.skills.map((name, index) => ({
      id: `${id}-skill-${index + 1}`, name,
      level: record.performance >= 90 + index * 3 ? "Expert"
        : record.performance >= 70 + index * 3 ? "Advanced" : "Intermediate",
      years: Math.max(0, years + (id + index) % 3 - index),
    })),
    projects: department.projects.map((name, index) => ({
      id: `${id}-project-${index + 1}`, name: `${name} · ${record.location}`,
      role: record.designation, allocation: index === 0 ? primaryAllocation : 100 - primaryAllocation,
      status: record.status === "On leave" ? "On hold" : index === 0 ? "In progress" : "Planning",
    })),
    history: [
      {
        id: `${id}-history-current`, company: `Northstar Group - ${record.location}`,
        designation: record.designation, start: record.joinedAt, end: null,
      },
      {
        id: `${id}-history-previous`, company: ["Meridian Labs", "Summit Partners", "Atlas Works"][id % 3],
        designation: `Associate ${record.designation}`, start: shiftYear(joined, -(2 + id % 4)), end: previousEnd,
      },
    ],
  };
}

export async function employeeDetailsResponse(request, id) {
  try {
    const { size } = requestScope(request);
    if (typeof id !== "string" || !/^[1-9]\d*$/.test(id) || !isRowIdValid(Number(id), config)) {
      throw new EmployeeRequestError("Send a valid employee ID.");
    }
    const record = employeeSource(getRecordStore(), size).getById(Number(id));
    if (!record) throw new EmployeeRequestError(placeholders.edit.notFound, 404);
    checkCancelled(request.signal);
    return json(employeeDetails(record));
  } catch (error) {
    return errorResponse(error, request.signal);
  }
}
