import { filterRows } from "./grid-model";
import { createGridState, PAGE_SIZES } from "./grid-state";

function positiveInteger(params, key, fallback, invalid) {
  const value = params.get(key);
  if (value === null) return fallback;

  const number = Number(value);
  if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(number)) {
    invalid.add(key);
    return fallback;
  }
  return number;
}

export function parseGridQuery(params, columns, rows) {
  const state = createGridState(PAGE_SIZES[0]);
  const invalid = new Set();
  const filterColumns = columns.filter((column) => column.filter);

  for (const key of [...filterColumns.map((column) => column.id), "sort", "page", "pageSize"]) {
    if (params.getAll(key).length > 1) invalid.add(key);
  }

  for (const column of filterColumns) {
    const value = (params.get(column.id) ?? "").trim();
    if (!value) continue;

    if (column.filter === "select") {
      const options = rows.map(column.accessor).filter((option) => option != null);
      const match = options.find(
        (option) => String(option).trim().toLowerCase() === value.toLowerCase(),
      );
      if (match === undefined) {
        invalid.add(column.id);
        continue;
      }
      state.filters[column.id] = String(match);
    } else {
      state.filters[column.id] = value;
    }
  }

  for (const token of (params.get("sort") ?? "").split(",").filter(Boolean)) {
    const [columnId, direction, extra] = token.trim().split(":");
    const column = columns.find((candidate) => candidate.id === columnId);
    if (
      !column || column.sortable === false || extra !== undefined ||
      !["asc", "desc"].includes(direction) ||
      state.sorting.some((sort) => sort.columnId === columnId)
    ) {
      invalid.add("sort");
      continue;
    }
    state.sorting.push({ columnId, direction });
  }

  state.pageSize = positiveInteger(params, "pageSize", PAGE_SIZES[0], invalid);
  if (!PAGE_SIZES.includes(state.pageSize)) {
    invalid.add("pageSize");
    state.pageSize = PAGE_SIZES[0];
  }

  const requestedPage = positiveInteger(params, "page", 1, invalid);
  const total = filterRows(rows, columns, state.filters).length;
  const pageCount = Math.max(1, Math.ceil(total / state.pageSize));
  state.page = Math.min(requestedPage, pageCount);
  if (state.page !== requestedPage) invalid.add("page");

  return { state, invalid: [...invalid] };
}

export function serializeGridQuery(params, state, columns) {
  const result = new URLSearchParams(params);
  for (const column of columns.filter((column) => column.filter)) {
    result.delete(column.id);
    const value = (state.filters[column.id] ?? "").trim();
    if (value) result.set(column.id, value);
  }

  result.delete("sort");
  if (state.sorting.length) {
    result.set("sort", state.sorting.map(
      (sort) => `${sort.columnId}:${sort.direction}`,
    ).join(","));
  }

  result.delete("page");
  result.delete("pageSize");
  if (state.page !== 1) result.set("page", String(state.page));
  if (state.pageSize !== PAGE_SIZES[0]) result.set("pageSize", String(state.pageSize));
  return result;
}
