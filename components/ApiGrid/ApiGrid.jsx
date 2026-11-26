"use client";

import { useMemo, useState } from "react";
import DataGrid from "@/components/DataGrid/DataGrid";
import GridConfigNotice from "@/components/DataGrid/GridConfigNotice";
import AddRecordDrawer from "@/components/AddRecordDrawer/AddRecordDrawer";
import { useRecords } from "@/hooks/use-records";
import { createDemoRecordsAdapter, createEndpointAdapter } from "@/services/records-api";
import gridConfig from "@/config/grid";
import placeholders from "@/config/placeholders";
import { recoverGridColumns, recoverGridSettings } from "@/lib/grid-config";
import styles from "./ApiGrid.module.css";

// Connect the grid to configured endpoints or a caller-provided API adapter.
export default function ApiGrid({
  config, requestConfig = config, warnings = [], ...props
}) {
  const view = useMemo(() => prepareConfig(config), [config]);
  const request = useMemo(() => prepareConfig(requestConfig), [requestConfig]);
  if (view.error || request.error) return <GridConfigNotice error={view.error ?? request.error} />;
  return <ApiGridView {...props} config={view.config} requestConfig={request.config}
    warnings={[...warnings, ...view.warnings, ...request.warnings]} />;
}

// Repair presentation options before fetching and require real API row and column fields.
function prepareConfig(config) {
  const { settings, warnings } = recoverGridSettings(config ?? {}, gridConfig);
  const result = recoverGridColumns(config?.columns, settings.columnSettings, undefined, config?.rowId, { requireFields: true });
  if (result.error) return result;
  return { config: { ...settings, columns: result.columns }, warnings: [...warnings, ...result.warnings] };
}

// Load records and render the grid with the capabilities supplied by its adapter.
function ApiGridView({
  config, adapter, requestConfig = config, labels, onDesignChange, onRetry,
  warnings, demoServerSide, gridKey = config.title ?? config.rowId, stateKey = gridKey, urlPrefix = "",
}) {
  const source = useMemo(() => adapter ?? (demoServerSide === undefined
    ? createEndpointAdapter(requestConfig) : createDemoRecordsAdapter(requestConfig, demoServerSide)),
  [adapter, requestConfig, demoServerSide]);
  const serverSide = source.mode === "server";
  if ((!serverSide && (source.mode !== "client" || typeof source.list !== "function")) ||
      (serverSide && typeof source.query !== "function")) {
    throw new Error(placeholders.configuration.invalid("adapter", placeholders.configuration.invalidAdapter));
  }
  const records = useRecords(null, requestConfig, source);
  const [created, setCreated] = useState(false);
  const status = serverSide ? "success" : records.status;
  const heading = labels?.pageTitle ?? config.title ?? placeholders.app.grid;

  return (
    <section aria-label={labels?.region ?? heading}>
      {status !== "success" && <h2 className={styles.heading}>{heading}</h2>}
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
      {status === "success" && (
        <DataGrid rows={records.rows} config={config} heading={heading} onDesignChange={onDesignChange}
          configurationWarnings={warnings}
          server={serverSide ? {
            url: demoServerSide ? requestConfig.api.url : undefined,
            queryRows: source.query, config: requestConfig, revision: records.revision,
          } : undefined}
          onCellSave={source.update ? records.saveCell : undefined}
          onBulkEdit={source.bulkUpdate ? records.bulkEdit : undefined}
          onDelete={source.remove ? records.deleteRows : undefined}
          columnSettingsKey={gridKey} stateKey={stateKey} urlPrefix={urlPrefix}
          exportFileName={config.labelKey ? `${config.labelKey}.csv` : undefined}
          addLabel={labels?.add}
          renderAddForm={source.create && labels?.add ? ({ onClose }) => (
            <AddRecordDrawer config={config} columns={config.columns} onClose={onClose}
              onCreate={async (values) => {
                await records.addRow(values);
                setCreated(true);
              }} />
          ) : undefined}
        />
      )}
    </section>
  );
}
