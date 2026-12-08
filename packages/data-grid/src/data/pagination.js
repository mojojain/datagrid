import settings from "../schema/grid.js";
import { resolveGridOptions } from "./grid-config.js";
import { paginateRows } from "./grid-model.js";

export function getPaginationOptions(overrides = {}) {
  return resolveGridOptions("pagination", overrides, settings.pagination);
}

export function getClientPage(rows, page, pageSize, mode) {
  if (mode === "none") return paginateRows(rows, 1, Math.max(1, rows.length));
  const result = paginateRows(rows, page, pageSize);
  return mode === "lazy"
    ? { ...result, start: result.total ? 1 : 0, rows: rows.slice(0, result.end) }
    : result;
}

export function getPageItems(page, pageCount) {
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, index) => index + 1);
  if (page <= 4) return [1, 2, 3, 4, 5, "gap-end", pageCount];
  if (page >= pageCount - 3) {
    return [1, "gap-start", pageCount - 4, pageCount - 3, pageCount - 2, pageCount - 1, pageCount];
  }
  return [1, "gap-start", page - 1, page, page + 1, "gap-end", pageCount];
}
