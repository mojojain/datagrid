"use client";

import { useCallback, useMemo, useState } from "react";
import DataGrid from "@/components/DataGrid/DataGrid";
import { useRecords } from "@/hooks/use-records";
import { activeTemplate } from "@/config/grid";
import { getGridFeatures } from "@/config/grid-features";
import gridConfig from "@/config/grid.json";
import placeholders from "@/config/placeholders";
import styles from "./RecordsGrid.module.css";
import AddRecordDrawer from "@/components/AddRecordDrawer/AddRecordDrawer";
import { getDemoScenario, withDemoScenario } from "@/lib/demo-config";

function createColumns(config) {
  const { locale, currency, maximumFractionDigits, dateStyle, timeZone } = config.formatting;
  const currencyFormatter = new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits,
  });
  const dateFormatter = new Intl.DateTimeFormat(locale, { dateStyle, timeZone });
  const formatters = new Map([
    ["currency", (value) => currencyFormatter.format(value)],
    ["date", (value) => dateFormatter.format(new Date(value))],
  ]);

  return config.columns.map((column) => {
    if (column.format && !formatters.has(column.format)) {
      throw new Error(placeholders.errors.unknownFormat(column.format));
    }
    return {
      ...column,
      header: column.header ?? placeholders.templates[config.labelKey].columns[column.id],
      accessor: (row) => row[column.field],
      render: formatters.get(column.format),
    };
  });
}

export default function RecordsGrid({
  config = activeTemplate,
  scenario = config.api.defaultScenario ?? gridConfig.demoApi.defaultScenario,
}) {
  return <RecordsView key={`${config.labelKey}:${config.api.url}:${scenario}`} config={config} scenario={scenario} />;
}

function RecordsView({ config, scenario }) {
  const features = getGridFeatures(config.features);
  const demo = getDemoScenario(scenario);
  // Presentation changes should not reload records or interrupt live previews.
  const recordSchema = JSON.stringify({
    api: config.api, labelKey: config.labelKey, rowId: config.rowId, rowIdType: config.rowIdType,
    columns: config.columns.map((column) => Object.fromEntries(
      Object.entries(column).filter(([key]) => !["header", "sortable", "width"].includes(key)),
    )),
  });
  const requestConfig = useMemo(() => {
    const schema = JSON.parse(recordSchema);
    return scenario === "success" ? schema : withDemoScenario(schema, scenario);
  }, [recordSchema, scenario]);
  const labels = placeholders.templates[config.labelKey];
  const columns = useMemo(() => createColumns(config), [config]);
  const getRowId = useCallback((row) => row[config.rowId], [config.rowId]);
  const [adding, setAdding] = useState(false);
  const [created, setCreated] = useState(false);
  const url = requestConfig.api.url;
  const records = useRecords(demo.serverSide ? null : url, requestConfig);
  const { rows, error, retry, saveCell, bulkEdit, deleteRows, addRow } = records;
  const status = demo.serverSide ? "success" : records.status;
  const layoutKey = `${config.labelKey}:${config.api.url}`;

  return (
    <section aria-label={labels.region}>
      {status !== "success" && <h2 className={styles.heading}>{labels.pageTitle}</h2>}
      {created && <p role="status">{placeholders.create.success}</p>}
      {status === "loading" && (
        <p className={styles.message} role="status">{labels.loading}</p>
      )}
      {status === "error" && (
        <div className={`${styles.message} ${styles.error}`} role="alert">
          <p>{error}</p>
          <button type="button" onClick={retry}>{placeholders.records.retry}</button>
        </div>
      )}
      {status === "success" && (
        <DataGrid
          rows={rows}
          columns={columns}
          getRowId={getRowId}
          title={config.title ?? labels.title}
          heading={labels.pageTitle}
          initialPageSize={config.pagination.defaultPageSize}
          pageSizeOptions={config.pagination.pageSizes}
          paginationOptions={config.pagination}
          tableOptions={config.table}
          locale={config.formatting.locale}
          timeZone={config.formatting.timeZone}
          features={config.features}
          server={demo.serverSide ? { url, config: requestConfig, revision: records.revision } : undefined}
          filteringOptions={config.filtering}
          onCellSave={saveCell}
          editingOptions={config.editing}
          selectionOptions={{ ...gridConfig.selection, ...config.selection }}
          onBulkEdit={bulkEdit}
          onDelete={deleteRows}
          columnSettingsKey={layoutKey}
          stateKey={demo.recordCount ? `${layoutKey}:${scenario}` : layoutKey}
          exportFileName={`${config.labelKey}.csv`}
          addLabel={labels.add}
          onAdd={() => setAdding(true)}
        />
      )}
      {features.allowAddRow && adding && (
        <AddRecordDrawer
          config={config}
          columns={columns}
          onClose={() => setAdding(false)}
          onCreate={async (values) => {
            await addRow(values);
            setCreated(true);
          }}
        />
      )}
    </section>
  );
}
