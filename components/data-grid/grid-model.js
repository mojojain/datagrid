/**
 * @typedef {object} GridColumn
 * @property {string} id Unique column identifier.
 * @property {string} header Visible column label.
 * @property {(row: object) => string | number | null} accessor
 * @property {"text" | "number" | "date"} [type]
 * @property {"text" | "select"} [filter]
 * @property {boolean} [sortable]
 * @property {(value: string | number, row: object) => import("react").ReactNode} [render]
 */

const collator = new Intl.Collator("en", { sensitivity: "base", numeric: true });

/** @param {GridColumn[]} columns */
export function filterRows(rows, columns, filters) {
  return rows.filter((row) =>
    columns.every((column) => {
      const query = (filters[column.id] ?? "").trim().toLowerCase();
      if (!query) return true;

      const value = String(column.accessor(row) ?? "").trim().toLowerCase();
      return column.filter === "select"
        ? value === query
        : value.includes(query);
    }),
  );
}

function compareValues(left, right, type, direction) {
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
export function sortRows(rows, columns, sorting) {
  const sortColumns = sorting.map((sort) => {
    const column = columns.find((candidate) => candidate.id === sort.columnId);
    if (!column) throw new Error(`Unknown sort column: ${sort.columnId}`);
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
      );
      if (comparison !== 0) return comparison;
    }
    return 0;
  });
}

export function paginateRows(rows, requestedPage, pageSize) {
  if (!Number.isInteger(pageSize) || pageSize < 1) {
    throw new RangeError("Page size must be a positive integer.");
  }
  if (!Number.isInteger(requestedPage) || requestedPage < 1) {
    throw new RangeError("Page must be a positive integer.");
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
