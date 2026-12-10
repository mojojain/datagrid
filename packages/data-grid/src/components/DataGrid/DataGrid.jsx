"use client";

import { Fragment, lazy, Suspense, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { filterRows, sortRows } from "../../data/grid-model.js";
import { getClientPage, getPaginationOptions } from "../../data/pagination.js";
import { useGridState } from "../../hooks/use-grid-state.js";
import { useLocalRecords } from "../../hooks/use-local-records.js";
import { useActionHistory } from "../../hooks/use-action-history.js";
import { createGridState, gridReducer } from "../../state/grid-state.js";
import AddRecordDrawer from "@datagrid/dynamic-form/drawer";
import { getGridFeatures } from "../../schema/grid-features.js";
import gridConfig, { savedGridWarnings } from "../../schema/grid.js";
import defaultColumns, { savedColumnWarnings } from "../../schema/default-columns.js";
import { recoverGridColumns, recoverGridSettings, resolveGridOptions } from "../../data/grid-config.js";
import { GridDesignContext, GridDirectionContext } from "@datagrid/ui/theme";
import designStyles from "@datagrid/ui/styles/design.css";
import { LocaleProvider, useLocale } from "@datagrid/core/i18n";
import { getOptionLabel, isDetailColumn } from "@datagrid/core/column-options";
import { useMessages } from "../../locales/use-messages.js";
import styles from "@datagrid/ui/styles/grid.css";
import scrollbarStyles from "@datagrid/ui/styles/scrollbar.css";
import { observeScrollActivity } from "@datagrid/ui/scroll-activity";
import ScrollArea from "@datagrid/ui/scroll-area";
import EditableCell from "../EditableCell/EditableCell.jsx";
import SelectionToolbar from "../SelectionToolbar/SelectionToolbar.jsx";
import ColumnSettingsDrawer from "../ColumnSettingsDrawer/ColumnSettingsDrawer.jsx";
import ColumnResizeHandle from "../ColumnResizeHandle/ColumnResizeHandle.jsx";
import ColumnFilter from "../ColumnFilter/ColumnFilter.jsx";
import AdvancedFilters from "../AdvancedFilters/AdvancedFilters.jsx";
import RowGrouping from "../RowGrouping/RowGrouping.jsx";
import ToolbarBadge from "../ToolbarBadge/ToolbarBadge.jsx";
import FilterTags from "../FilterTags/FilterTags.jsx";
import ExportMenu from "../ExportMenu/ExportMenu.jsx";
import { useColumnSettings } from "../../hooks/use-column-settings.js";
import { downloadBlob, downloadCsv } from "../../exports/csv-export.js";
import { recordPageUrl } from "../../adapters/records-api.js";
import { useServerRecords } from "../../hooks/use-server-records.js";
import { serializeGridPreferences } from "../../state/grid-preferences.js";
import GridCellValue from "./GridCellValue.jsx";
import ColumnVisibilityStrip from "./ColumnVisibilityStrip.jsx";
import AggregateSummary from "./AggregateSummary.jsx";
import { createColumns, inferColumns } from "../../data/grid-columns.js";
import { applyColumnAggregations, calculateColumnAggregates } from "../../data/column-aggregations.js";
import PageSelector from "../GoToPage/PageSelector.jsx";
import { PushPanelOutlet, PushPanelProvider } from "@datagrid/ui/push-panel";
import Select from "@datagrid/ui/select";
import LazyLoadControl from "../LazyLoadControl/LazyLoadControl.jsx";
import { AddIcon, ClearAllIcon, ChevronLeftIcon, ChevronRightIcon, CloseIcon, ColumnsIcon, RedoIcon, SearchIcon, SortIcon, SpinnerIcon, UndoIcon } from "@datagrid/ui/icons";
import { getTableOptions } from "../../data/table-options.js";
import GridConfigNotice from "./GridConfigNotice.jsx";
import { getColumnGroups, getPinnedStyles, groupPathKey, groupRowTree } from "../../data/grid-layout.js";
import RowDetails from "./RowDetails.jsx";
import AggregateRow from "./AggregateRow.jsx";
import { previewColumns, previewConfig, previewRows } from "../../data/grid-preview.js";

const SchemaFormDrawer = lazy(() => import("@datagrid/dynamic-form/schema-drawer"));

/**
 * Filters, sorts, and paginates rows locally or requests the results from a server.
 * Column and row IDs must be stable.
 * @param {object} props
 * @param {object[]} [props.rows] Records to display. Omit rows, columns and config for a built-in sample preview.
 * @param {object} [props.config] Partial grid settings; omitted values inherit the shared defaults.
 * @param {import("../../data/grid-model.js").GridColumn[]} [props.columns] Column model, separate from config. When omitted, infer from nonempty rows.
 * @param {(row: object) => string | number} [props.getRowId] Optional alternative to config.rowId.
 * @param {string} [props.title]
 * @param {string} [props.heading]
 * @param {string | string[]} [props.groupBy] An ordered hierarchy of grouping column IDs by default; pass a string for single-field grouping.
 * @param {(columnId: string | string[]) => void} [props.onGroupByChange]
 * @param {(group: object) => import("react").ReactNode} [props.renderGroupSummary] Optional full-group summary content.
 * @param {(summary: object) => import("react").ReactNode} [props.renderSummary] Optional filtered-dataset summary replacement when toolbar.showAggregateSummary is enabled.
 * @param {(row: object) => import("react").ReactNode} [props.renderRowDetails] Optional API-backed or custom detail content.
 * @param {import("react").ReactNode} [props.toolbarActions] Additional actions in the grid header.
 * @param {import("react").ReactNode} [props.toolbarContent] Additional controls above the filter toolbar.
 * @param {number} [props.initialPageSize]
 * @param {number[]} [props.pageSizeOptions]
 * @param {object} [props.tableOptions] Global table appearance and sticky-layout overrides.
 * @param {{design?: "inherit" | "graphite" | "contrast" | "light" | "dark" | "minimalist", direction?: "ltr" | "rtl"}} [props.appearanceOptions]
 * @param {{mode?: "pagination" | "none" | "lazy", lazyLoadTrigger?: "scroll" | "button", showNavigationIcons?: boolean}} [props.paginationOptions]
 * @param {string} [props.locale] Overrides config.formatting.locale for Intl formatting and built-in English, Arabic or German messages.
 * @param {string} [props.timeZone]
 * @param {Partial<import("../../schema/grid-features.js").GridFeatures>} [props.features]
 * @param {Partial<typeof gridConfig.filtering>} [props.filteringOptions]
 * @param {((row: object, column: object, value: string | number | null) => Promise<void> | void) | null} [props.onCellSave] Override local saves; null disables editing.
 * @param {((values: object) => Promise<void> | void) | null} [props.onCreate] Override local creation; null disables the built-in Add Row form.
 * @param {{actionDisplay?: "icons" | "text", actionPosition?: "left" | "right"}} [props.editingOptions]
 * @param {{bulkEdit?: boolean, bulkEditAllFields?: boolean, delete?: boolean}} [props.selectionOptions]
 * @param {(ids: (string | number)[], column: object, value: string | number | null, retry?: object) => Promise<void | import("../../adapters/records-api.js").BulkUpdateResult>} [props.onBulkEdit]
 * @param {(ids: (string | number)[]) => Promise<void>} [props.onDelete]
 * @param {string} [props.columnSettingsKey]
 * @param {string} [props.stateKey] Optional query-state key separate from column preferences.
 * @param {string} [props.urlPrefix] Prefix shared URL parameters; pass an empty string for a single grid on the page.
 * @param {string} [props.exportFileName]
 * @param {string} [props.addLabel]
 * @param {() => void} [props.onAdd]
 * @param {(controls: object) => import("react").ReactNode} [props.renderAddForm] Custom form controls include onClose, onCreate, columns, config and locale.
 * @param {object} [props.addFormConfig] Optional standalone schema-form configuration for Add Row.
 * @param {object} [props.addFormProps] Schema-form extensions, providers and optional mapValues. Creation remains owned by the grid.
 * @param {(controls: object) => import("react").ReactNode} [props.renderCharts] Optional chart integration. The charts entry point supplies this slot.
 * @param {{url?: string, queryRows?: Function, chartData?: Function, grouping?: boolean, config: object, revision?: number}} [props.server] Omit for client-side processing.
 */
export default function DataGrid(props) {
  const inherited = useLocale();
  const locale = props.locale ?? props.config?.formatting?.locale ?? inherited.locale;
  const direction = props.appearanceOptions?.direction ?? props.config?.appearance?.direction;
  const formatting = props.config?.formatting;
  const inheritLocale = formatting === undefined || formatting && typeof formatting === "object" && !Array.isArray(formatting);
  return (
    <LocaleProvider locale={locale} direction={direction}>
      <GridInput {...props} locale={props.locale ?? (inheritLocale ? locale : undefined)} />
    </LocaleProvider>
  );
}

function GridInput({
  config, rows, columns, getRowId, features, appearanceOptions, tableOptions,
  paginationOptions, editingOptions, selectionOptions, filteringOptions, initialPageSize, pageSizeOptions,
  locale, timeZone, configurationWarnings = [], ...props
}) {
  const placeholders = useMessages();
  if (Object.hasOwn(props, "rowData")) {
    return <GridConfigNotice error={placeholders.configuration.unsupportedRowData} />;
  }
  if (config !== undefined && (!config || typeof config !== "object" || Array.isArray(config))) {
    return <GridConfigNotice error={placeholders.configuration.configObject} />;
  }
  if (config && Object.hasOwn(config, "columns")) {
    return <GridConfigNotice error={placeholders.configuration.columnsInConfig} />;
  }
  const missingRows = rows === undefined && !props.server;
  if (missingRows && columns === undefined && config === undefined) {
    // Isolate sample state and prevent consumer mutation callbacks from receiving dummy records.
    return (
      <>
        <GridConfigNotice warning={placeholders.configuration.missingRows} />
        <DataGrid rows={previewRows} columns={previewColumns}
          config={{ ...previewConfig, formatting: { ...previewConfig.formatting, locale } }}
          title={placeholders.configuration.previewTitle} />
      </>
    );
  }
  if (!Array.isArray(rows) && !missingRows && !(props.server && rows === undefined)) {
    return <GridConfigNotice error={placeholders.configuration.rowsRequired} />;
  }
  const inferFromRows = columns === undefined && Array.isArray(rows) && rows.length > 0;
  if (inferFromRows && rows.some((row) => row === null || typeof row !== "object" || Array.isArray(row))) {
    return <GridConfigNotice error={placeholders.configuration.rowsObjects} />;
  }
  const useDefaultColumns = columns === undefined && !inferFromRows;
  const columnDefinitions = columns === undefined
    ? inferFromRows ? inferColumns(rows) : defaultColumns
    : columns;
  const sourceConfig = config ?? gridConfig;
  const { settings, warnings } = recoverGridSettings({
    ...sourceConfig,
    features: features === undefined ? sourceConfig.features : features,
    appearance: appearanceOptions === undefined ? sourceConfig.appearance : appearanceOptions,
    table: tableOptions === undefined ? sourceConfig.table : tableOptions,
    pagination: paginationOptions === undefined ? sourceConfig.pagination
      : paginationOptions && !Array.isArray(paginationOptions) && typeof paginationOptions === "object"
        ? { ...sourceConfig.pagination, ...paginationOptions } : paginationOptions,
    editing: editingOptions === undefined ? sourceConfig.editing : editingOptions,
    selection: selectionOptions === undefined ? sourceConfig.selection : selectionOptions,
    filtering: filteringOptions === undefined ? sourceConfig.filtering
      : filteringOptions && !Array.isArray(filteringOptions) && typeof filteringOptions === "object"
        ? { ...sourceConfig.filtering, ...filteringOptions } : filteringOptions,
    formatting: locale === undefined && timeZone === undefined ? sourceConfig.formatting
      : { ...sourceConfig.formatting, ...(locale === undefined ? {} : { locale }), ...(timeZone === undefined ? {} : { timeZone }) },
  }, gridConfig);
  const readId = typeof getRowId === "function" ? getRowId : undefined;
  const recovered = recoverGridColumns(columnDefinitions,
    settings.columnSettings, readId, settings.rowId, { locale: settings.formatting.locale });
  if (recovered.error) return <GridConfigNotice error={recovered.error} />;
  if (props.server && recovered.columns.some((column) => typeof column.comparator === "function" || typeof column.aggregate === "function")) {
    return <GridConfigNotice error={placeholders.configuration.serverFunctions} />;
  }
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
      <GridConfigNotice warnings={[...savedGridWarnings, ...(useDefaultColumns ? savedColumnWarnings : []),
        ...configurationWarnings, ...warnings, ...recovered.warnings, ...extraWarnings]} />
      <GridView {...props} rows={missingRows ? [] : rows} config={settings} columns={recovered.columns} getRowId={readId}
        missingDataMessage={missingRows ? placeholders.configuration.missingRows : undefined}
        initialPageSize={validInitialSize ? initialPageSize : undefined}
        pageSizeOptions={validPageSizes ? pageSizeOptions : undefined} />
    </>
  );
}

