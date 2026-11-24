import settings from "@/config/grid.json";
import placeholders from "@/config/placeholders";
import { paginateRows } from "./grid-model";

export function getPaginationOptions(overrides = {}) {
  if (!overrides || typeof overrides !== "object" || Array.isArray(overrides)) {
    throw new Error(placeholders.grid.invalidPagination);
  }
  const options = { ...settings.pagination, ...overrides };
  if (!["pagination", "none", "lazy"].includes(options.mode) ||
      !["scroll", "button"].includes(options.lazyLoadTrigger)) {
    throw new Error(placeholders.grid.invalidPagination);
  }
  return options;
}

export function getClientPage(rows, page, pageSize, mode) {
  if (mode === "none") return paginateRows(rows, 1, Math.max(1, rows.length));
  const result = paginateRows(rows, page, pageSize);
  return mode === "lazy"
    ? { ...result, start: result.total ? 1 : 0, rows: rows.slice(0, result.end) }
    : result;
}
