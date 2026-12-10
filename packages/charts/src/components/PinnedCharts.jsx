"use client";

import { useEffect, useMemo, useState } from "react";
import { CloseIcon } from "@datagrid/ui/icons";
import Charts from "./Charts.jsx";
import CopyChartSettings from "./CopyChartSettings.jsx";
import { getChartChoices } from "./ChartTypePicker.jsx";
import { loadChartDataset } from "../data/load-chart.js";
import { useMessages } from "../locales/use-messages.js";
import styles from "./GridCharts.module.css";

const noSelection = [];

function PinnedChart({ definition, source, onRemove, onSave }) {
  const labels = useMessages(source.locale).charts;
  const { getData, columns, selectedIds, locale, config, dataVersion } = source;
  const [result, setResult] = useState(null);
  const [actionError, setActionError] = useState(null);
  const key = JSON.stringify({
    mode: definition.mode, category: definition.category, fields: definition.fields, aggregation: definition.aggregation,
  });
  const options = useMemo(() => JSON.parse(key), [key]);
  const selection = definition.scope === "selected" ? selectedIds : noSelection;
  const scope = definition.scope;
  const identity = useMemo(() => ({ getData, columns, selectedIds: selection, locale, config, dataVersion, options, scope }),
    [getData, columns, selection, locale, config, dataVersion, options, scope]);

  useEffect(() => {
    const controller = new AbortController();
    loadChartDataset(identity, identity.options, identity.scope, controller.signal).then(({ data }) => {
      if (!controller.signal.aborted) setResult({ identity, data, error: null });
    }).catch((failure) => {
      if (!controller.signal.aborted) setResult({ identity,
        error: failure instanceof Error && failure.message ? failure.message : labels.error });
    });
    return () => controller.abort();
  }, [identity, labels.error]);

  const loading = result?.identity !== identity;
  let error = loading ? null : result.error;
  if (!loading && !error) {
    const choice = getChartChoices(result.data, columns.find((column) => column.id === result.data.category), locale, config)
      .find((choice) => choice.type === definition.type);
    if (!choice || choice.reason) error = choice?.reason ?? labels.noCompatible;
  }
  function remove() {
    try { onRemove(definition.id); } catch (failure) {
      setActionError(failure instanceof Error ? failure.message : labels.storageError);
    }
  }
  function saveDividers(dividers) {
    onSave({ ...definition, dividers });
    setActionError(null);
  }
  const actions = <div className={styles.pinnedActions}>
    <CopyChartSettings value={definition} />
    <button type="button" className={styles.iconButton} onClick={remove}
      aria-label={labels.removeChart} title={labels.removeChart}><CloseIcon /></button>
  </div>;
  const showTitle = definition.showTitle ?? config.showTitle;
  const showFrame = definition.showFrame ?? config.showFrame;

  return <article className={styles.pinnedCard} data-framed={showFrame}
    aria-label={definition.title ?? labels.types[definition.type]}>
    {(loading || error) && <header className={styles.figureHeading}>
      {showTitle && <strong>{definition.title ?? labels.types[definition.type]}</strong>}
      {actions}
    </header>}
    {actionError && <p role="alert" className={styles.error}>{actionError}</p>}
    {loading ? <p role="status">{labels.generating}</p> : error ? <p role="alert" className={styles.error}>{error}</p>
      : <Charts type={definition.type} data={result.data} columns={columns} locale={locale}
        config={{ title: definition.title, dividers: definition.dividers,
          showTitle, showFrame, showDescription: definition.showDescription ?? config.showDescription,
          showLegend: definition.showLegend ?? config.showLegend,
          showDataTable: definition.showDataTable ?? config.showDataTable, showPreviewLabel: false }}
        headerActions={actions} onDividersChange={saveDividers} />}
  </article>;
}

export default function PinnedCharts({ store, source, warnings }) {
  const labels = useMessages(source.locale).charts;
  const [error, setError] = useState(null);
  if (!store.items.length && !store.error && !warnings.length) return null;
  function reset() {
    try {
      store.reset();
      setError(null);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : labels.storageError);
    }
  }
  return <section className={styles.pinnedCharts} aria-label={labels.pinnedCharts}>
    <header className={styles.workspaceHeading}>
      <h3>{labels.pinnedCharts}</h3>
      <CopyChartSettings value={store.items} label={labels.copyAllSettings} />
      <button type="button" onClick={reset}>{labels.resetCharts}</button>
    </header>
    {(store.error || error) && <p role="alert" className={styles.error}>{store.error ?? error}</p>}
    {warnings.map((warning) => <p role="alert" key={warning} className={styles.error}>{warning}</p>)}
    {store.temporary && store.items.length > 0 && <p role="status" className={styles.hint}>{labels.temporaryPins}</p>}
    <div className={styles.pinnedGrid}>
      {store.items.map((definition) => <PinnedChart key={definition.id} definition={definition}
        source={source} onSave={store.save} onRemove={store.remove} />)}
    </div>
  </section>;
}
