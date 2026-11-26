"use client";

import { useCallback, useId, useMemo, useRef, useState } from "react";
import { filterRows, sortRows } from "@/lib/grid-model";
import { getClientPage, getPageItems, getPaginationOptions } from "@/lib/pagination";
import { useGridState } from "@/hooks/use-grid-state";
import { getGridFeatures } from "@/config/grid-features";
import gridConfig, { savedGridWarnings } from "@/config/grid";
import { gridDesigns, recoverGridColumns, recoverGridSettings, resolveGridOptions } from "@/lib/grid-config";
import { useGridDesign } from "@/hooks/use-grid-design";
import { GridDesignContext } from "@/components/common/GridDesign/GridDesign";
import designStyles from "@/components/common/GridDesign/GridDesign.module.css";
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
import CellTag from "@/components/CellTag/CellTag";
import GoToPage from "@/components/GoToPage/GoToPage";
import { PushPanelOutlet, PushPanelProvider } from "@/components/common/PushPanel/PushPanel";
import LazyLoadControl from "@/components/LazyLoadControl/LazyLoadControl";
import { AddIcon, ChevronLeftIcon, ChevronRightIcon, ColumnsIcon, SearchIcon, SortIcon, SpinnerIcon } from "@/components/common/Icons/Icons";
import { getTableOptions } from "@/lib/table-options";
import GridConfigNotice from "./GridConfigNotice";

// Turn column definitions into accessors and renderers, preserving custom ones.
function createColumns(columns, formatting) {
  if (!Array.isArray(columns)) throw new Error(placeholders.configuration.columnsRequired);
  const { locale, currency, maximumFractionDigits, dateStyle, timeZone } = {
    ...gridConfig.formatting, ...formatting,
  };
  const currencyFormatter = new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits });
  const dateFormatter = new Intl.DateTimeFormat(locale, { dateStyle, timeZone });
  const formatters = {
    currency: (value) => currencyFormatter.format(value),
    date: (value) => dateFormatter.format(new Date(value)),
  };
  return columns.map((column) => {
    if (!column.accessor && !column.field) throw new Error(placeholders.configuration.columnField(column.id));
    if (column.format && !Object.hasOwn(formatters, column.format)) {
      throw new Error(placeholders.errors.unknownFormat(column.format));
    }
    return {
      ...column,
      header: column.header ?? column.id,
      accessor: column.accessor ?? ((row) => row[column.field]),
      render: column.render ?? formatters[column.format],
    };
  });
}

/**
 * Filters, sorts, and paginates rows locally or requests the results from a server.
 * Column and row IDs must be stable.
 * @param {object} props
 * @param {object[]} props.rows
 * @param {object} [props.config] Grid settings, columns, and rowId field. Rows are passed separately.
 * @param {import("@/lib/grid-model").GridColumn[]} [props.columns] Optional override for config.columns.
 * @param {(row: object) => string | number} [props.getRowId] Optional alternative to config.rowId.
 * @param {string} [props.title]
 * @param {string} [props.heading]
 * @param {number} [props.initialPageSize]
 * @param {number[]} [props.pageSizeOptions]
 * @param {object} [props.tableOptions] Global table appearance and sticky-layout overrides.
 * @param {{design?: "classic" | "ocean" | "forest" | "plum" | "graphite" | "amber" | "minimalist", showDesignSwitcher?: boolean}} [props.appearanceOptions]
 * @param {(design: string) => void} [props.onDesignChange] Optional controlled design; otherwise remembered in this tab.
 * @param {{mode?: "pagination" | "none" | "lazy", lazyLoadTrigger?: "scroll" | "button", showNavigationIcons?: boolean}} [props.paginationOptions]
 * @param {string} [props.locale]
 * @param {string} [props.timeZone]
 * @param {Partial<import("@/config/grid-features").GridFeatures>} [props.features]
 * @param {Partial<typeof gridConfig.filtering>} [props.filteringOptions]
 * @param {(row: object, column: object, value: string | number | null) => Promise<void>} [props.onCellSave]
 * @param {{actionDisplay?: "icons" | "text", actionPosition?: "left" | "right"}} [props.editingOptions]
 * @param {{bulkEdit?: boolean, delete?: boolean}} [props.selectionOptions]
 * @param {(ids: (string | number)[], column: object, value: string) => Promise<void>} [props.onBulkEdit]
 * @param {(ids: (string | number)[]) => Promise<void>} [props.onDelete]
 * @param {string} [props.columnSettingsKey]
 * @param {string} [props.stateKey] Optional query-state key separate from column preferences.
 * @param {string} [props.urlPrefix] Prefix shared URL parameters; pass an empty string for a single grid on the page.
 * @param {string} [props.exportFileName]
 * @param {string} [props.addLabel]
 * @param {() => void} [props.onAdd]
 * @param {(controls: {onClose: () => void}) => import("react").ReactNode} [props.renderAddForm] Render an AddRecordDrawer or another PushPanel inside this grid.
 * @param {{url?: string, queryRows?: Function, config: object, revision?: number}} [props.server] Omit for client-side processing.
 */
