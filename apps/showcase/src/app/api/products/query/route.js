import { categories, listProducts, productsUnavailable } from "../store.js";
import { filterRows, sortRows } from "@datagrid/data-grid/model";
import { processingColumns } from "@datagrid/core/query";
import { aggregateRows } from "@datagrid/core/aggregates";
import { createCsv } from "@datagrid/data-grid/csv";
import { fileExportResponse } from "@/server/file-export-response";
import { buildChartData, readChartOptions } from "@datagrid/charts/data";
import placeholders from "@/configs/placeholders";

const fields = ["name", "category", "price", "stock"];
const numericFields = ["price", "stock"];
const emptyOperators = ["isEmpty", "isNotEmpty"];
const comparisonOperators = ["greaterThan", "greaterOrEqual", "lessThan", "lessOrEqual"];
const textOperators = ["contains", "startsWith", "endsWith"];
const columns = fields.map((field) => ({ id: field, field, ...(numericFields.includes(field) ? { type: "number" } : {}),
  ...(field === "name" ? { filter: "text" } : field === "category" ? { filter: "select", options: categories } : {}) }));
const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const positiveInteger = (value) => Number.isSafeInteger(value) && value > 0;

// Validate the rule's field, operator, and input type before comparing products.
function validCondition(condition) {
  if (!isObject(condition)) return false;
  const { id, columnId, operator, value } = condition;
  if (!positiveInteger(id) || !fields.includes(columnId) || typeof value !== "string") return false;
  if (emptyOperators.includes(operator)) return true;
  const equality = operator === "equals" || operator === "notEquals";
  if (numericFields.includes(columnId)) {
    return (equality || comparisonOperators.includes(operator)) && (!value.trim() || Number.isFinite(Number(value)));
  }
  if (columnId === "category") return equality && (!value.trim() || categories.includes(value));
  return equality || textOperators.includes(operator);
}

// Validate the public query and default any omitted search, filters, sorting, or conditions.
function readQuery(body) {
  if (!isObject(body)) throw new RangeError("Send a JSON query object.");
  const { page, pageSize, search = "", filters = {}, sorting = [], conditions = [], match = "and" } = body;
  if (!positiveInteger(page) || ![5, 10, 20].includes(pageSize)) {
    throw new RangeError("Use a positive page number and a pageSize of 5, 10, or 20.");
  }
  if (typeof search !== "string" || !isObject(filters) ||
      !Object.entries(filters).every(([field, value]) => typeof value === "string" &&
        (field === "name" || (field === "category" && (!value.trim() || categories.includes(value)))))) {
    throw new RangeError("Use text search and filters for name or category.");
  }
  if (!Array.isArray(sorting) || !sorting.every((sort) => isObject(sort) && fields.includes(sort.columnId) &&
      ["asc", "desc"].includes(sort.direction)) || new Set(sorting.map((sort) => sort.columnId)).size !== sorting.length) {
    throw new RangeError("Use unique product columns and asc or desc sort directions.");
  }
  if (!["and", "or"].includes(match) || !Array.isArray(conditions) || !conditions.every(validCondition) ||
      new Set(conditions.map((condition) => condition.id)).size !== conditions.length) {
    throw new RangeError("Use valid advanced conditions with unique IDs and match set to and or or.");
  }
  processingColumns(body, columns);
  return { page, pageSize, search, filters, sorting, conditions, match,
    searchMode: body.searchMode ?? "substring", aggregations: body.aggregations ?? {}, comparators: body.comparators ?? {} };
}

// Process the full sample inventory before slicing the requested page.
function queryProducts(products, query, exportOptions) {
  const { page, pageSize, search, filters, sorting, conditions, match } = query;
  const configured = processingColumns(query, columns);
  const selected = exportOptions?.ids ? products.filter((row) => exportOptions.ids.includes(row.sku)) : null;
  const rows = sortRows(selected ?? filterRows(products, configured, filters, conditions, match, "UTC", search, undefined, query.searchMode),
    configured, sorting, "en-US");

  const total = rows.length;
  const offset = (Math.min(page, Math.max(1, Math.ceil(total / pageSize))) - 1) * pageSize;
  return { rows: exportOptions ? rows : rows.slice(offset, offset + pageSize), total,
    ...(Object.keys(query.aggregations).length ? { aggregates: aggregateRows(rows, configured) } : {}) };
}

// POST accepts { page, pageSize, search?, filters?, sorting?, conditions?, match? }.
// It returns { rows: Product[], total: number }, where total is the count before pagination.
export async function POST(request) {
  let query, exportOptions, chart;
  try {
    const body = await request.json();
    query = readQuery(body);
    if (body.chart !== undefined) {
      if (body.format !== undefined) throw new RangeError(placeholders.charts.invalidOptions);
      chart = readChartOptions(body.chart, columns);
      if (chart.ids && !chart.ids.every((id) => typeof id === "string")) throw new RangeError(placeholders.charts.invalidSelection);
    }
    if (body.format !== undefined) {
      if (!["csv", "xlsx", "pdf"].includes(body.format) || !Array.isArray(body.columns) || !body.columns.length ||
          new Set(body.columns).size !== body.columns.length || !body.columns.every((id) => fields.includes(id)) ||
          body.ids !== undefined && (!Array.isArray(body.ids) || !body.ids.length ||
            new Set(body.ids).size !== body.ids.length || !body.ids.every((id) => typeof id === "string")) ||
          body.direction !== undefined && !["ltr", "rtl"].includes(body.direction)) throw new RangeError("Invalid export options.");
      exportOptions = { format: body.format, columns: body.columns, ids: body.ids, direction: body.direction };
    }
  } catch (error) {
    const message = error instanceof RangeError ? error.message : "Send a valid JSON query.";
    return Response.json({ error: message }, { status: 400 });
  }
  try {
    const result = queryProducts(listProducts(), query, chart ? { ids: chart.ids } : exportOptions);
    if (chart) {
      if (chart.ids && result.rows.length !== chart.ids.length) throw new RangeError(placeholders.charts.missingSelection);
      return Response.json(buildChartData(result.rows, columns, chart), { headers: { "Cache-Control": "no-store" } });
    }
    if (exportOptions) {
      const selectedColumns = exportOptions.columns.map((id) => ({ id, header: id[0].toUpperCase() + id.slice(1), accessor: (row) => row[id] }));
      if (exportOptions.format === "csv") return new Response(createCsv(result.rows, selectedColumns), { headers: {
        "Content-Type": "text/csv;charset=utf-8", "Content-Disposition": 'attachment; filename="products.csv"', "Cache-Control": "no-store",
      } });
      return fileExportResponse(result.rows, selectedColumns, exportOptions.format, "products", { direction: exportOptions.direction });
    }
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (chart && error instanceof RangeError) return Response.json({ error: error.message }, { status: 422 });
    return productsUnavailable(error);
  }
}
