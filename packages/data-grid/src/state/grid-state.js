import placeholders from "../locales/en.js";
import settings from "../schema/grid.js";

export function createGridState(pageSize, defaultMatch = settings.filtering.defaultMatch) {
  return { search: "", filters: {}, conditions: [], match: defaultMatch, sorting: [], page: 1, pageSize, selectedIds: [] };
}

// Update grid state and return to page one when the result set or page size changes.
export function gridReducer(state, action, defaultMatch = settings.filtering.defaultMatch) {
  switch (action.type) {
    case "search":
      return { ...state, search: action.value, page: 1 };
    case "searchMode":
      return { ...state, searchMode: action.value, page: 1 };
    case "filter":
      return {
        ...state,
        filters: { ...state.filters, [action.columnId]: action.value },
        page: 1,
      };
    case "sort": {
      const existing = state.sorting.find(
        (sort) => sort.columnId === action.columnId,
      );
      let sorting;
      if (!existing) {
        sorting = [...state.sorting, { columnId: action.columnId, direction: "asc" }];
      } else if (existing.direction === "asc") {
        sorting = state.sorting.map((sort) =>
          sort.columnId === action.columnId ? { ...sort, direction: "desc" } : sort,
        );
      } else {
        sorting = state.sorting.filter((sort) => sort.columnId !== action.columnId);
      }
      return { ...state, sorting, page: 1 };
    }
    case "clearFilters":
      return { ...state, search: "", filters: {}, conditions: [], match: defaultMatch, page: 1 };
    case "clearAll":
      return {
        ...state, search: "", filters: {}, conditions: [],
        match: defaultMatch, sorting: [], page: 1,
      };
    case "addCondition":
      return {
        ...state,
        conditions: [...state.conditions, {
          id: Math.max(0, ...state.conditions.map((condition) => condition.id)) + 1,
          columnId: action.columnId, operator: action.operator, value: "",
        }],
        page: 1,
      };
    case "updateCondition":
      return { ...state, conditions: state.conditions.map((condition) => condition.id === action.id
        ? { ...condition, ...action.changes } : condition), page: 1 };
    case "removeCondition":
      return { ...state, conditions: state.conditions.filter((condition) => condition.id !== action.id), page: 1 };
    case "matchConditions":
      return { ...state, match: action.value, page: 1 };
    case "restore":
      return { ...action.state, selectedIds: state.selectedIds };
    case "replace":
      return action.state;
    case "reset":
      return createGridState(action.pageSize, defaultMatch);
    case "clearSorting":
      return { ...state, sorting: [], page: 1 };
    case "pageSize":
      return { ...state, pageSize: action.value, page: 1 };
    case "page":
      return { ...state, page: action.value };
    case "selectRow":
      return {
        ...state,
        selectedIds: state.selectedIds.includes(action.id)
          ? state.selectedIds.filter((id) => id !== action.id)
          : [...state.selectedIds, action.id],
      };
    case "selectPage": {
      const selected = new Set(state.selectedIds);
      for (const id of action.ids) {
        if (action.selected) selected.add(id);
        else selected.delete(id);
      }
      return { ...state, selectedIds: [...selected] };
    }
    case "setSelection":
      return { ...state, selectedIds: action.ids };
    default:
      throw new Error(placeholders.errors.unknownAction(action.type));
  }
}