export default function DataGrid({
  config = gridConfig, columns = config?.columns, getRowId, features, appearanceOptions, tableOptions,
  paginationOptions, editingOptions, selectionOptions, filteringOptions, initialPageSize, pageSizeOptions,
  locale, timeZone, configurationWarnings = [], ...props
}) {
  const { settings, warnings } = recoverGridSettings({
    ...config,
    features: features === undefined ? config?.features : features,
    appearance: appearanceOptions === undefined ? config?.appearance : appearanceOptions,
    table: tableOptions === undefined ? config?.table : tableOptions,
    pagination: paginationOptions === undefined ? config?.pagination
      : paginationOptions && !Array.isArray(paginationOptions) && typeof paginationOptions === "object"
        ? { ...config?.pagination, ...paginationOptions } : paginationOptions,
    editing: editingOptions === undefined ? config?.editing : editingOptions,
    selection: selectionOptions === undefined ? config?.selection : selectionOptions,
    filtering: filteringOptions === undefined ? config?.filtering
      : filteringOptions && !Array.isArray(filteringOptions) && typeof filteringOptions === "object"
        ? { ...config?.filtering, ...filteringOptions } : filteringOptions,
    formatting: locale === undefined && timeZone === undefined ? config?.formatting
      : { ...config?.formatting, ...(locale === undefined ? {} : { locale }), ...(timeZone === undefined ? {} : { timeZone }) },
  }, gridConfig);
  const readId = typeof getRowId === "function" ? getRowId : undefined;
  const recovered = recoverGridColumns(columns, settings.columnSettings, readId, settings.rowId);
  if (recovered.error) return <GridConfigNotice error={recovered.error} />;
  const extraWarnings = [];
  const messages = placeholders.configuration;
  const validSize = (value) => Number.isSafeInteger(value) && value > 0;
  const validInitialSize = initialPageSize === undefined || validSize(initialPageSize);
  const validPageSizes = pageSizeOptions === undefined ||
    (Array.isArray(pageSizeOptions) && pageSizeOptions.length && pageSizeOptions.every(validSize));
  if (!validInitialSize) {
    extraWarnings.push(messages.fallback("pagination.defaultPageSize", messages.positiveInteger, settings.pagination.defaultPageSize));
  }
  if (!validPageSizes) {
    extraWarnings.push(messages.fallback("pagination.pageSizes", messages.positiveIntegerList, settings.pagination.pageSizes));
  }
  return (
    <>
      <GridConfigNotice warnings={[...savedGridWarnings, ...configurationWarnings, ...warnings, ...recovered.warnings, ...extraWarnings]} />
      <GridView {...props} config={settings} columns={recovered.columns} getRowId={readId}
        initialPageSize={validInitialSize ? initialPageSize : undefined}
        pageSizeOptions={validPageSizes ? pageSizeOptions : undefined} />
    </>
  );
}

