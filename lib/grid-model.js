import gridSettings from "@/config/grid";
import placeholders from "@/config/placeholders";
import { filterByConditions } from "./filter-model";

/**
 * @typedef {object} GridColumn
 * @property {string} id Unique column identifier.
 * @property {string} header Visible column label.
 * @property {(row: object) => string | number | null} [accessor] Optional alternative to a field name.
 * @property {"text" | "number" | "date"} [type]
 * @property {"text" | "select"} [filter]
 * @property {string} [field] Record field updated by an editor.
 * @property {string[]} [options] Shared record choices, filter choices, and select-editor choices.
 * @property {{background?: string, color?: string, colors?: Object<string, {background?: string, color?: string}>}} [tag] Display-only tag colors, using lowercase CSS names or hex.
 * @property {{type: "text" | "email" | "number" | "date" | "url" | "textarea" | "select", options?: string[], maxLength?: number, step?: number}} [editor] options is retained only for legacy direct consumers.
 * @property {boolean} [sortable]
 * @property {(value: string | number, row: object) => import("react").ReactNode} [render]
 */

/** @param {GridColumn[]} columns */
export function filterRows(rows, columns, filters, conditions = [], match = "and", timeZone = gridSettings.formatting.timeZone, search = "", operators) {
  const searchQuery = search.trim().toLowerCase();
  const filtered = rows.filter((row) =>
    (!searchQuery || columns.some((column) =>
      String(column.accessor(row) ?? "").toLowerCase().includes(searchQuery))) &&
    columns.every((column) => {
      const query = (filters[column.id] ?? "").trim().toLowerCase();
      if (!query) return true;

      const value = String(column.accessor(row) ?? "").trim().toLowerCase();
      return column.filter === "select"
        ? value === query
        : value.includes(query);
    }),
  );
  return filterByConditions(filtered, columns, conditions, match, timeZone, operators);
}

function compareValues(left, right, type, direction, collator) {
  // Missing values stay last in both directions.
  if (left == null && right == null) return 0;
  if (left == null) return 1;
  if (right == null) return -1;

  let comparison;
  if (type === "number") {
    comparison = left - right;
  } else if (type === "date") {
    comparison = Date.parse(left) - Date.parse(right);
  } else {
    comparison = collator.compare(String(left), String(right));
  }
  return direction === "desc" ? -comparison : comparison;
}

/** @param {GridColumn[]} columns */
export function sortRows(rows, columns, sorting, locale = gridSettings.formatting.locale) {
  const collator = new Intl.Collator(locale, { sensitivity: "base", numeric: true });
  const sortColumns = sorting.map((sort) => {
    const column = columns.find((candidate) => candidate.id === sort.columnId);
    if (!column) throw new Error(placeholders.errors.unknownSort(sort.columnId));
    return { column, direction: sort.direction };
  });

  // Copy first; stable Array.sort preserves input order when all keys tie.
  return [...rows].sort((left, right) => {
    for (const { column, direction } of sortColumns) {
      const comparison = compareValues(
        column.accessor(left),
        column.accessor(right),
        column.type,
        direction,
        collator,
      );
      if (comparison !== 0) return comparison;
    }
    return 0;
  });
}

export function paginateRows(rows, requestedPage, pageSize) {
  if (!Number.isInteger(pageSize) || pageSize < 1) {
    throw new RangeError(placeholders.errors.invalidPageSize);
  }
  if (!Number.isInteger(requestedPage) || requestedPage < 1) {
    throw new RangeError(placeholders.errors.invalidPage);
  }

  const total = rows.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(requestedPage, pageCount);
  const offset = (page - 1) * pageSize;

  return {
    rows: rows.slice(offset, offset + pageSize),
    page,
    pageCount,
    total,
    start: total === 0 ? 0 : offset + 1,
    end: Math.min(offset + pageSize, total),
  };
}
