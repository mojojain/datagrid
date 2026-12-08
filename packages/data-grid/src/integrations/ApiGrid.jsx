"use client";

import { useMemo, useState } from "react";
import DataGrid from "../components/DataGrid/DataGrid.jsx";
import GridConfigNotice from "../components/DataGrid/GridConfigNotice.jsx";
import { useRecords } from "../hooks/use-records.js";
import { createDemoRecordsAdapter, createEndpointAdapter } from "../adapters/records-api.js";
import gridConfig from "../schema/grid.js";
import defaultColumns, { savedColumnWarnings } from "../schema/default-columns.js";
import { LocaleProvider, useLocale } from "@datagrid/core/i18n";
import { useMessages } from "../locales/use-messages.js";
import { getMessages } from "../locales/index.js";
import { recoverGridColumns, recoverGridSettings, splitGridBinding } from "../data/grid-config.js";
import styles from "./ApiGrid.module.css";

// Connect the grid to configured endpoints or a caller-provided API adapter.
export default function ApiGrid(props) {
  const inherited = useLocale();
  const locale = props.gridProps?.locale ?? props.config?.formatting?.locale ?? inherited.locale;
  const direction = props.gridProps?.appearanceOptions?.direction ?? props.config?.appearance?.direction;
  return (
    <LocaleProvider locale={locale} direction={direction}>
      <ApiGridInput {...props} />
    </LocaleProvider>
  );
}

function ApiGridInput({
  config, columns, requestConfig = config, warnings = [], ...props
}) {
  const { locale } = useLocale();
  const view = useMemo(() => prepareConfig(config, columns, locale), [config, columns, locale]);
  const requestColumns = requestConfig?.columns === undefined ? columns : requestConfig.columns;
  const request = useMemo(() => {
    const binding = splitGridBinding(requestConfig);
    return prepareConfig(binding.config, requestColumns);
  }, [requestConfig, requestColumns]);
  if (view.error || request.error) return <GridConfigNotice error={view.error ?? request.error} />;
  return <ApiGridView {...props} config={view.config} requestConfig={request.config}
    warnings={[...warnings, ...view.warnings, ...request.warnings]} />;
}

// Repair presentation options before fetching and require real API row and column fields.
function prepareConfig(config, columns, locale = config?.formatting?.locale) {
  const placeholders = getMessages(locale);
  if (config !== undefined && (!config || typeof config !== "object" || Array.isArray(config))) {
    return { error: placeholders.configuration.configObject };
  }
  if (config && Object.hasOwn(config, "columns")) {
    return { error: placeholders.configuration.columnsInConfig };
  }
  const formatting = config?.formatting;
  const overrideLocale = locale !== undefined &&
    (formatting === undefined || formatting && typeof formatting === "object" && !Array.isArray(formatting));
  const { settings, warnings } = recoverGridSettings(overrideLocale
    ? { ...config, formatting: { ...formatting, locale } } : config ?? {}, gridConfig);
  const result = recoverGridColumns(columns === undefined ? defaultColumns : columns,
    settings.columnSettings, undefined, settings.rowId, { requireFields: true, locale });
  if (result.error) return result;
  return { config: { ...settings, columns: result.columns },
    warnings: [...(columns === undefined ? savedColumnWarnings : []), ...warnings, ...result.warnings] };
}

// Load records and render the grid with the capabilities supplied by its adapter.
function ApiGridView({
  config, adapter, requestConfig = config, labels, onRetry,
  warnings, demoServerSide, gridKey = config.title ?? config.rowId, stateKey = gridKey, urlPrefix = "",
  gridProps = {}, dataGridKey, GridComponent = DataGrid, renderCreateForm,
}) {
  const placeholders = useMessages();
  const { locale } = useLocale();
  const source = useMemo(() => adapter ?? (demoServerSide === undefined
    ? createEndpointAdapter(requestConfig) : createDemoRecordsAdapter(requestConfig, demoServerSide)),
  [adapter, requestConfig, demoServerSide]);
  const serverSide = source.mode === "server";
  if ((!serverSide && (source.mode !== "client" || typeof source.list !== "function")) ||
      (serverSide && typeof source.query !== "function")) {
    throw new Error(placeholders.configuration.invalid("adapter", placeholders.configuration.invalidAdapter));
  }
  const records = useRecords(null, requestConfig, source);
  const gridBinding = useMemo(() => splitGridBinding(config), [config]);
  const [created, setCreated] = useState(false);
  const status = serverSide ? "success" : records.status;
  const retainedGrid = !serverSide && records.cachedRows !== undefined;
  const heading = labels?.pageTitle ?? config.title ?? placeholders.records.title;

  async function createRow(values) {
    await records.addRow(values);
    setCreated(true);
  }

  return (
    <section aria-label={labels?.region ?? heading}>
      {status !== "success" && !retainedGrid && <h2 className={styles.heading}>{heading}</h2>}
      {created && <p role="status">{placeholders.create.success}</p>}
      {status === "loading" && (
        <p className={styles.message} role="status">{labels?.loading ?? placeholders.records.loadingPage}</p>
      )}
      {status === "error" && (
        <div className={`${styles.message} ${styles.error}`} role="alert">
          <p>{records.error}</p>
          <button type="button" onClick={onRetry ?? records.retry}>{placeholders.records.retry}</button>
        </div>
      )}
      {(status === "success" || retainedGrid) && (
        <GridComponent {...gridProps} {...gridBinding} key={dataGridKey}
          rows={status === "success" ? records.rows : records.cachedRows} heading={heading}
          history={records.history ?? {
            source, canUndo: false, canRedo: false, busy: records.busy, error: null,
          }}
          configurationWarnings={warnings}
          server={serverSide ? {
            url: demoServerSide ? requestConfig.api.url : undefined,
            queryRows: source.query, config: requestConfig, revision: records.revision,
            exportRows: source.exportRows,
            chartData: source.chartData,
            grouping: source.supportsGrouping === true,
          } : undefined}
          onCellSave={source.update ? records.saveCell : null}
          onCreate={source.create ? createRow : null}
          onBulkEdit={source.bulkUpdate ? records.bulkEdit : undefined}
          onDelete={source.remove ? records.deleteRows : undefined}
          columnSettingsKey={gridKey} stateKey={stateKey} urlPrefix={urlPrefix}
          exportFileName={config.labelKey ? `${config.labelKey}.csv` : undefined}
          addLabel={labels?.add}
          renderAddForm={source.create && labels?.add && renderCreateForm ? ({ onClose }) => (
            renderCreateForm({ title: labels.add, config, columns: config.columns, locale, onClose,
              onCreate: createRow })
          ) : undefined}
        />
      )}
    </section>
  );
}
