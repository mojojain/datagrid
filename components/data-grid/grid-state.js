export function createGridState(pageSize) {
  return { filters: {}, sorting: [], page: 1, pageSize };
}

export function gridReducer(state, action) {
  switch (action.type) {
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
      return { ...state, filters: {}, page: 1 };
    case "clearSorting":
      return { ...state, sorting: [], page: 1 };
    case "pageSize":
      return { ...state, pageSize: action.value, page: 1 };
    case "page":
      return { ...state, page: action.value };
    default:
      throw new Error(`Unknown grid action: ${action.type}`);
  }
}
/**
 * @typedef {object} GridState
 * @property {Record<string, string>} filters
 * @property {{ columnId: string, direction: "asc" | "desc" }[]} sorting
 * @property {number} page
 * @property {number} pageSize
 */

export const PAGE_SIZES = [5, 10, 20];

