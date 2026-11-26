import appSettings from "@/config/app";
import placeholders from "@/config/placeholders";
import { getDemoPermissions, getDemoScenario } from "@/lib/demo-config";
import { filterRows, paginateRows, sortRows } from "@/lib/grid-model";
import { createGridState } from "@/state/grid-state";
import { restoreGridPreferences } from "@/state/grid-preferences";
import { getRecordStore } from "./record-store";
import { recordsResponse } from "./record-handlers";
import { createCsvLine } from "./csv-export";

function readQuery(params, config) {
  const parsed = params.has("query") ? JSON.parse(params.get("query"))
    : createGridState(config.pagination.defaultPageSize, config.filtering.defaultMatch);
  const restored = restoreGridPreferences(
    JSON.stringify({ ...parsed, version: config.persistence.version }),
    config.columns, config.pagination.pageSizes, config.pagination.defaultPageSize,
    { version: config.persistence.version, filtering: config.filtering },
  );
  if (restored.error) throw new RangeError(placeholders.errors.invalidQuery);
  return restored.state;
}

function matchingIndices(source, config, query, selectedIds) {
  let indices = Array.from(source.indices());
  if (selectedIds) {
    const selected = new Set(selectedIds);
    indices = indices.filter((index) => selected.has(source.get(index)[config.rowId]));
  } else if (query.search.trim() || Object.values(query.filters).some(Boolean) || query.conditions.length) {
    const columns = config.columns.map((column) => ({ ...column, accessor: (item) => item.row[column.field] }));
    const matches = [];
    // Bound temporary row objects; keep only integer indices for the full dataset.
    for (let offset = 0; offset < indices.length; offset += 10000) {
      const batch = indices.slice(offset, offset + 10000).map((index) => ({ index, row: source.get(index) }));
      matches.push(...filterRows(batch, columns, query.filters, query.conditions, query.match,
        config.formatting.timeZone, query.search, config.filtering.operators).map((item) => item.index));
    }
    indices = matches;
  }
  if (query.sorting.length) {
    const columns = config.columns.map((column) => ({ ...column, accessor: (index) => source.get(index)[column.field] }));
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
  let scenario, query, columns, selectedIds;
  try {
    scenario = getDemoScenario(params.get("scenario") ?? undefined);
    query = readQuery(params, config);
    if (query.conditions.length && !permissions.advancedFilters) {
      return Response.json({ error: placeholders.errors.advancedFiltersDisabled }, { status: 403 });
    }
    if (params.get("format") === "csv") {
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
  if (scenario.value === "empty") return Response.json({ [config.api.dataKey]: [] });
  if (!scenario.recordCount && !columns) return recordsResponse(template);
  try {
    const store = getRecordStore();
    const size = scenario.recordCount ?? 100;
    if (!scenario.serverSide && !columns) {
      return Response.json({ [config.api.dataKey]: store.read(template, size) });
    }
    const source = store.getSource(template, size);
    const indices = matchingIndices(source, config, query, selectedIds);
    if (columns) return csvResponse(source, indices, columns, template, request?.signal);
    const { rows, ...pagination } = paginateRows(indices, query.page, query.pageSize);
    return Response.json({
      [config.api.dataKey]: rows.map(source.get),
      pagination,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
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