// Render using the validated and repaired configuration.
function GridView({
  config = gridConfig,
  rows: initialRows,
  columns: columnDefinitions = config.columns,
  getRowId: readRowId,
  title = config.title ?? placeholders.grid.title,
  heading = title,
  initialPageSize = config.pagination?.defaultPageSize ?? gridConfig.pagination.defaultPageSize,
  pageSizeOptions = config.pagination?.pageSizes ?? gridConfig.pagination.pageSizes,
  paginationOptions = config.pagination,
  tableOptions = config.table,
  appearanceOptions = config.appearance,
  onDesignChange,
  locale = config.formatting?.locale ?? gridConfig.formatting.locale,
  timeZone = config.formatting?.timeZone ?? gridConfig.formatting.timeZone,
  features: featureOverrides = config.features,
  filteringOptions = config.filtering,
  onCellSave,
  editingOptions = config.editing,
  selectionOptions = config.selection,
  onBulkEdit,
  onDelete,
  columnSettingsKey,
  stateKey,
  urlPrefix,
  exportFileName = "records.csv",
  addLabel,
  onAdd,
  renderAddForm,
  server,
}) {
  const columns = useMemo(() => createColumns(columnDefinitions, config.formatting), [columnDefinitions, config.formatting]);
  // Prefer the consumer's ID callback over the configured row field.
  const getRowId = useCallback((row) => readRowId ? readRowId(row) : row[config.rowId], [readRowId, config.rowId]);
  if (!readRowId && !config.rowId) throw new Error(placeholders.configuration.rowIdRequired);
  const features = getGridFeatures(featureOverrides);
  const paging = getPaginationOptions(paginationOptions);
  const table = getTableOptions(tableOptions);
  const appearance = resolveGridOptions("appearance", appearanceOptions, gridConfig.appearance);
  const design = useGridDesign(appearance.design, stateKey ?? columnSettingsKey, onDesignChange);
  const selection = resolveGridOptions("selection", selectionOptions, gridConfig.selection);
  const editing = resolveGridOptions("editing", editingOptions, gridConfig.editing);
  const lazy = paging.mode === "lazy";
  const filtering = { ...gridConfig.filtering, ...config.filtering, ...filteringOptions };
  const { placement: filterPlacement, operators, defaultMatch } = filtering;
  const persistence = config.persistence ?? gridConfig.persistence;
  const columnSettings = config.columnSettings ?? gridConfig.columnSettings;
  if (filterPlacement !== "header" && filterPlacement !== "toolbar") {
    throw new Error(placeholders.filtering.invalidPlacement);
  }
  const id = useId();
  const [bulkPending, setBulkPending] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [exportError, setExportError] = useState(null);
  const [loadSource, setLoadSource] = useState({
    mode: paging.mode, url: server?.url, queryRows: server?.queryRows, revision: server?.revision, config: server?.config,
  });
  const scrollRoot = useRef(null);
  const layout = useColumnSettings(columns, columnSettingsKey, columnSettings);
  const columnWidths = layout.preferences.widths;
  const visibleColumns = layout.orderedColumns.filter((column) => !layout.preferences.hidden.includes(column.id));
  const pageSizes = [...new Set([initialPageSize, ...pageSizeOptions])].sort((a, b) => a - b);
  const { state, dispatch, error: stateError, reset: resetState } =
    useGridState(columns, stateKey ?? columnSettingsKey, initialPageSize, pageSizes, {
      persistPage: paging.mode === "pagination", syncUrl: features.syncUrl, urlPrefix,
      shareAdvancedFilters: features.allowAdvancedFilters, persistence, filtering,
    });
  const query = serializeGridPreferences(features.allowAdvancedFilters ? state : { ...state, conditions: [] }, persistence.version);
  const remote = useServerRecords(paging.mode === "none" ? undefined : server, query, lazy);
  const serverSide = Boolean(server);
  const exportEnabled = features.allowExport && (!serverSide || Boolean(server.url));
  const rows = serverSide ? remote.rows : initialRows;
  const processedRows = useMemo(
    () => serverSide ? rows : sortRows(filterRows(rows, columns, state.filters, features.allowAdvancedFilters ? state.conditions : [],
      state.match, timeZone, state.search, operators), columns, state.sorting, locale),
    [serverSide, rows, columns, state.search, state.filters, state.conditions, state.match, state.sorting, locale, timeZone, operators, features.allowAdvancedFilters],
  );
  const result = serverSide
    ? { ...(remote.pagination ?? { page: state.page, pageCount: state.page, total: 0, start: 0, end: 0 }), rows }
    : getClientPage(processedRows, state.page, state.pageSize, paging.mode);
  const selectable = features.allowSelection;
  const selectionWidth = selectable ? 44 : 0;
  const columnsWidth = visibleColumns.reduce((total, column) => total + columnWidths[column.id], 0);
  const availableIds = new Set(rows.map(getRowId));
  const selectedIds = selectable ? state.selectedIds.filter((rowId) => serverSide || availableIds.has(rowId)) : [];
  const selected = new Set(selectedIds);
  const pageIds = result.rows.map(getRowId);
  const allPageSelected = pageIds.length > 0 && pageIds.every((rowId) => selected.has(rowId));
  const somePageSelected = pageIds.some((rowId) => selected.has(rowId));
  const hasFilters = Boolean(state.search || Object.values(state.filters).some(Boolean) ||
    (features.allowAdvancedFilters && (state.conditions.length || state.match !== defaultMatch)));
  const toolsError = design.error ?? (exportEnabled ? exportError : null) ?? layout.error;
  const loading = serverSide && remote.status === "loading";
  const pageUnavailable = serverSide && remote.status !== "success";
  const restartLoading = loadSource.mode !== paging.mode || (lazy &&
    (loadSource.url !== server?.url || loadSource.queryRows !== server?.queryRows ||
      loadSource.revision !== server?.revision || loadSource.config !== server?.config));
  // In lazy mode, advancing the page adds a batch instead of replacing visible rows.
  const loadMore = useCallback(() => dispatch({ type: "page", value: state.page + 1 }), [dispatch, state.page]);

  if (selectedIds.length !== state.selectedIds.length) {
    dispatch({ type: "setSelection", ids: selectedIds });
  }

  if (restartLoading) {
    setLoadSource({ mode: paging.mode, url: server?.url, queryRows: server?.queryRows, revision: server?.revision, config: server?.config });
    if (state.page !== 1) dispatch({ type: "page", value: 1 });
  } else if ((!serverSide || remote.status === "success") && result.page !== state.page) {
    // Persist a clamped page so it cannot reappear when the dataset grows again.
    dispatch({ type: "page", value: result.page });
  }

  // Export filtered or selected rows across all pages, using the API in server mode.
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

  // Save one column's width without changing the others or their order.
  function resizeColumn(column, width) {
    layout.update({
      ...layout.preferences,
      widths: { ...columnWidths, [column.id]: width },
    });
  }

  // Remove IDs from the selection only after deletion succeeds.
  async function deleteSelectedRows(ids) {
    await onDelete(ids);
    const deleted = new Set(ids);
    dispatch({ type: "setSelection", ids: state.selectedIds.filter((id) => !deleted.has(id)) });
  }

  if (serverSide && paging.mode === "none") {
    return (
      <section className={`${designStyles.design} ${styles.modeMessage}`} data-design={design.design} aria-label={title}>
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
    <GridDesignContext.Provider value={design.design}>
    <PushPanelProvider variant="grid">
    <div className={`${designStyles.design} ${styles.gridLayout}`} data-design={design.design}>
    <div className={`${styles.grid}${table.sticky ? ` ${styles.stickyGrid}` : ""}`}
      data-striped={table.striped || undefined} data-bordered={table.bordered || undefined}
      data-compact={table.compact || undefined} data-hover={table.hover || undefined}
      data-has-selection={selectedIds.length > 0 || undefined}>
        <header className={styles.topActions}>
          <h2 className={styles.title}>{heading}</h2>
          <div className={styles.actionButtons}>
            {appearance.showDesignSwitcher && (
              <label className={styles.designSelect}>
                {placeholders.designs.label}
                <select value={design.design} onChange={(event) => design.change(event.target.value)}>
                  {gridDesigns.map((name) => <option key={name} value={name}>{placeholders.designs.names[name]}</option>)}
                </select>
              </label>
            )}
            {columnSettingsKey && (
              <>
                {exportEnabled && <ExportMenu disabled={bulkPending} selectedCount={selectedIds.length} onExport={exportRows} />}
                <button type="button" className={`${styles.button} ${styles.iconButton}`} onClick={() => setSettingsOpen(true)}>
                  <ColumnsIcon />
                  {placeholders.tools.columns}
                </button>
              </>
            )}
            {features.allowAddRow && (renderAddForm || onAdd) && (
              <button type="button" className={`${styles.button} ${styles.iconButton} ${styles.primaryButton}`}
                disabled={bulkPending} onClick={() => renderAddForm ? setAdding(true) : onAdd()}>
                <AddIcon />
                {addLabel}
              </button>
            )}
          </div>
        </header>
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
      {features.allowAddRow && adding && renderAddForm?.({ onClose: () => setAdding(false) })}
      <div className={styles.filters}>
        <div className={styles.globalSearchField}>
          <SearchIcon />
          <input type="search" className={styles.globalSearch} aria-label={placeholders.grid.searchAll}
            placeholder={placeholders.grid.search} value={state.search}
            onChange={(event) => dispatch({ type: "search", value: event.target.value })} />
        </div>
        {features.allowAdvancedFilters && (
          <AdvancedFilters columns={columns} rows={rows} conditions={state.conditions} match={state.match}
            dispatch={dispatch} operators={operators} />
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
          onBulkEdit={!features.allowEditing || !selection.bulkEdit ? undefined : onBulkEdit}
          onDelete={!selection.delete || !onDelete ? undefined : deleteSelectedRows}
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
                        limits={columnSettings}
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
                  const rendered = value == null ? placeholders.grid.notProvided
                    : column.render ? column.render(value, row) : value;
                  const content = column.tag && value != null
                    ? <CellTag value={value} options={column.tag}>{rendered}</CellTag>
                    : rendered;
                  return (
                    <td key={column.id} className={features.allowEditing && column.editor && onCellSave ? styles.editableCell : undefined}>
                      {features.allowEditing && column.editor && onCellSave ? (
                        <EditableCell
                          value={value}
                          column={column}
                          onSave={(nextValue) => onCellSave(row, column, nextValue)}
                          options={editing}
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
              <div className={styles.pageSizeControl}>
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
              </div>
              <nav className={styles.pageNumbers} aria-label={placeholders.grid.paginationLabel}
                style={{ "--page-slot-width": `${Math.max(36, String(result.pageCount).length * 9 + 20)}px` }}>
              {paging.showNavigationIcons && (
              <button
                type="button"
                className={`${styles.button} ${styles.iconButton} ${styles.pageNumber}`}
                aria-label={placeholders.grid.previousPage}
                disabled={bulkPending || pageUnavailable || result.page === 1}
                onClick={() => dispatch({ type: "page", value: result.page - 1 })}
              >
                <ChevronLeftIcon />
              </button>
              )}
              {getPageItems(result.page, result.pageCount).map((page) => typeof page === "number" ? (
                <button key={page} type="button" className={`${styles.button} ${styles.pageNumber}`}
                  aria-label={placeholders.grid.goToNumber(page)}
                  aria-current={page === result.page ? "page" : undefined}
                  disabled={bulkPending || pageUnavailable}
                  onClick={() => dispatch({ type: "page", value: page })}>
                  {page}
                </button>
              ) : <span key={page} className={styles.pageGap} aria-hidden="true">...</span>)}
              {paging.showNavigationIcons && (
              <button
                type="button"
                className={`${styles.button} ${styles.iconButton} ${styles.pageNumber}`}
                aria-label={placeholders.grid.nextPage}
                disabled={bulkPending || pageUnavailable || result.page === result.pageCount}
                onClick={() => dispatch({ type: "page", value: result.page + 1 })}
              >
                <ChevronRightIcon />
              </button>
              )}
              </nav>
              <GoToPage key={`${result.page}:${result.pageCount}`} page={result.page} pageCount={result.pageCount}
                disabled={bulkPending || pageUnavailable}
                onGo={(value) => dispatch({ type: "page", value })} />
              <span className={styles.pageSpinner} aria-hidden="true">
                {loading && <SpinnerIcon className={styles.pageSpinnerIcon} />}
              </span>
              <span className={styles.visuallyHidden} aria-live="polite">
                {placeholders.grid.page(result.page, result.pageCount)}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
    <PushPanelOutlet className={styles.gridPanelSlot} />
    </div>
    </PushPanelProvider>
    </GridDesignContext.Provider>
  );
}