// Render using the validated and repaired configuration.
function GridView({
  config = gridConfig,
  rows: initialRows,
  missingDataMessage,
  columns: columnDefinitions,
  getRowId: readRowId,
  title: suppliedTitle,
  heading: suppliedHeading,
  initialPageSize = config.pagination?.defaultPageSize ?? gridConfig.pagination.defaultPageSize,
  pageSizeOptions = config.pagination?.pageSizes ?? gridConfig.pagination.pageSizes,
  paginationOptions = config.pagination,
  tableOptions = config.table,
  appearanceOptions = config.appearance,
  groupBy: controlledGroupBy,
  onGroupByChange,
  renderGroupSummary,
  renderSummary,
  renderRowDetails,
  toolbarActions,
  toolbarContent,
  locale = config.formatting?.locale ?? gridConfig.formatting.locale,
  timeZone = config.formatting?.timeZone ?? gridConfig.formatting.timeZone,
  features: featureOverrides = config.features,
  filteringOptions = config.filtering,
  onCellSave,
  editingOptions = config.editing,
  selectionOptions = config.selection,
  onBulkEdit,
  onDelete,
  history: dataHistory,
  columnSettingsKey,
  stateKey,
  urlPrefix,
  exportFileName = "records.csv",
  addLabel,
  onAdd,
  onCreate,
  renderAddForm,
  addFormConfig,
  addFormProps,
  renderCharts,
  server,
}) {
  const placeholders = useMessages();
  const language = useLocale();
  const title = suppliedTitle ?? config.title ?? placeholders.grid.title;
  const heading = suppliedHeading ?? title;
  const configuredColumns = useMemo(() => createColumns(columnDefinitions, config.formatting), [columnDefinitions, config.formatting]);
  const detailColumns = useMemo(() => columnDefinitions.filter(isDetailColumn), [columnDefinitions]);
  // Prefer the consumer's ID callback over the configured row field.
  const getRowId = useCallback((row) => readRowId ? readRowId(row) : row[config.rowId], [readRowId, config.rowId]);
  if (!readRowId && !config.rowId) throw new Error(placeholders.configuration.rowIdRequired);
  const localRecords = useLocalRecords(initialRows, config, configuredColumns, getRowId);
  const rowAddLabel = addLabel ?? placeholders.create.addRow;
  const features = getGridFeatures(featureOverrides);
  const paging = getPaginationOptions(paginationOptions);
  const table = getTableOptions(tableOptions);
  const appearance = resolveGridOptions("appearance", appearanceOptions, gridConfig.appearance);
  const design = appearance.design;
  const selection = resolveGridOptions("selection", selectionOptions, gridConfig.selection);
  const editing = resolveGridOptions("editing", editingOptions, gridConfig.editing);
  const lazy = paging.mode === "lazy";
  const filtering = { ...gridConfig.filtering, ...config.filtering, ...filteringOptions };
  const { placement: filterPlacement, operators, defaultMatch } = filtering;
  const direction = appearance.direction ?? language.direction;
  const rtl = direction === "rtl";
  const persistence = config.persistence ?? gridConfig.persistence;
  const columnSettings = config.columnSettings ?? gridConfig.columnSettings;
  if (filterPlacement !== "header" && filterPlacement !== "toolbar") {
    throw new Error(placeholders.filtering.invalidPlacement);
  }
  const id = useId();
  const [bulkPending, setBulkPending] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [exportError, setExportError] = useState(null);
  const [exportPending, setExportPending] = useState(false);
  const [internalGroupBy, setGroupBy] = useState([]);
  const groupBy = controlledGroupBy ?? internalGroupBy;
  const groupIds = Array.isArray(groupBy) ? groupBy : groupBy ? [groupBy] : [];
  const [collapsedGroups, setCollapsedGroups] = useState(new Set());
  const [expandedRows, setExpandedRows] = useState(new Set());
  const [contentHost, setContentHost] = useState(null);
  const [loadSource, setLoadSource] = useState({
    mode: paging.mode, url: server?.url, queryRows: server?.queryRows, revision: server?.revision, config: server?.config,
  });
  const scrollRoot = useRef(null);
  const setScrollRoot = useCallback((element) => {
    scrollRoot.current = element;
    return () => {
      if (scrollRoot.current === element) scrollRoot.current = null;
    };
  }, []);
  const searchInput = useRef(null);
  const searchToggle = useRef(null);
  const searchContainer = useRef(null);
  useEffect(() => {
    if (searchOpen) searchInput.current.focus();
  }, [searchOpen]);
  const layout = useColumnSettings(configuredColumns, columnSettingsKey, columnSettings);
  const aggregationSelection = JSON.stringify(layout.preferences.aggregations);
  const columns = useMemo(() => applyColumnAggregations(configuredColumns, JSON.parse(aggregationSelection)),
    [configuredColumns, aggregationSelection]);
  const groupingColumns = features.allowGrouping
    ? groupIds.map((columnId) => columns.find((column) => column.id === columnId && column.groupable !== false)).filter(Boolean) : [];
  const orderedColumns = layout.preferences.order.map((id) => columns.find((column) => column.id === id));
  const columnWidths = layout.preferences.widths;
  const pinned = layout.preferences.pinned;
  const visibleColumns = (rtl ? ["right", "", "left"] : ["left", "", "right"]).flatMap((side) => orderedColumns
    .filter((column) => !layout.preferences.hidden.includes(column.id) && pinned[column.id] === side));
  const pageSizes = [...new Set([initialPageSize, ...pageSizeOptions])].sort((a, b) => a - b);
  const { state, dispatch: dispatchState, error: stateError, reset: resetPreferences } =
    useGridState(columns, stateKey ?? columnSettingsKey, initialPageSize, pageSizes, {
      persistPage: paging.mode === "pagination", syncUrl: features.syncUrl, urlPrefix,
      shareAdvancedFilters: features.allowAdvancedFilters, persistence, filtering,
    });
  const historyScope = JSON.stringify({
    columns: configuredColumns.map(({ id, field, type, editor, required, nullable, pattern }) =>
      ({ id, field, type, editor, required, nullable, pattern })),
    rowId: config.rowId, features, paging: paging.mode, pageSizes, initialPageSize, defaultMatch,
    operators, columnSettings, groupingReadOnly: controlledGroupBy !== undefined && !onGroupByChange,
    details: detailColumns, detailsEnabled: config.rowDetails?.enabled !== false,
  });
  const localHistorySource = server || dataHistory ? null : initialRows;
  const hasDataHistory = Boolean(dataHistory);
  const historySubscription = dataHistory?.subscribe;
  const historySource = useMemo(() => ({
    scope: historyScope, rows: localHistorySource, columnSettingsKey, stateKey,
    url: server?.url, queryRows: server?.queryRows, adapter: dataHistory?.source, getRowId: readRowId,
    external: hasDataHistory, subscribe: historySubscription,
  }), [
    historyScope, localHistorySource, columnSettingsKey, stateKey, server?.url, server?.queryRows,
    dataHistory?.source, readRowId, hasDataHistory, historySubscription,
  ]);
  const history = useActionHistory(historySource, dataHistory);
  const restoreLocalRows = localRecords.restore;
  const saveCell = onCellSave === undefined && !server && !missingDataMessage ? saveLocalCell : onCellSave;
  const createRow = onCreate === undefined && !server && !missingDataMessage ? createLocalRow : onCreate;

  async function addValues(values) {
    await createRow(values);
    if (!serverSide) dispatchState({ type: "page", value: 1 });
  }

  function applyQuery(next) {
    dispatchState({ type: "replace", state: next });
    if (next.search.trim()) setSearchOpen(true);
  }

  function dispatch(action) {
    const next = gridReducer(state, action, defaultMatch);
    if (JSON.stringify(next) === JSON.stringify(state)) return;
    dispatchState(action);
    const mergeKey = action.type === "search" ? "search"
      : action.type === "filter" && columns.find((column) => column.id === action.columnId)?.filter !== "select"
        ? `filter:${action.columnId}`
        : action.type === "updateCondition" && Object.keys(action.changes).length === 1 &&
          Object.hasOwn(action.changes, "value") ? `condition:${action.id}` : undefined;
    history.record({ undo: () => applyQuery(state), redo: () => applyQuery(next) }, { mergeKey });
  }

  function resetState() {
    const next = createGridState(initialPageSize, defaultMatch);
    resetPreferences();
    if (JSON.stringify(next) !== JSON.stringify(state)) {
      history.record({ undo: () => applyQuery(state), redo: () => applyQuery(next) });
    }
  }

  function changeColumns(next, options) {
    if (JSON.stringify(next) === JSON.stringify(layout.preferences)) return;
    if (!layout.update(next)) return;
    const previous = layout.preferences;
    history.record({ undo: () => layout.update(previous), redo: () => layout.update(next) }, options);
  }

  function resetColumns() {
    if (!layout.reset() || !layout.changedCount) return;
    const previous = layout.preferences;
    history.record({ undo: () => layout.update(previous), redo: () => layout.reset() });
  }

  function changeGrouping(value) {
    function apply(next, collapsed, page) {
      setGroupBy(next);
      onGroupByChange?.(next);
      setCollapsedGroups(collapsed);
      dispatchState({ type: "page", value: page });
    }
    if (JSON.stringify(value) === JSON.stringify(groupBy)) return;
    const expanded = new Set();
    apply(value, expanded, 1);
    history.record({
      undo: () => apply(groupBy, collapsedGroups, state.page),
      redo: () => apply(value, expanded, 1),
    });
  }

  function toggleGroup(key) {
    const next = new Set(collapsedGroups);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setCollapsedGroups(next);
    history.record({ undo: () => setCollapsedGroups(collapsedGroups), redo: () => setCollapsedGroups(next) });
  }

  function toggleDetails(rowId) {
    const next = new Set(expandedRows);
    if (next.has(rowId)) next.delete(rowId);
    else next.add(rowId);
    setExpandedRows(next);
    history.record({ undo: () => setExpandedRows(expandedRows), redo: () => setExpandedRows(next) });
  }

  function saveLocalCell(row, column, value) {
    const rowId = getRowId(row);
    const previous = row[column.field];
    const present = Object.hasOwn(row, column.field);
    localRecords.saveCell(row, column, value);
    function apply(next, exists) {
      restoreLocalRows((rows) => rows.map((record) => {
        if (getRowId(record) !== rowId) return record;
        const updated = { ...record };
        if (exists) updated[column.field] = next;
        else delete updated[column.field];
        return updated;
      }));
    }
    history.record({ undo: () => apply(previous, present), redo: () => apply(value, true) });
  }

  function createLocalRow(values) {
    const row = localRecords.addRow(values);
    const rowId = getRowId(row);
    history.record({
      undo: () => {
        restoreLocalRows((rows) => rows.filter((record) => getRowId(record) !== rowId));
        dispatchState({ type: "page", value: state.page });
      },
      redo: () => {
        restoreLocalRows((rows) => [row, ...rows], true);
        dispatchState({ type: "page", value: 1 });
      },
    });
    return row;
  }
  const searchHasValue = Boolean(state.search.trim());
  const showSearchClear = searchHasValue && !searchFocused;
  useEffect(() => {
    if (!searchOpen) return;
    function outside(event) {
      if (searchContainer.current.contains(event.target)) return;
      setSearchFocused(false);
      if (!searchHasValue) setSearchOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [searchOpen, searchHasValue]);
  const searchMode = filtering.searchMode ?? "substring";
  const serialized = serializeGridPreferences({
    ...state, searchMode: undefined, conditions: features.allowAdvancedFilters ? state.conditions : [],
  }, persistence.version);
  const processing = {
    ...(server?.grouping ? { groupBy: groupingColumns.map((column) => column.id) } : {}),
    ...(searchMode === "fuzzy" ? { searchMode } : {}),
    ...(columns.some((column) => typeof column.aggregate === "string") ? {
      aggregations: Object.fromEntries(columns.filter((column) => typeof column.aggregate === "string").map((column) => [column.id, column.aggregate])),
    } : {}),
    ...(columns.some((column) => typeof column.comparator === "string") ? {
      comparators: Object.fromEntries(columns.filter((column) => typeof column.comparator === "string").map((column) => [
        column.id, { name: column.comparator, ...(column.sortValues ? { sortValues: column.sortValues } : {}) },
      ])),
    } : {}),
  };
  const query = Object.keys(processing).length ? JSON.stringify({ ...JSON.parse(serialized), ...processing }) : serialized;
  const remote = useServerRecords(paging.mode === "none" ? undefined : server, query, lazy);
  const serverSide = Boolean(server);
  const exportEnabled = features.allowExport && (!serverSide || Boolean(server.url || server.exportRows));
  const rows = serverSide ? remote.rows : localRecords.rows;
  const processedRows = useMemo(
    () => serverSide ? rows : sortRows(filterRows(rows, columns, state.filters, features.allowAdvancedFilters ? state.conditions : [],
      state.match, timeZone, state.search, operators, searchMode), columns, state.sorting, locale),
    [serverSide, rows, columns, state.search, state.filters, state.conditions, state.match, state.sorting, locale, timeZone, operators, searchMode, features.allowAdvancedFilters],
  );
  const result = serverSide
    ? { ...(remote.pagination ?? { page: state.page, pageCount: state.page, total: 0, start: 0, end: 0 }), rows }
    : getClientPage(processedRows, state.page, state.pageSize, paging.mode);
  const selectable = features.allowSelection;
  const selectionWidth = selectable ? 44 : 0;
  const hasDetails = config.rowDetails?.enabled !== false && Boolean(detailColumns.length || renderRowDetails);
  const detailsWidth = hasDetails ? 44 : 0;
  const leadingWidth = selectionWidth + detailsWidth;
  const columnCount = visibleColumns.length + (selectable ? 1 : 0) + (hasDetails ? 1 : 0);
  const columnsWidth = visibleColumns.reduce((total, column) => total + columnWidths[column.id], 0);
  const pinnedStyles = getPinnedStyles(visibleColumns, columnWidths, pinned, leadingWidth, direction);
  const selectionStyle = rtl ? { right: detailsWidth } : { left: detailsWidth };
  const hasPinned = visibleColumns.some((column) => pinned[column.id]);
  const flexibleColumn = visibleColumns.findLast((column) => !pinned[column.id]);
  const columnGroups = getColumnGroups(visibleColumns, pinned);
  const hasColumnGroups = visibleColumns.some((column) => column.group);
  const groupingColumn = groupingColumns[0];
  const groupSummaries = new Map((remote.groupAggregates ?? []).map((group) => [groupPathKey(group.path), group]));
  const rowGroups = groupingColumn ? groupRowTree(result.rows, groupingColumns, collapsedGroups, groupSummaries)
    : [{ key: "all", rows: result.rows, leaf: true }];
  const hasAggregates = columns.some((column) => column.aggregate);
  const localAggregates = !serverSide && !missingDataMessage && hasAggregates
    ? calculateColumnAggregates(processedRows, columns) : undefined;
  const totals = missingDataMessage ? undefined : serverSide
    ? remote.status === "success" ? remote.aggregates : undefined
    : localAggregates?.values;
  const availableIds = new Set(rows.map(getRowId));
  const selectedIds = selectable ? state.selectedIds.filter((rowId) => serverSide || availableIds.has(rowId)) : [];
  const selectionKey = JSON.stringify(selectedIds);
  const chartSelection = useMemo(() => JSON.parse(selectionKey), [selectionKey]);
  const selected = new Set(selectedIds);
  const pageIds = result.rows.map(getRowId);
  const allPageSelected = pageIds.length > 0 && pageIds.every((rowId) => selected.has(rowId));
  const somePageSelected = pageIds.some((rowId) => selected.has(rowId));
  const hasFilters = Boolean(state.search || Object.values(state.filters).some(Boolean) ||
    (features.allowAdvancedFilters && (state.conditions.length || state.match !== defaultMatch)));
  const toolsError = dataHistory?.error ?? layout.error ?? history.error ??
    (exportEnabled ? exportError : null) ?? localAggregates?.error;
  const loading = serverSide && remote.status === "loading";
  const pageUnavailable = serverSide && remote.status !== "success";
  const restartLoading = loadSource.mode !== paging.mode || (lazy &&
    (loadSource.url !== server?.url || loadSource.queryRows !== server?.queryRows ||
      loadSource.revision !== server?.revision || loadSource.config !== server?.config));
  // In lazy mode, advancing the page adds a batch instead of replacing visible rows.
  const loadMore = useCallback(() => dispatchState({ type: "page", value: state.page + 1 }), [dispatchState, state.page]);

  if (selectedIds.length !== state.selectedIds.length) {
    dispatchState({ type: "setSelection", ids: selectedIds });
  }

  if (restartLoading) {
    setLoadSource({ mode: paging.mode, url: server?.url, queryRows: server?.queryRows, revision: server?.revision, config: server?.config });
    if (state.page !== 1) dispatchState({ type: "page", value: 1 });
  } else if ((!serverSide || remote.status === "success") && result.page !== state.page) {
    // Persist a clamped page so it cannot reappear when the dataset grows again.
    dispatchState({ type: "page", value: result.page });
  }

  const viewQuery = JSON.stringify({ ...JSON.parse(query), page: 1, pageSize: initialPageSize });
  const clientRows = serverSide ? null : rows;
  const clientFilteredRows = serverSide ? null : processedRows;
  const remoteChartData = server?.chartData;
  const getViewData = useCallback(async (options, scope, signal) => {
    if (!["selected", "filtered"].includes(scope)) throw new RangeError(placeholders.charts.invalidOptions);
    if (scope === "selected" && (!Array.isArray(options.ids) || !options.ids.length)) {
      throw new RangeError(placeholders.charts.invalidSelection);
    }
    if (serverSide) {
      if (typeof remoteChartData !== "function") throw new Error(placeholders.charts.unavailable);
      return { kind: "aggregated", data: await remoteChartData(JSON.parse(viewQuery), options, signal) };
    }
    const ids = new Set(options.ids);
    return { kind: "rows", rows: scope === "selected"
      ? clientRows.filter((row) => ids.has(getRowId(row))) : clientFilteredRows };
  }, [serverSide, remoteChartData, viewQuery, clientRows, clientFilteredRows, getRowId, placeholders.charts]);

  // Export filtered or selected rows across all pages, using the API in server mode.
  async function exportRows(scope, format = "csv") {
    setExportPending(true);
    try {
      if (serverSide) {
        const parameters = { format, columns: JSON.stringify(visibleColumns.map((column) => column.id)), direction };
        if (scope === "selected") parameters.ids = JSON.stringify(selectedIds);
        if (server.exportRows || format !== "csv") {
          let blob;
          if (server.exportRows) blob = await server.exportRows(JSON.parse(query), {
            format, columns: visibleColumns.map((column) => column.id),
            ...(scope === "selected" ? { ids: selectedIds } : {}), direction,
          });
          else {
            const response = await fetch(recordPageUrl(server.url, query, parameters));
            if (!response.ok) throw new Error(`Export failed (HTTP ${response.status}).`);
            blob = await response.blob();
          }
          downloadBlob(blob, exportFileName.replace(/\.[^.]+$/, "") + `.${format}`);
          setExportError(null);
          return;
        }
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
      if (format === "csv") downloadCsv(exported, visibleColumns, exportFileName);
      else {
        const { fileBlob } = await import("../../exports/file-export.js");
        downloadBlob(await fileBlob(exported, visibleColumns, format, { direction, loadFonts: true }),
          exportFileName.replace(/\.[^.]+$/, "") + `.${format}`);
      }
      setExportError(null);
    } catch (error) {
      setExportError(`${placeholders.tools.exportError}${error instanceof Error ? ` ${error.message}` : ""}`);
    } finally { setExportPending(false); }
  }

  // Save one column's width without changing the others or their order.
  function resizeColumn(column, width, gesture) {
    changeColumns({
      ...layout.preferences,
      widths: { ...columnWidths, [column.id]: width },
    }, { mergeKey: gesture ?? `resize:${column.id}`, mergeWindow: gesture ? Infinity : 800 });
  }

  // Remove IDs from the selection only after deletion succeeds.
  async function deleteSelectedRows(ids) {
    await onDelete(ids);
    const deleted = new Set(ids);
    dispatchState({ type: "setSelection", ids: state.selectedIds.filter((id) => !deleted.has(id)) });
  }

  if (serverSide && paging.mode === "none") {
    return (
      <section className={`${designStyles.design} ${styles.modeMessage}`} data-design={design} aria-label={title}>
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
    <GridDesignContext.Provider value={design}>
    <GridDirectionContext.Provider value={direction}>
    <PushPanelProvider variant="grid">
    {features.allowCharts && renderCharts && <div ref={setContentHost}
      className={designStyles.design} data-design={design} dir={direction} lang={locale} />}
    <div className={`${designStyles.design} ${styles.gridLayout}`} data-design={design} dir={direction} lang={locale}
      onKeyDown={(event) => {
        if (event.defaultPrevented || history.busy || bulkPending || !(event.ctrlKey || event.metaKey) ||
            event.target.closest("textarea, select, [contenteditable='true'], [role='listbox'], input:not([type='checkbox']):not([type='radio'])")) return;
        const key = event.key.toLowerCase();
        if (key === "z" && !event.shiftKey && history.canUndo) { event.preventDefault(); history.undo(); }
        else if ((key === "y" || key === "z" && event.shiftKey) && history.canRedo) { event.preventDefault(); history.redo(); }
      }}>
    <div className={`${styles.grid}${table.sticky ? ` ${styles.stickyGrid}` : ""}`}
      data-striped={table.striped || undefined} data-bordered={table.bordered || undefined}
      data-compact={table.compact || undefined} data-hover={table.hover || undefined}
      data-has-selection={selectedIds.length > 0 || undefined}>
        <header className={styles.topActions}>
          <h2 className={styles.title}>{heading}</h2>
          <div className={styles.actionButtons}>
            <div className={styles.mobilePrimaryActions}>
              <div ref={searchContainer} className={styles.searchControl} data-open={searchOpen} role="search"
                aria-label={placeholders.grid.searchTools} onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) {
                    setSearchFocused(false);
                    if (!searchHasValue) setSearchOpen(false);
                  }
                }} onKeyDown={(event) => {
                  if (searchOpen && event.key === "Escape" && !event.defaultPrevented) {
                    event.preventDefault();
                    setSearchOpen(false);
                    setSearchFocused(false);
                    searchToggle.current.focus();
                  }
                }}>
                <input ref={searchInput} id={`${id}-search-input`} type="search" className={styles.searchInput}
                  aria-label={placeholders.grid.searchAll} aria-hidden={!searchOpen} disabled={!searchOpen}
                  placeholder={placeholders.grid.search} value={state.search}
                  onFocus={() => setSearchFocused(true)} onBlur={() => setSearchFocused(false)}
                  onChange={(event) => dispatch({ type: "search", value: event.target.value })} />
                <button ref={searchToggle} type="button"
                  className={`${styles.button} ${styles.iconOnlyButton} ${styles.searchToggle}`}
                  aria-label={showSearchClear ? placeholders.grid.clearSearch : placeholders.grid.searchTools}
                  title={showSearchClear ? placeholders.grid.clearSearch : placeholders.grid.searchTools}
                  aria-expanded={searchOpen} aria-controls={`${id}-search-input`}
                  onClick={() => {
                    if (searchHasValue) {
                      dispatch({ type: "search", value: "" });
                      setSearchOpen(false);
                      setSearchFocused(false);
                    } else setSearchOpen(!searchOpen);
                  }}>
                  {showSearchClear ? <CloseIcon /> : <SearchIcon />}
                </button>
              </div>
              <button type="button" className={`${styles.button} ${styles.iconOnlyButton}`}
                aria-label={placeholders.history.undo} title={placeholders.history.undo}
                disabled={!history.canUndo || history.busy || bulkPending} onClick={history.undo}><UndoIcon /></button>
              <button type="button" className={`${styles.button} ${styles.iconOnlyButton}`}
                aria-label={placeholders.history.redo} title={placeholders.history.redo}
                disabled={!history.canRedo || history.busy || bulkPending} onClick={history.redo}><RedoIcon /></button>
            </div>
            <div className={styles.mobileSecondaryActions}>
              {toolbarActions}
              {columnSettingsKey && (
                <>
                  {exportEnabled && <ExportMenu disabled={bulkPending || exportPending} selectedCount={selectedIds.length} onExport={exportRows} />}
                  <button type="button" className={`${styles.button} ${styles.iconOnlyButton}`}
                    aria-describedby={layout.changedCount ? `${id}-column-count` : undefined}
                    aria-label={placeholders.tools.columns} title={placeholders.tools.columns} onClick={() => setSettingsOpen(true)}>
                    <ColumnsIcon />
                    <ToolbarBadge id={`${id}-column-count`} count={layout.changedCount} />
                  </button>
                </>
              )}
              {features.allowGrouping && (
                <RowGrouping columns={layout.orderedColumns}
                  value={Array.isArray(groupBy) ? groupingColumns.map((column) => column.id) : groupingColumn?.id ?? ""}
                  scope={server?.grouping ? placeholders.grouping.fullScope : placeholders.grouping.scope}
                  disabled={controlledGroupBy !== undefined && !onGroupByChange}
                  onChange={changeGrouping} />
              )}
              {features.allowAdvancedFilters && (
                <AdvancedFilters columns={columns} rows={rows} conditions={state.conditions} match={state.match}
                  dispatch={dispatch} operators={operators} />
              )}
              {features.allowCharts && renderCharts?.({
                columns, selectedCount: selectedIds.length, total: result.total, locale, config: config.charts,
                available: !serverSide || typeof server.chartData === "function", disabled: bulkPending || loading,
                selectedIds: chartSelection, getData: getViewData, contentHost,
                persistenceKey: stateKey || columnSettingsKey, dataVersion: server?.revision ?? 0,
              })}
              <button type="button" className={`${styles.button} ${styles.iconOnlyButton}`}
                aria-label={placeholders.grid.clearAll} title={placeholders.grid.clearAll}
                disabled={!hasFilters && !state.sorting.length}
                onClick={() => {
                  dispatch({ type: "clearAll" });
                  setSearchOpen(false);
                  setSearchFocused(false);
                }}><ClearAllIcon /></button>
              {features.allowAddRow && (renderAddForm || onAdd || createRow) && (
                <button type="button" className={`${styles.button} ${styles.iconButton} ${styles.primaryButton}`}
                  disabled={bulkPending || history.busy}
                  onClick={() => renderAddForm || addFormConfig && createRow || !onAdd ? setAdding(true) : onAdd()}>
                  <AddIcon />
                  {rowAddLabel}
                </button>
              )}
            </div>
          </div>
        </header>
      {localRecords.created && <p role="status" className={styles.mutationNotice}>{placeholders.create.success}</p>}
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
          onChange={changeColumns}
          onReset={resetColumns}
          onClose={() => setSettingsOpen(false)}
          error={layout.error}
        />
      )}
      {features.allowAddRow && adding && (renderAddForm
        ? renderAddForm({ onClose: () => setAdding(false), onCreate: createRow ? addValues : null,
          columns: localRecords.formColumns, config, locale })
        : createRow && addFormConfig ? (
          <Suspense fallback={<p role="status" aria-busy="true">{rowAddLabel}<SpinnerIcon /></p>}>
            <SchemaFormDrawer title={rowAddLabel} formConfig={addFormConfig} formProps={addFormProps}
              recordConfig={config} columns={localRecords.formColumns} locale={locale}
              onClose={() => setAdding(false)} onCreate={addValues} />
          </Suspense>
        ) : createRow && (
          <AddRecordDrawer title={rowAddLabel} config={config} columns={localRecords.formColumns}
            onClose={() => setAdding(false)} onCreate={addValues} />
        ))}
      {toolbarContent}
      {config.toolbar.showColumnVisibility && (
        <ColumnVisibilityStrip columns={orderedColumns} preferences={layout.preferences} onChange={changeColumns} />
      )}
      {config.toolbar.showAggregateSummary && hasAggregates && !missingDataMessage && (
        renderSummary ? renderSummary({ aggregates: totals, total: result.total, loading })
          : <AggregateSummary columns={orderedColumns} values={totals} total={result.total}
            formatting={config.formatting} loading={loading} />
      )}
      {(hasFilters || filterPlacement === "toolbar" && columns.some((column) => column.filter)) && <div className={styles.filters}>
        <FilterTags columns={columns}
          state={features.allowAdvancedFilters ? state : { ...state, conditions: [] }} dispatch={dispatch} />
        {filterPlacement === "toolbar" && columns.filter((column) => column.filter).map((column) => (
          <ColumnFilter key={column.id} column={column} rows={rows} locale={locale} placement="toolbar"
            value={state.filters[column.id] ?? ""}
            onChange={(value) => dispatch({ type: "filter", columnId: column.id, value })} />
        ))}
      </div>}
      {groupingColumn && <p className={styles.groupingNote}>{server?.grouping ? placeholders.grouping.fullScope : placeholders.grouping.scope}</p>}

      {selectedIds.length > 0 && (
        <SelectionToolbar
          ids={selectedIds}
          columns={columns.filter((column) => column.editor && (selection.bulkEditAllFields || column.editor.type === "select"))}
          onBulkEdit={!features.allowEditing || !selection.bulkEdit ? undefined : onBulkEdit}
          onDelete={!selection.delete || !onDelete ? undefined : deleteSelectedRows}
          onClear={() => dispatch({ type: "setSelection", ids: [] })}
          busy={bulkPending || history.busy}
          onBusyChange={setBulkPending}
        />
      )}

      <ScrollArea
        viewportRef={setScrollRoot}
        className={`${styles.tableScroll}${lazy ? ` ${styles.lazyScroll}` : ""}`}
        inert={bulkPending || history?.busy || (lazy ? loading && !rows.length : pageUnavailable) || undefined}
        aria-busy={serverSide ? loading : undefined}
        data-loading={loading && !lazy || undefined}
        tabIndex={0}
        role="region"
        aria-label={placeholders.grid.tableRegion(title)}
      >
        <table
          className={`${styles.table}${hasPinned ? ` ${styles.pinnedTable}` : ""}`}
          style={{
            tableLayout: "fixed",
            width: hasPinned && !flexibleColumn ? columnsWidth + leadingWidth : "100%",
            minWidth: columnsWidth + leadingWidth,
          }}
        >
          <caption className={styles.visuallyHidden}>{title}</caption>
          <colgroup>
            {hasDetails && <col style={{ width: detailsWidth }} />}
            {selectable && <col style={{ width: selectionWidth }} />}
            {visibleColumns.map((column) => (
              <col key={column.id} style={{
                width: column === flexibleColumn ? "auto" : columnWidths[column.id],
              }} />
            ))}
          </colgroup>
          <thead>
            {hasColumnGroups && (
              <tr className={styles.columnGroupRow}>
                {hasDetails && <th aria-hidden="true" className={hasPinned ? styles.pinnedSelection : undefined} />}
                {selectable && <th aria-hidden="true" className={hasPinned ? styles.pinnedSelection : undefined}
                  style={hasPinned ? selectionStyle : undefined} />}
                {columnGroups.map((group) => (
                  <th key={group.id} scope="colgroup" colSpan={group.columns.length}
                    data-pinned={group.side || undefined}
                    style={pinnedStyles.get(((group.side === "right") !== rtl ? group.columns.at(-1) : group.columns[0]).id)}>
                    {group.label}
                  </th>
                ))}
              </tr>
            )}
            <tr>
              {hasDetails && (
                <th scope="col" className={`${styles.expansionCell}${hasPinned ? ` ${styles.pinnedSelection}` : ""}`}>
                  <span className={styles.visuallyHidden}>{placeholders.rowDetails.column}</span>
                </th>
              )}
              {selectable && (
                <th scope="col" className={`${styles.selectionCell}${hasPinned ? ` ${styles.pinnedSelection}` : ""}`}
                  style={hasPinned ? selectionStyle : undefined}>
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
                    data-pinned={pinned[column.id] || undefined}
                    style={pinnedStyles.get(column.id)}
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
                          {sort && <SortIcon className={styles.sortIcon} direction={sort.direction} />}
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
                        direction={direction}
                        onResize={(width, gesture) => resizeColumn(column, width, gesture)}
                      />
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rowGroups.map((group) => (
              <Fragment key={group.key}>
              {groupingColumn && (
                <tr className={styles.rowGroup}>
                  <td colSpan={columnCount}>
                    <div className={styles.groupHeader} style={{ paddingInlineStart: group.depth * 18 }}>
                    <button type="button" className={styles.groupToggle}
                      aria-expanded={!collapsedGroups.has(group.key)}
                      onClick={() => toggleGroup(group.key)}>
                      <span aria-hidden="true">{collapsedGroups.has(group.key) ? "+" : "-"}</span>
                      {placeholders.grouping.group(group.column.header, group.value == null ? placeholders.grid.notProvided : getOptionLabel(group.column, group.value), group.count)}
                    </button>
                    {renderGroupSummary?.(group)}
                    </div>
                  </td>
                </tr>
              )}
            {group.leaf && (!groupingColumn || !collapsedGroups.has(group.key)) && group.rows.map((row) => {
              const rowId = getRowId(row);
              const expanded = expandedRows.has(rowId);
              const detailId = `${id}-details-${encodeURIComponent(String(rowId))}`;
              return (
              <Fragment key={rowId}>
              <tr aria-selected={selectable ? selected.has(rowId) : undefined}>
                {hasDetails && (
                  <td className={`${styles.expansionCell}${hasPinned ? ` ${styles.pinnedSelection}` : ""}`}>
                    <button type="button" className={styles.expandButton} aria-expanded={expanded}
                      aria-controls={expanded ? detailId : undefined}
                      aria-label={expanded ? placeholders.rowDetails.collapse(rowId) : placeholders.rowDetails.expand(rowId)}
                      onClick={() => toggleDetails(rowId)}>
                      <span className={styles.detailChevron} style={{ transform: `rotate(${expanded ? (rtl ? -90 : 90) : 0}deg)` }}>
                        <ChevronRightIcon />
                      </span>
                    </button>
                  </td>
                )}
                {selectable && (
                  <td className={`${styles.selectionCell}${hasPinned ? ` ${styles.pinnedSelection}` : ""}`}
                    style={hasPinned ? selectionStyle : undefined}>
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
                  const content = <GridCellValue value={value} row={row} column={column} locale={locale} />;
                  const editable = Boolean(features.allowEditing && column.editor && saveCell &&
                    column.field !== config.rowId && (onCellSave || column.field));
                  return (
                    <td key={column.id} data-pinned={pinned[column.id] || undefined}
                      style={pinnedStyles.get(column.id)}
                      className={editable ? styles.editableCell : undefined}>
                      {editable ? (
                        <EditableCell
                          value={value}
                          column={column}
                          onSave={(nextValue) => saveCell(row, column, nextValue)}
                          options={editing}
                        >
                          {content}
                        </EditableCell>
                      ) : <span className={styles.cellValue}>{content}</span>}
                    </td>
                  );
                })}
              </tr>
              {hasDetails && expanded && (
                <tr className={styles.detailRow}>
                  <td colSpan={columnCount}>
                    <div id={detailId}>
                      {renderRowDetails ? renderRowDetails(row) : detailColumns.map((detail) => (
                        <RowDetails key={detail.id} parentId={rowId} rows={row[detail.field]}
                          options={detail} formatting={config.formatting} locale={locale} />
                      ))}
                    </div>
                  </td>
                </tr>
              )}
              </Fragment>
              );
            })}
              {groupingColumn && group.leaf && hasAggregates && !localAggregates?.error && !collapsedGroups.has(group.key) &&
                (!serverSide || remote.status === "success") && (
                <AggregateRow label={(server?.grouping ? placeholders.aggregates.groupFiltered : placeholders.aggregates.group)(`${group.column.header}: ${group.value == null ? placeholders.grid.notProvided : getOptionLabel(group.column, group.value)}`)}
                  columns={visibleColumns} values={group.aggregates}
                  rows={group.aggregates === undefined ? group.rows : undefined} aggregationColumns={columns}
                  leadingCount={(selectable ? 1 : 0) + (hasDetails ? 1 : 0)} pinned={pinned} pinnedStyles={pinnedStyles} formatting={config.formatting} />
              )}
              </Fragment>
            ))}
            {!result.total && (!serverSide || remote.status === "success") && (
              <tr>
                <td colSpan={columnCount} className={styles.empty}>
                  {missingDataMessage ? missingDataMessage
                    : rows.length || (serverSide && hasFilters) ? placeholders.grid.noMatches : placeholders.grid.empty}
                </td>
              </tr>
            )}
          </tbody>
          {hasAggregates && totals && (
            <tfoot>
              <AggregateRow label={placeholders.aggregates.filtered} columns={visibleColumns} values={totals}
                leadingCount={(selectable ? 1 : 0) + (hasDetails ? 1 : 0)} pinned={pinned} pinnedStyles={pinnedStyles} formatting={config.formatting} />
            </tfoot>
          )}
        </table>
        {lazy && (
          <LazyLoadControl trigger={paging.lazyLoadTrigger} scrollRoot={scrollRoot}
            hasMore={result.page < result.pageCount} loading={loading}
            disabled={bulkPending || history.busy || (serverSide && remote.status !== "success")} onLoadMore={loadMore}
            onManualLoadMore={() => dispatch({ type: "page", value: state.page + 1 })} />
        )}
      </ScrollArea>

      {paging.mode !== "none" && (
        <div ref={observeScrollActivity} className={`${styles.pagination} ${scrollbarStyles.scrollArea}`}>
          <p aria-live="polite">{placeholders.grid.range(
            result.start.toLocaleString(locale), result.end.toLocaleString(locale), result.total.toLocaleString(locale),
          )}</p>
          {paging.mode === "pagination" && (
            <div className={styles.pageControls}>
              <div className={styles.pageSizeControl}>
                <label htmlFor={`${id}-page-size`}>{placeholders.grid.rowsPerPage}</label>
                <Select id={`${id}-page-size`} value={state.pageSize} disabled={bulkPending || pageUnavailable}
                  onChange={(event) => dispatch({ type: "pageSize", value: Number(event.target.value) })}>
                  {pageSizes.map((size) => <option key={size} value={size}>{size.toLocaleString(locale)}</option>)}
                </Select>
              </div>
              <nav className={styles.pageNumbers} aria-label={placeholders.grid.paginationLabel}>
              {paging.showNavigationIcons && (
              <button
                type="button"
                className={`${styles.button} ${styles.iconButton} ${styles.pageNumber}`}
                aria-label={placeholders.grid.previousPage}
                disabled={bulkPending || pageUnavailable || result.page === 1}
                onClick={() => dispatch({ type: "page", value: result.page - 1 })}
              >
                {rtl ? <ChevronRightIcon /> : <ChevronLeftIcon />}
              </button>
              )}
              <PageSelector page={result.page} pageCount={result.pageCount}
                disabled={bulkPending || pageUnavailable}
                onGo={(value) => dispatch({ type: "page", value })} />
              {paging.showNavigationIcons && (
              <button
                type="button"
                className={`${styles.button} ${styles.iconButton} ${styles.pageNumber}`}
                aria-label={placeholders.grid.nextPage}
                disabled={bulkPending || pageUnavailable || result.page === result.pageCount}
                onClick={() => dispatch({ type: "page", value: result.page + 1 })}
              >
                {rtl ? <ChevronLeftIcon /> : <ChevronRightIcon />}
              </button>
              )}
              </nav>
              <span className={styles.pageSpinner} aria-hidden="true">
                {loading && <SpinnerIcon className={styles.pageSpinnerIcon} />}
              </span>
              <span className={styles.visuallyHidden} aria-live="polite">
                {placeholders.grid.page(result.page.toLocaleString(locale), result.pageCount.toLocaleString(locale))}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
    <PushPanelOutlet className={styles.gridPanelSlot} />
    </div>
    </PushPanelProvider>
    </GridDirectionContext.Provider>
    </GridDesignContext.Provider>
  );
}
