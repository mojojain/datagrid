import settings from "../schema/grid.js";
import { getColumnOptions } from "@datagrid/core/column-options";
import placeholders from "../locales/en.js";
import { validCondition } from "../data/filter-model.js";
import { createGridState } from "./grid-state.js";

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const positiveInteger = (value) => Number.isSafeInteger(value) && value > 0;

// Serialize query state for storage or API requests, excluding temporary row selection.
export function serializeGridPreferences(state, version = settings.persistence.version) {
  return JSON.stringify({
    version,
    search: state.search,
    ...(state.searchMode ? { searchMode: state.searchMode } : {}),
    filters: state.filters,
    conditions: state.conditions,
    match: state.match,
    sorting: state.sorting,
    page: state.page,
    pageSize: state.pageSize,
  });
}

// Validate the saved snapshot and keep only preferences supported by the current grid.
export function restoreGridPreferences(snapshot, columns, pageSizes, initialPageSize, {
  version = settings.persistence.version, filtering = settings.filtering, messages = placeholders.persistence,
} = {}) {
  const defaults = createGridState(initialPageSize, filtering.defaultMatch);
  if (!snapshot) return { state: defaults, error: null };
  try {
    const saved = JSON.parse(snapshot);
    if (saved?.storageError) throw new Error(messages.readError);
    if (!isObject(saved) || saved.version !== version ||
        (saved.search !== undefined && typeof saved.search !== "string") ||
        (saved.searchMode !== undefined && !["substring", "fuzzy"].includes(saved.searchMode)) ||
        !isObject(saved.filters) || !Object.values(saved.filters).every((value) => typeof value === "string") ||
        !Array.isArray(saved.sorting) || !saved.sorting.every((sort) => isObject(sort) &&
          typeof sort.columnId === "string" && (sort.direction === "asc" || sort.direction === "desc")) ||
        new Set(saved.sorting.map((sort) => sort.columnId)).size !== saved.sorting.length ||
        !Array.isArray(saved.conditions) || !saved.conditions.every((condition) => isObject(condition) &&
          positiveInteger(condition.id) && typeof condition.columnId === "string" &&
          typeof condition.operator === "string" && typeof condition.value === "string") ||
        new Set(saved.conditions.map((condition) => condition.id)).size !== saved.conditions.length ||
        (saved.match !== "and" && saved.match !== "or") ||
        !positiveInteger(saved.page) || !positiveInteger(saved.pageSize)) {
      throw new Error(messages.invalid);
    }

    const filters = Object.fromEntries(Object.entries(saved.filters).filter(([id, value]) => {
      const column = columns.find((column) => column.id === id);
      if (!column?.filter) return false;
      if (column.filter !== "select" || !value.trim()) return true;
      const choices = getColumnOptions(column);
      return !choices || choices.some((choice) => String(choice) === value);
    }));
    const sorting = saved.sorting.filter((sort) => columns.some((column) =>
      column.id === sort.columnId && column.sortable !== false));
    const conditions = saved.conditions.filter((condition) =>
      validCondition(condition, columns.find((column) => column.id === condition.columnId), filtering.operators));
    const pageSize = pageSizes.includes(saved.pageSize) ? saved.pageSize : initialPageSize;
    const outdated = Object.keys(filters).length !== Object.keys(saved.filters).length ||
      sorting.length !== saved.sorting.length || conditions.length !== saved.conditions.length || pageSize !== saved.pageSize;
    return {
      state: {
        ...defaults, search: saved.search ?? "", filters, sorting, conditions, match: saved.match,
        ...(saved.searchMode === undefined ? {} : { searchMode: saved.searchMode }),
        page: pageSize === saved.pageSize ? saved.page : 1, pageSize,
      },
      error: outdated ? messages.outdated : null,
    };
  } catch (error) {
    return {
      state: defaults,
      error: error instanceof SyntaxError ? messages.invalid : error.message,
    };
  }
}
