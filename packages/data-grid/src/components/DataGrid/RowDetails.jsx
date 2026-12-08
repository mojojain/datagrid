"use client";

import { useMemo, useReducer } from "react";
import { createColumns } from "../../data/grid-columns.js";
import { sortRows } from "../../data/grid-model.js";
import { createGridState, gridReducer } from "../../state/grid-state.js";
import { SortIcon } from "@datagrid/ui/icons";
import { useMessages } from "../../locales/use-messages.js";
import gridStyles from "@datagrid/ui/styles/grid.css";
import styles from "./RowDetails.module.css";
import GridCellValue from "./GridCellValue.jsx";
import ScrollArea from "@datagrid/ui/scroll-area";

export default function RowDetails({ id, parentId, rows, options, formatting, locale }) {
  const placeholders = useMessages(locale);
  const [state, dispatch] = useReducer(gridReducer, createGridState(1));
  const columns = useMemo(() => createColumns(options.columns, formatting), [options.columns, formatting]);
  const labels = placeholders.rowDetails;
  const title = labels.table(options.header ?? options.title ?? options.id ?? labels.title, parentId);
  const records = rows ?? [];
  const ids = new Set();
  const valid = Array.isArray(records) && records.every((record) => {
    if (!record || typeof record !== "object" || Array.isArray(record)) return false;
    const key = record[options.rowId];
    if (!(typeof key === "string" && key.trim() || typeof key === "number" && Number.isFinite(key)) || ids.has(key)) return false;
    ids.add(key);
    return true;
  });
  if (!valid) return <div id={id} className={styles.panel}><p role="alert">{labels.invalid}</p></div>;
  const sorted = sortRows(records, columns, state.sorting, locale);
  return (
    <section id={id} className={styles.panel} aria-label={title}>
      <header className={styles.heading}>
        <h3>{title}</h3>
        <span>{labels.count(records.length)}</span>
      </header>
      <ScrollArea className={styles.scroll}
        role="region" aria-label={placeholders.grid.tableRegion(title)} tabIndex={0}>
        <table className={styles.table}>
          <caption className={gridStyles.visuallyHidden}>{title}</caption>
          <thead>
            <tr>
              {columns.map((column) => {
                const priority = state.sorting.findIndex((sort) => sort.columnId === column.id);
                const sort = state.sorting[priority];
                return (
                  <th key={column.id} scope="col"
                    aria-sort={priority === 0 ? (sort.direction === "asc" ? "ascending" : "descending") : undefined}>
                    {column.sortable === false ? column.header : (
                      <button type="button" aria-label={placeholders.grid.sortBy(column.header)}
                        onClick={() => dispatch({ type: "sort", columnId: column.id })}>
                        {column.header}{sort && <SortIcon direction={sort.direction} />}
                        {sort && state.sorting.length > 1 && <span aria-hidden="true">{priority + 1}</span>}
                      </button>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {sorted.map((record) => (
              <tr key={record[options.rowId]}>
                {columns.map((column) => (
                  <td key={column.id}>
                    <GridCellValue value={column.accessor(record)} row={record} column={column} locale={locale} />
                  </td>
                ))}
              </tr>
            ))}
            {!records.length && <tr><td colSpan={columns.length}>{labels.empty}</td></tr>}
          </tbody>
        </table>
      </ScrollArea>
    </section>
  );
}
