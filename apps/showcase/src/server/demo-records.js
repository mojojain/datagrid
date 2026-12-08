import appSettings from "@/configs/app";
import placeholders from "@/configs/placeholders";
import { getDemoPermissions, getDemoScenario } from "@/lib/demo-config";
import { filterRows, paginateRows, sortRows } from "@datagrid/data-grid/model";
import { createGridState } from "@datagrid/data-grid/state";
import { restoreGridPreferences } from "@datagrid/data-grid/preferences";
import { getRecordStore } from "./record-store.js";
import { recordsResponse } from "./record-handlers.js";
import { createCsvLine } from "@datagrid/data-grid/csv";
import { processingColumns } from "@datagrid/core/query";
import { aggregateRows } from "@datagrid/core/aggregates";
import { fileExportResponse } from "./file-export-response.js";
import { buildChartData, readChartOptions } from "@datagrid/charts/data";
import { isRowIdValid } from "@datagrid/core/validation";

function readQuery(params, config) {
  const parsed = params.has("query") ? JSON.parse(params.get("query"))
    : createGridState(config.pagination.defaultPageSize, config.filtering.defaultMatch);
  const restored = restoreGridPreferences(
    JSON.stringify({ ...parsed, version: config.persistence.version }),
    config.columns, config.pagination.pageSizes, config.pagination.defaultPageSize,
    { version: config.persistence.version, filtering: config.filtering },
  );
  if (restored.error) throw new RangeError(placeholders.errors.invalidQuery);
  processingColumns(parsed, config.columns);
  return { ...restored.state, searchMode: parsed.searchMode ?? "substring",
    aggregations: parsed.aggregations ?? {}, comparators: parsed.comparators ?? {} };
}

function matchingIndices(source, config, query, selectedIds) {
  let indices = Array.from(source.indices());
  if (selectedIds) {
    const selected = new Set(selectedIds);
    indices = indices.filter((index) => selected.has(source.get(index)[config.rowId]));
  } else if (query.search.trim() || Object.values(query.filters).some(Boolean) || query.conditions.length) {
    const columns = processingColumns(query, config.columns).map((column) => ({ ...column, accessor: (item) => item.row[column.field] }));
    const matches = [];
    // Bound temporary row objects; keep only integer indices for the full dataset.
    for (let offset = 0; offset < indices.length; offset += 10000) {
      const batch = indices.slice(offset, offset + 10000).map((index) => ({ index, row: source.get(index) }));
      matches.push(...filterRows(batch, columns, query.filters, query.conditions, query.match,
        config.formatting.timeZone, query.search, config.filtering.operators, query.searchMode).map((item) => item.index));
    }
    indices = matches;
  }
  if (query.sorting.length) {
    const columns = processingColumns(query, config.columns).map((column) => ({ ...column, accessor: (index) => source.get(index)[column.field] }));
    indices = sortRows(indices, columns, query.sorting, config.formatting.locale);
  }
  return indices;
}

