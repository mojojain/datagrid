"use client";

import { useCallback, useId, useMemo, useRef, useState } from "react";
import { filterRows, sortRows } from "@/lib/grid-model";
import { getClientPage, getPaginationOptions } from "@/lib/pagination";
import { useGridState } from "@/hooks/use-grid-state";
import { activeTemplate } from "@/config/grid";
import { getGridFeatures } from "@/config/grid-features";
import gridConfig from "@/config/grid.json";
import placeholders from "@/config/placeholders";
import styles from "@/components/common/Grid.module.css";
import EditableCell from "@/components/EditableCell/EditableCell";
import SelectionToolbar from "@/components/SelectionToolbar/SelectionToolbar";
import ColumnSettingsDrawer from "@/components/ColumnSettingsDrawer/ColumnSettingsDrawer";
import ColumnResizeHandle from "@/components/ColumnResizeHandle/ColumnResizeHandle";
import ColumnFilter from "@/components/ColumnFilter/ColumnFilter";
import AdvancedFilters from "@/components/AdvancedFilters/AdvancedFilters";
import FilterTags from "@/components/FilterTags/FilterTags";
import ExportMenu from "@/components/ExportMenu/ExportMenu";
import { useColumnSettings } from "@/hooks/use-column-settings";
import { downloadCsv } from "@/services/csv-export";
import { recordPageUrl } from "@/services/records-api";
import { useServerRecords } from "@/hooks/use-server-records";
import { serializeGridPreferences } from "@/state/grid-preferences";
import GoToPage from "@/components/GoToPage/GoToPage";
import LazyLoadControl from "@/components/LazyLoadControl/LazyLoadControl";
import { AddIcon, ChevronLeftIcon, ChevronRightIcon, ColumnsIcon, SearchIcon, SortIcon, SpinnerIcon } from "@/components/common/Icons/Icons";
import { getTableOptions } from "@/lib/table-options";

/**
 * A client-side table for a complete dataset. Columns and row IDs must be stable.
 * @param {object} props
 * @param {object[]} props.rows
 * @param {import("@/lib/grid-model").GridColumn[]} props.columns
 * @param {(row: object) => string | number} props.getRowId
 * @param {string} [props.title]
 * @param {string} [props.heading]
 * @param {number} [props.initialPageSize]
 * @param {number[]} [props.pageSizeOptions]
 * @param {object} [props.tableOptions] Global table appearance and sticky-layout overrides.
 * @param {{mode?: "pagination" | "none" | "lazy", lazyLoadTrigger?: "scroll" | "button", showNavigationIcons?: boolean}} [props.paginationOptions]
 * @param {string} [props.locale]
 * @param {string} [props.timeZone]
 * @param {Partial<import("@/config/grid-features").GridFeatures>} [props.features]
 * @param {{placement?: "header" | "toolbar"}} [props.filteringOptions]
 * @param {(row: object, column: object, value: string | number | null) => Promise<void>} [props.onCellSave]
 * @param {{actionDisplay?: "icons" | "text", actionPosition?: "left" | "right"}} [props.editingOptions]
 * @param {{enabled: boolean, bulkEdit?: boolean, delete?: boolean}} [props.selectionOptions]
 * @param {(ids: (string | number)[], column: object, value: string) => Promise<void>} [props.onBulkEdit]
 * @param {(ids: (string | number)[]) => Promise<void>} [props.onDelete]
 * @param {string} [props.columnSettingsKey]
 * @param {string} [props.stateKey] Optional query-state key separate from column preferences.
 * @param {string} [props.exportFileName]
 * @param {string} [props.addLabel]
 * @param {() => void} [props.onAdd]
 * @param {{url: string, config: object, revision?: number}} [props.server] Omit for client-side processing.
 */
