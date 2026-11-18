"use client";

import { useId, useMemo, useReducer } from "react";
import { filterRows, paginateRows, sortRows } from "./grid-model";
import { createGridState, gridReducer, PAGE_SIZES } from "./grid-state";
import styles from "./DataGrid.module.css";

/**
 * A client-side table for a complete dataset. Columns and row IDs must be stable.
 * @param {object} props
 * @param {object[]} props.rows
 * @param {import("./grid-model").GridColumn[]} props.columns
 * @param {(row: object) => string | number} props.getRowId
 * @param {string} [props.title]
 * @param {number} [props.initialPageSize]
 * @param {import("./grid-state").GridState} [props.state]
 * @param {(action: object) => void} [props.onAction]
 */
export default function DataGrid({
  rows,
  columns,
  getRowId,
  title = "Records",
  initialPageSize = PAGE_SIZES[0],
  state: controlledState,
  onAction,
}) {
  const id = useId();
  const [localState, localDispatch] = useReducer(
    gridReducer,
    initialPageSize,
    createGridState,
  );
  if ((controlledState === undefined) !== (onAction === undefined)) {
    throw new Error("Controlled grids require both state and onAction.");
  }
  const state = controlledState ?? localState;
  const dispatch = onAction ?? localDispatch;
  const processedRows = useMemo(
    () => sortRows(filterRows(rows, columns, state.filters), columns, state.sorting),
    [rows, columns, state.filters, state.sorting],
  );
  const result = paginateRows(processedRows, state.page, state.pageSize);
  const pageSizes = [...new Set([initialPageSize, ...PAGE_SIZES])].sort((a, b) => a - b);

  // Persist a clamped page so it cannot reappear when the dataset grows again.
  if (!controlledState && result.page !== state.page) {
    localDispatch({ type: "page", value: result.page });
  }

  const sortingSummary = state.sorting.map((sort, index) => {
    const column = columns.find((candidate) => candidate.id === sort.columnId);
    return `${column.header} ${sort.direction === "asc" ? "ascending" : "descending"} (${index + 1})`;
  });

  return (
    <div className={styles.grid}>
      <div className={styles.filters}>
        {columns.filter((column) => column.filter).map((column) => {
          const filterId = `${id}-${column.id}`;
          const value = state.filters[column.id] ?? "";
          const onChange = (event) =>
            dispatch({
              type: "filter",
              columnId: column.id,
              value: event.target.value,
            });

          return (
            <div className={styles.field} key={column.id}>
              <label htmlFor={filterId}>Filter {column.header}</label>
              {column.filter === "select" ? (
                <select id={filterId} value={value} onChange={onChange}>
                  <option value="">All</option>
                  {[...new Set(rows.map(column.accessor).filter((item) => item != null))]
                    .sort((a, b) => String(a).localeCompare(String(b)))
                    .map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                </select>
              ) : (
                <input
                  id={filterId}
                  type="search"
                  value={value}
                  onChange={onChange}
                  placeholder="Search..."
                />
              )}
            </div>
          );
        })}
        <button
          type="button"
          className={styles.button}
          disabled={!Object.values(state.filters).some((value) => value.trim())}
          onClick={() => dispatch({ type: "clearFilters" })}
        >
          Clear filters
        </button>
      </div>

      <div className={styles.sorting}>
        <p aria-live="polite" className={styles.summary}>
          {sortingSummary.length ? `Sorted by ${sortingSummary.join(", ")}.` : "Original order."}
        </p>
        <button
          type="button"
          className={styles.button}
          disabled={!state.sorting.length}
          onClick={() => dispatch({ type: "clearSorting" })}
        >
          Clear sorting
        </button>
      </div>

      <div
        className={styles.tableScroll}
        tabIndex={0}
        role="region"
        aria-label={`${title} table, scroll horizontally if needed`}
      >
        <table className={styles.table}>
          <caption className={styles.visuallyHidden}>{title}</caption>
          <thead>
            <tr>
              {columns.map((column) => {
                const priority = state.sorting.findIndex((sort) => sort.columnId === column.id);
                const sort = state.sorting[priority];
                return (
                  <th
                    key={column.id}
                    scope="col"
                    aria-sort={priority === 0
                      ? (sort.direction === "asc" ? "ascending" : "descending")
                      : undefined}
                  >
                    {column.sortable === false ? column.header : (
                      <button
                        type="button"
                        aria-label={`Sort by ${column.header}`}
                        onClick={() => dispatch({ type: "sort", columnId: column.id })}
                      >
                        {column.header}
                        <span aria-hidden="true" className={styles.sortBadge}>
                          {sort ? `${sort.direction.toUpperCase()} ${priority + 1}` : "-"}
                        </span>
                      </button>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {result.rows.map((row) => (
              <tr key={getRowId(row)}>
                {columns.map((column) => {
                  const value = column.accessor(row);
                  return (
                    <td key={column.id}>
                      {value == null ? "Not provided" : column.render ? column.render(value, row) : value}
                    </td>
                  );
                })}
              </tr>
            ))}
            {!result.total && (
              <tr>
                <td colSpan={columns.length} className={styles.empty}>
                  {rows.length ? "No matching records." : "No records available."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className={styles.pagination}>
        <p aria-live="polite">{result.start}-{result.end} of {result.total} records</p>
        <div className={styles.pageControls}>
          <label htmlFor={`${id}-page-size`}>Rows per page</label>
          <select
            id={`${id}-page-size`}
            value={state.pageSize}
            onChange={(event) => dispatch({ type: "pageSize", value: Number(event.target.value) })}
          >
            {pageSizes.map((size) => (
              <option key={size} value={size}>{size}</option>
            ))}
          </select>
          <button
            type="button"
            className={styles.button}
            aria-label="Previous page"
            disabled={result.page === 1}
            onClick={() => dispatch({ type: "page", value: result.page - 1 })}
          >
            Previous
          </button>
          <span>Page {result.page} of {result.pageCount}</span>
          <button
            type="button"
            className={styles.button}
            aria-label="Next page"
            disabled={result.page === result.pageCount}
            onClick={() => dispatch({ type: "page", value: result.page + 1 })}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