function csvResponse(source, indices, columns, template, signal) {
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
  return new Response(stream, {
    headers: {
      "Content-Type": "text/csv;charset=utf-8",
      "Content-Disposition": `attachment; filename="${template}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

export function demoRecordsResponse(request, template) {
  const params = new URL(request?.url ?? `http://localhost/api/${template}`).searchParams;
  const config = appSettings.datasets[template];
  const permissions = getDemoPermissions(template);
  let scenario, query, columns, selectedIds, chart;
  try {
    scenario = getDemoScenario(params.get("scenario") ?? undefined);
    query = readQuery(params, config);
    if (query.conditions.length && !permissions.advancedFilters) {
      return Response.json({ error: placeholders.errors.advancedFiltersDisabled }, { status: 403 });
    }
    if (params.has("chart")) {
      if (params.has("format")) throw new RangeError(placeholders.charts.invalidOptions);
      chart = readChartOptions(JSON.parse(params.get("chart")), config.columns, config.formatting?.locale, config.charts);
      if (chart.ids && !chart.ids.every((id) => isRowIdValid(id, config))) throw new RangeError(placeholders.charts.invalidSelection);
      selectedIds = chart.ids;
    }
    if (params.has("format") && !["csv", "xlsx", "pdf"].includes(params.get("format"))) throw new RangeError("Unsupported export format.");
    if (params.has("format")) {
      if (!permissions.export) {
        return Response.json({ error: placeholders.errors.exportDisabled }, { status: 403 });
      }
      const ids = JSON.parse(params.get("columns"));
      if (!Array.isArray(ids) || !ids.length || new Set(ids).size !== ids.length ||
          !ids.every((id) => config.columns.some((column) => column.id === id))) {
        throw new RangeError(placeholders.errors.invalidQuery);
      }
      columns = ids.map((id) => {
        const column = config.columns.find((item) => item.id === id);
        return { ...column, header: column.header ?? placeholders.templates[config.labelKey].columns[id] };
      });
      if (params.has("ids")) {
        selectedIds = JSON.parse(params.get("ids"));
        if (!Array.isArray(selectedIds) || !selectedIds.length ||
            !selectedIds.every((id) => typeof id === config.rowIdType)) {
          throw new RangeError(placeholders.errors.invalidQuery);
        }
      }
    }
  } catch (error) {
    if (!(error instanceof RangeError || error instanceof SyntaxError)) throw error;
    return Response.json({ error: error.message }, { status: 400 });
  }
  if (scenario.value === "error") {
    return Response.json({ error: placeholders.errors.apiUnavailable }, { status: 503 });
  }
  if (scenario.value === "empty" && !columns && !chart) return Response.json({ [config.api.dataKey]: [] });
  if (!scenario.recordCount && !columns && !chart && !params.has("query")) return recordsResponse(template);
  try {
    const store = getRecordStore();
    const size = scenario.recordCount ?? 100;
    if (!scenario.serverSide && !columns && !chart && !params.has("query")) {
      return Response.json({ [config.api.dataKey]: store.read(template, size) });
    }
    const source = store.getSource(template, size);
    const indices = scenario.value === "empty" ? [] : matchingIndices(source, config, chart ? { ...query, sorting: [] } : query, selectedIds);
    if (chart) {
      if (selectedIds && indices.length !== selectedIds.length) throw new RangeError(placeholders.charts.missingSelection);
      return Response.json(buildChartData((function* () { for (const index of indices) yield source.get(index); })(),
        processingColumns(query, config.columns), chart, config.formatting?.locale, config.charts),
      { headers: { "Cache-Control": "no-store" } });
    }
    if (columns) {
      const format = params.get("format");
      if (format === "csv") return csvResponse(source, indices, columns, template, request?.signal);
      if (format === "xlsx" && indices.length > 1048575) return Response.json({ error: "Excel row limit exceeded. Use CSV." }, { status: 422 });
      return fileExportResponse((function* () { for (const index of indices) yield source.get(index); })(),
        columns.map((column) => ({ ...column, accessor: (row) => row[column.field] })), format, template,
        { direction: params.get("direction") === "rtl" ? "rtl" : "ltr" });
    }
    const { rows, ...pagination } = paginateRows(indices, query.page, query.pageSize);
    return Response.json({
      [config.api.dataKey]: rows.map(source.get),
      pagination,
      ...(Object.keys(query.aggregations).length ? {
        aggregates: aggregateRows((function* () { for (const index of indices) yield source.get(index); })(),
          processingColumns(query, config.columns)),
      } : {}),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (chart && error instanceof RangeError) return Response.json({ error: error.message }, { status: 422 });
    console.error(placeholders.edit.persistence, error);
    return Response.json({ error: placeholders.edit.persistence }, { status: 500 });
  }
}

export function demoMutationResponse(request, template, handler) {
  let scenario;
  try {
    scenario = getDemoScenario(new URL(request.url).searchParams.get("scenario") ?? undefined);
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return Response.json({ error: error.message }, { status: 400 });
  }
  return handler(request, template, scenario.recordCount ?? 100);
}