export default function DataGrid({
  rows: initialRows,
  columns,
  getRowId,
  title = placeholders.grid.title,
  heading = title,
  initialPageSize = activeTemplate.pagination.defaultPageSize,
  pageSizeOptions = activeTemplate.pagination.pageSizes,
  paginationOptions = activeTemplate.pagination,
  tableOptions,
  locale = activeTemplate.formatting.locale,
  timeZone = activeTemplate.formatting.timeZone,
  features: featureOverrides,
  filteringOptions,
  onCellSave,
  editingOptions,
  selectionOptions,
  onBulkEdit,
  onDelete,
  columnSettingsKey,
  stateKey,
  exportFileName = "records.csv",
  addLabel,
  onAdd,
  server,
}) {
  const features = getGridFeatures(featureOverrides);
  const paging = getPaginationOptions(paginationOptions);
  const table = getTableOptions(tableOptions);
  const lazy = paging.mode === "lazy";
  const filterPlacement = filteringOptions?.placement ?? gridConfig.filtering.placement;
  if (filterPlacement !== "header" && filterPlacement !== "toolbar") {
    throw new Error(placeholders.filtering.invalidPlacement);
  }
  const id = useId();
  const [bulkPending, setBulkPending] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [exportError, setExportError] = useState(null);
  const [loadSource, setLoadSource] = useState({
    mode: paging.mode, url: server?.url, revision: server?.revision, config: server?.config,
  });
  const scrollRoot = useRef(null);
  const layout = useColumnSettings(columns, columnSettingsKey);
  const columnWidths = layout.preferences.widths;
  const visibleColumns = layout.orderedColumns.filter((column) => !layout.preferences.hidden.includes(column.id));
  const pageSizes = [...new Set([initialPageSize, ...pageSizeOptions])].sort((a, b) => a - b);
  const { state, dispatch, error: stateError, reset: resetState } =
    useGridState(columns, stateKey ?? columnSettingsKey, initialPageSize, pageSizes, paging.mode === "pagination");
  const query = serializeGridPreferences(features.allowAdvancedFilters ? state : { ...state, conditions: [] });
  const remote = useServerRecords(paging.mode === "none" ? undefined : server, query, lazy);
  const serverSide = Boolean(server);
  const rows = serverSide ? remote.rows : initialRows;
  const processedRows = useMemo(
    () => serverSide ? rows : sortRows(filterRows(rows, columns, state.filters, features.allowAdvancedFilters ? state.conditions : [],
      state.match, timeZone, state.search), columns, state.sorting, locale),
    [serverSide, rows, columns, state.search, state.filters, state.conditions, state.match, state.sorting, locale, timeZone, features.allowAdvancedFilters],
  );
  const result = serverSide
    ? { ...(remote.pagination ?? { page: state.page, pageCount: state.page, total: 0, start: 0, end: 0 }), rows }
    : getClientPage(processedRows, state.page, state.pageSize, paging.mode);
  const selectable = features.allowSelection && selectionOptions?.enabled === true;
  const selectionWidth = selectable ? 44 : 0;
  const columnsWidth = visibleColumns.reduce((total, column) => total + columnWidths[column.id], 0);
  const availableIds = new Set(rows.map(getRowId));
  const selectedIds = selectable ? state.selectedIds.filter((rowId) => serverSide || availableIds.has(rowId)) : [];
  const selected = new Set(selectedIds);
  const pageIds = result.rows.map(getRowId);
  const allPageSelected = pageIds.length > 0 && pageIds.every((rowId) => selected.has(rowId));
  const somePageSelected = pageIds.some((rowId) => selected.has(rowId));
  const hasFilters = Boolean(state.search || Object.values(state.filters).some(Boolean) ||
    (features.allowAdvancedFilters && (state.conditions.length || state.match !== gridConfig.filtering.defaultMatch)));
  const toolsError = (features.allowExport ? exportError : null) ?? layout.error;
  const loading = serverSide && remote.status === "loading";
  const pageUnavailable = serverSide && remote.status !== "success";
  const restartLoading = loadSource.mode !== paging.mode || (lazy &&
    (loadSource.url !== server?.url || loadSource.revision !== server?.revision || loadSource.config !== server?.config));
  const loadMore = useCallback(() => dispatch({ type: "page", value: state.page + 1 }), [dispatch, state.page]);

  if (selectedIds.length !== state.selectedIds.length) {
    dispatch({ type: "setSelection", ids: selectedIds });
  }

  if (restartLoading) {
    setLoadSource({ mode: paging.mode, url: server?.url, revision: server?.revision, config: server?.config });
    if (state.page !== 1) dispatch({ type: "page", value: 1 });
  } else if ((!serverSide || remote.status === "success") && result.page !== state.page) {
    // Persist a clamped page so it cannot reappear when the dataset grows again.
    dispatch({ type: "page", value: result.page });
  }

  function exportRows(scope) {
    try {
      if (serverSide) {
        const parameters = { format: "csv", columns: JSON.stringify(visibleColumns.map((column) => column.id)) };
        if (scope === "selected") parameters.ids = JSON.stringify(selectedIds);
        const link = document.createElement("a");
        link.href = recordPageUrl(server.url, query, parameters);
        link.download = exportFileName;
        document.body.append(link);
        try {
          link.click();
        } finally {
          link.remove();
        }
        setExportError(null);
        return;
      }
      const exported = scope === "selected"
        ? sortRows(rows.filter((row) => selected.has(getRowId(row))), columns, state.sorting, locale)
        : processedRows;
      downloadCsv(exported, visibleColumns, exportFileName);
      setExportError(null);
    } catch {
      setExportError(placeholders.tools.exportError);
    }
  }

  function resizeColumn(column, width) {
    layout.update({
      ...layout.preferences,
      widths: { ...columnWidths, [column.id]: width },
    });
  }

  async function deleteSelectedRows(ids) {
    await onDelete(ids);
    const deleted = new Set(ids);
    dispatch({ type: "setSelection", ids: state.selectedIds.filter((id) => !deleted.has(id)) });
  }

  if (serverSide && paging.mode === "none") {
    return (
      <section className={styles.modeMessage} aria-label={title}>
        <h2 className={styles.title}>{heading}</h2>
        <p role="alert">{placeholders.grid.unsupportedNoPagination}</p>
      </section>
    );
  }

  /**
   * const columns = [
  { id: "name", header: "Name", accessor: (row) => row.name, filter: "text" },
  { id: "department", header: "Department", accessor: (row) => row.department, filter: "select" },
  { id: "salary", header: "Salary", accessor: (row) => row.salary, type: "number", render: (value) => currency.format(value) },
  { id: "joinedAt", header: "Joined", accessor: (row) => row.joinedAt, type: "date", render: (value) => date.format(new Date(value)) },
  { id: "status", header: "Status", accessor: (row) => row.status, filter: "select" },
];

  department : "Engineering"
  id : 1
  joinedAt : "2019-01-01"
  name : "Ada Morgan"
  salary : 60000
  status : "Active"
   */
  return (
    <div className={`${styles.grid}${table.sticky ? ` ${styles.stickyGrid}` : ""}`}
      data-striped={table.striped || undefined} data-bordered={table.bordered || undefined}
      data-compact={table.compact || undefined} data-hover={table.hover || undefined}
      data-has-selection={selectedIds.length > 0 || undefined}>
      {columnSettingsKey && (
        <header className={styles.topActions}>
          <h2 className={styles.title}>{heading}</h2>
          <div className={styles.actionButtons}>
            {features.allowExport && <ExportMenu disabled={bulkPending} selectedCount={selectedIds.length} onExport={exportRows} />}
            <button type="button" className={`${styles.button} ${styles.iconButton}`} onClick={() => setSettingsOpen(true)}>
              <ColumnsIcon />
              {placeholders.tools.columns}
            </button>
            {features.allowAddRow && onAdd && (
              <button type="button" className={`${styles.button} ${styles.iconButton} ${styles.primaryButton}`}
                disabled={bulkPending} onClick={onAdd}>
                <AddIcon />
                {addLabel}
              </button>
            )}
          </div>
        </header>
      )}
      {toolsError && <p role="alert" className={styles.toolsError}>{toolsError}</p>}
      {loading && (
        <p role="status" className={paging.mode === "pagination" ? styles.visuallyHidden : undefined}>
          {placeholders.records.loadingPage}
        </p>
      )}
      {serverSide && remote.error && (
        <div role="alert" className={styles.toolsError}>
          <p>{remote.error}</p>
          <button type="button" className={styles.button} onClick={remote.retry}>{placeholders.records.retry}</button>
        </div>
      )}
      {stateError && (
        <div role="alert" className={styles.toolsError}>
          <p>{stateError}</p>
          <button type="button" className={styles.button} onClick={resetState}>{placeholders.persistence.reset}</button>
        </div>
      )}
      {settingsOpen && (
        <ColumnSettingsDrawer
          columns={layout.orderedColumns}
          preferences={layout.preferences}
          allowReorder={features.allowColumnReorder}
          onChange={layout.update}
          onReset={layout.reset}
          onClose={() => setSettingsOpen(false)}
          error={layout.error}
        />
      )}
      <div className={styles.filters}>
        <div className={styles.globalSearchField}>
          <SearchIcon />
          <input type="search" className={styles.globalSearch} aria-label={placeholders.grid.searchAll}
            placeholder={placeholders.grid.search} value={state.search}
            onChange={(event) => dispatch({ type: "search", value: event.target.value })} />
        </div>
        {features.allowAdvancedFilters && (
          <AdvancedFilters columns={columns} rows={rows} conditions={state.conditions} match={state.match} dispatch={dispatch} />
        )}
        <FilterTags columns={columns}
          state={features.allowAdvancedFilters ? state : { ...state, conditions: [] }} dispatch={dispatch} />
        <button
          type="button"
          className={styles.button}
          disabled={!hasFilters && !state.sorting.length}
          onClick={() => dispatch({ type: "clearAll" })}
        >
          {placeholders.grid.clearAll}
        </button>
        {filterPlacement === "toolbar" && columns.filter((column) => column.filter).map((column) => (
          <ColumnFilter key={column.id} column={column} rows={rows} locale={locale} placement="toolbar"
            value={state.filters[column.id] ?? ""}
            onChange={(value) => dispatch({ type: "filter", columnId: column.id, value })} />
        ))}
      </div>

      {selectedIds.length > 0 && (
        <SelectionToolbar
          ids={selectedIds}
          columns={columns.filter((column) => column.editor?.type === "select")}
          onBulkEdit={!features.allowEditing || selectionOptions.bulkEdit === false ? undefined : onBulkEdit}
          onDelete={selectionOptions.delete === false || !onDelete ? undefined : deleteSelectedRows}
          onClear={() => dispatch({ type: "setSelection", ids: [] })}
          busy={bulkPending}
          onBusyChange={setBulkPending}
        />
      )}

      <div
        ref={scrollRoot}
        className={`${styles.tableScroll}${lazy ? ` ${styles.lazyScroll}` : ""}`}
        inert={bulkPending || (lazy ? loading && !rows.length : pageUnavailable) || undefined}
        aria-busy={serverSide ? loading : undefined}
        data-loading={loading && !lazy || undefined}
        tabIndex={0}
        role="region"
        aria-label={placeholders.grid.tableRegion(title)}
      >
        <table
          className={styles.table}
          style={{
            tableLayout: "fixed",
            width: "100%",
            minWidth: columnsWidth + selectionWidth,
          }}
        >
          <caption className={styles.visuallyHidden}>{title}</caption>
          <colgroup>
            {selectable && <col style={{ width: selectionWidth }} />}
            {visibleColumns.map((column, index) => (
              <col key={column.id} style={{
                width: index === visibleColumns.length - 1 ? "auto" : columnWidths[column.id],
              }} />
            ))}
          </colgroup>
          <thead>
            <tr>
              {selectable && (
                <th scope="col" className={styles.selectionCell}>
                  <input
                    className={styles.rowCheckbox}
                    type="checkbox"
                    aria-label={lazy ? placeholders.selection.loaded
                      : paging.mode === "none" ? placeholders.selection.all : placeholders.selection.page}
                    checked={allPageSelected}
                    disabled={pageIds.length === 0 || bulkPending}
                    ref={(input) => {
                      if (input) input.indeterminate = somePageSelected && !allPageSelected;
                    }}
                    onChange={(event) => dispatch({
                      type: "selectPage", ids: pageIds, selected: event.target.checked,
                    })}
                  />
                </th>
              )}
              {visibleColumns.map((column) => {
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
                    <div className={styles.columnHeader}>
                      {column.sortable === false ? <span className={styles.columnTitle}>{column.header}</span> : (
                        <button
                          type="button"
                          className={styles.sortButton}
                          aria-label={placeholders.grid.sortBy(column.header)}
                          aria-description={sort ? placeholders.grid.sortItem(column.header,
                            sort.direction === "asc" ? placeholders.grid.ascending : placeholders.grid.descending,
                            priority + 1) : undefined}
                          onClick={() => dispatch({ type: "sort", columnId: column.id })}
                        >
                          <span className={styles.columnTitle}>{column.header}</span>
                          <SortIcon className={styles.sortIcon} direction={sort?.direction} />
                          {sort && state.sorting.length > 1 && (
                            <span aria-hidden="true" className={styles.sortBadge}>{priority + 1}</span>
                          )}
                        </button>
                      )}
                      {column.filter && filterPlacement === "header" && (
                        <ColumnFilter column={column} rows={rows} locale={locale}
                          value={state.filters[column.id] ?? ""}
                          onChange={(value) => dispatch({ type: "filter", columnId: column.id, value })} />
                      )}
                    </div>
                    {features.allowResize && columnSettingsKey && (
                      <ColumnResizeHandle
                        column={column}
                        width={columnWidths[column.id]}
                        onResize={(width) => resizeColumn(column, width)}
                      />
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {result.rows.map((row) => (
              <tr key={getRowId(row)} aria-selected={selectable ? selected.has(getRowId(row)) : undefined}>
                {selectable && (
                  <td className={styles.selectionCell}>
                    <input
                      type="checkbox"
                      className={styles.rowCheckbox}
                      aria-label={placeholders.selection.row(getRowId(row))}
                      checked={selected.has(getRowId(row))}
                      disabled={bulkPending}
                      onChange={() => dispatch({ type: "selectRow", id: getRowId(row) })}
                    />
                  </td>
                )}
                {visibleColumns.map((column) => {
                  const value = column.accessor(row);
                  const content = value == null ? placeholders.grid.notProvided
                    : column.render ? column.render(value, row) : value;
                  return (
                    <td key={column.id} className={features.allowEditing && column.editor && onCellSave ? styles.editableCell : undefined}>
                      {features.allowEditing && column.editor && onCellSave ? (
                        <EditableCell
                          value={value}
                          column={column}
                          onSave={(nextValue) => onCellSave(row, column, nextValue)}
                          options={{ ...gridConfig.editing, ...editingOptions }}
                        >
                          {content}
                        </EditableCell>
                      ) : <span className={styles.cellValue}>{content}</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
            {!result.total && (!serverSide || remote.status === "success") && (
              <tr>
                <td colSpan={visibleColumns.length + (selectable ? 1 : 0)} className={styles.empty}>
                  {rows.length || (serverSide && hasFilters) ? placeholders.grid.noMatches : placeholders.grid.empty}
                </td>
              </tr>
            )}
          </tbody>
        </table>
        {lazy && (
          <LazyLoadControl trigger={paging.lazyLoadTrigger} scrollRoot={scrollRoot}
            hasMore={result.page < result.pageCount} loading={loading}
            disabled={bulkPending || (serverSide && remote.status !== "success")} onLoadMore={loadMore} />
        )}
      </div>

      {paging.mode !== "none" && (
        <div className={styles.pagination}>
          <p aria-live="polite">{placeholders.grid.range(result.start, result.end, result.total)}</p>
          {paging.mode === "pagination" && (
            <div className={styles.pageControls}>
              <label htmlFor={`${id}-page-size`}>{placeholders.grid.rowsPerPage}</label>
              <select
                id={`${id}-page-size`}
                value={state.pageSize}
                disabled={bulkPending || pageUnavailable}
                onChange={(event) => dispatch({ type: "pageSize", value: Number(event.target.value) })}
              >
                {pageSizes.map((size) => (
                  <option key={size} value={size}>{size}</option>
                ))}
              </select>
              <button
                type="button"
                className={`${styles.button} ${styles.iconButton}`}
                aria-label={placeholders.grid.previousPage}
                disabled={bulkPending || pageUnavailable || result.page === 1}
                onClick={() => dispatch({ type: "page", value: result.page - 1 })}
              >
                {paging.showNavigationIcons && <ChevronLeftIcon />}
                {placeholders.grid.previous}
              </button>
              <span className={styles.pageIndicator}>
                <span className={styles.pageSpinner} aria-hidden="true">
                  {loading && <SpinnerIcon className={styles.pageSpinnerIcon} />}
                </span>
                {placeholders.grid.page(result.page, result.pageCount)}
              </span>
              <button
                type="button"
                className={`${styles.button} ${styles.iconButton}`}
                aria-label={placeholders.grid.nextPage}
                disabled={bulkPending || pageUnavailable || result.page === result.pageCount}
                onClick={() => dispatch({ type: "page", value: result.page + 1 })}
              >
                {placeholders.grid.next}
                {paging.showNavigationIcons && <ChevronRightIcon />}
              </button>
              <GoToPage key={`${result.page}:${result.pageCount}`} page={result.page} pageCount={result.pageCount}
                disabled={bulkPending || pageUnavailable} onGo={(value) => dispatch({ type: "page", value })} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
