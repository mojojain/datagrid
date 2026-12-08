import gridSettings from "../schema/grid.js";
import placeholders from "../locales/en.js";
import { filterByConditions } from "./filter-model.js";
import { sortComparators } from "@datagrid/core/functions";
import { matchesSearch } from "@datagrid/core/fuzzy-match";

/**
 * @typedef {object} GridColumn
 * @property {string} id Unique column identifier.
 * @property {string} header Visible column label.
 * @property {(row: object) => string | number | null} [accessor] Optional alternative to a field name.
 * @property {"text" | "number" | "date"} [type]
 * @property {"text" | "select"} [filter]
 * @property {string} [field] Record field updated by an editor.
 * @property {string[]} [options] Shared record choices, filter choices, and select-editor choices.
 * @property {boolean} [required] Require a nonempty Add Row value and mark its form label. Defaults to false.
 * @property {string} [pattern] Trusted Unicode regular-expression source for text validation.
 * @property {string} [patternMessage] Custom pattern failure text, translated by the application.
 * @property {boolean} [chartable] Set false to exclude a scalar field from chart categories and measures.
 * @property {boolean} [chartSet] Mark a numeric 0/1 membership field for exact Venn overlaps.
 * @property {string} [rowId] Child row ID field; only used with columns for a detail-table definition.
 * @property {GridColumn[]} [columns] Child scalar model. A definition with columns renders only in expandable row details.
 * @property {{background?: string, color?: string, colors?: Object<string, {background?: string, color?: string}>}} [tag] Display-only tag colors, using lowercase CSS names or hex.
 * @property {{type: "icon" | "stock" | "progress" | "barChart" | "rating", icon?: "business" | "person" | "chart" | "document" | "check", changeField?: string, max?: number}} [display] Built-in visual cell renderer.
 * @property {"left" | "right"} [pinned] Initial horizontal pin side.
 * @property {string} [group] Heading for adjacent columns, split at pin boundaries.
 * @property {boolean} [groupable] Set false to exclude this column from loaded-row grouping.
 * @property {{type: "text" | "email" | "number" | "date" | "url" | "textarea" | "select", options?: string[], maxLength?: number, step?: number}} [editor] options is retained only for legacy direct consumers.
 * @property {boolean} [sortable]
 * @property {(value: string | number, row: object) => import("react").ReactNode} [render]
 */

/** @param {GridColumn[]} columns */
export function filterRows(rows, columns, filters, conditions = [], match = "and", timeZone = gridSettings.formatting.timeZone, search = "", operators, searchMode = "substring") {
  const searchQuery = search.trim().toLowerCase();
  const filtered = rows.filter((row) =>
    (!searchQuery || columns.some((column) =>
      matchesSearch(column.accessor(row), searchQuery, searchMode))) &&
    columns.every((column) => {
      const query = (Object.hasOwn(filters, column.id) ? filters[column.id] ?? "" : "").trim().toLowerCase();
      if (!query) return true;

      const value = String(column.accessor(row) ?? "").trim().toLowerCase();
      return column.filter === "select"
        ? value === query
        : value.includes(query);
    }),
  );
  return filterByConditions(filtered, columns, conditions, match, timeZone, operators);
}

function compareValues(left, right, column, direction, collator, leftRow, rightRow) {
  // Missing values stay last in both directions.
  if (left == null && right == null) return 0;
  if (left == null) return 1;
  if (right == null) return -1;

  let comparison;
  if (column.comparator) {
    const comparator = typeof column.comparator === "function" ? column.comparator : sortComparators[column.comparator];
    if (!comparator) throw new RangeError(`Unknown comparator: ${column.comparator}`);
    comparison = comparator(left, right, leftRow, rightRow, column);
    if (!Number.isFinite(comparison)) throw new RangeError("A comparator must return a finite number.");
  } else if (column.type === "number") {
    comparison = left - right;
  } else if (column.type === "date") {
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
        column,
        direction,
        collator,
        left,
        right,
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
