"use client";

import { useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import { LocaleProvider, useLocale } from "@datagrid/core/i18n";
import { createPortal } from "react-dom";
import Dialog from "@datagrid/ui/dialog";
import { ChartIcon } from "@datagrid/ui/icons";
import { GridDesignContext, GridDirectionContext } from "@datagrid/ui/theme";
import designStyles from "@datagrid/ui/styles/design.css";
import { getChartColumns, readChartDefinition } from "../data/chart-data.js";
import { recoverChartSettings } from "../data/chart-config.js";
import { loadChartDataset } from "../data/load-chart.js";
import { useSavedCharts } from "../state/use-saved-charts.js";
import { useMessages } from "../locales/use-messages.js";
import gridStyles from "@datagrid/ui/styles/grid.css";
import styles from "./GridCharts.module.css";
import Charts from "./Charts.jsx";
import ChartTypePicker, { getChartChoices } from "./ChartTypePicker.jsx";
import PinnedCharts from "./PinnedCharts.jsx";
import CopyChartSettings from "./CopyChartSettings.jsx";

function ChartDialog({ id, columns, selectedCount, total, locale, config, available, source, onPin, onClose }) {
  const placeholders = useMessages(locale);
  const labels = placeholders.charts;
  const numeric = columns.filter((column) => column.type === "number");
  const membership = numeric.filter((column) => column.chartSet === true);
  const setsAllowed = config.allowedTypes.includes("venn") && config.allowedAggregations.includes("count");
  const aggregations = config.allowedAggregations.filter((operation) => operation === "count" || numeric.length > 0);
  const initialAggregation = aggregations.includes(config.defaultAggregation)
    ? config.defaultAggregation : aggregations[0] ?? "";
  const initialCategory = columns.find((column) => column.type !== "number" && column.filter === "select")
    ?? columns.find((column) => column.type !== "number" && column.display?.type !== "barChart") ?? columns[0];
  const [options, setOptions] = useState({
    mode: config.defaultType === "venn" && setsAllowed ? "sets" : "aggregate",
    scope: config.defaultScope === "auto" ? selectedCount ? "selected" : "filtered" : config.defaultScope,
    category: initialCategory?.id ?? "",
    aggregation: initialAggregation,
    fields: config.defaultType === "venn" && setsAllowed ? membership.slice(0, 2).map((column) => column.id)
      : numeric.length ? [numeric[0].id] : [],
  });
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const request = useRef(null);
  const choices = result ? getChartChoices(result.data, result.columns.find((column) => column.id === result.data.category), locale, config) : [];
  const missingSelection = options.scope === "selected" && !selectedCount;
  const setsMode = options.mode === "sets";
  const selectable = setsMode ? membership : numeric;
  const fieldLimit = setsMode ? Math.min(3, config.limits.maxSeries) : config.limits.maxSeries;
  const invalidSets = setsMode && (!setsAllowed || options.fields.length < 2 || options.fields.length > fieldLimit);
  const tooManyRegions = setsMode && 2 ** options.fields.length > config.limits.maxCategories;
  useEffect(() => () => request.current?.abort(), []);

  function change(patch) {
    setOptions((current) => ({ ...current, ...patch }));
    setResult(null);
    setError(null);
  }

  async function generate(event) {
    event.preventDefault();
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setError(null);
    setResult(null);
    setBusy(true);
    try {
      if (!available) throw new Error(labels.unavailable);
      if (options.scope === "selected" && !selectedCount) throw new RangeError(labels.invalidSelection);
      const { spec, data } = await loadChartDataset(source, setsMode ? { ...options, aggregation: "count" } : options,
        options.scope, controller.signal);
      if (controller.signal.aborted) return;
      if (!data.rowCount) throw new RangeError(labels.noRows);
      if (data.mode === "sets" && !data.groups.some((group) => group.mask > 0 && group.values[0] > 0)) {
        throw new RangeError(labels.noSetMembers);
      }
      if (!data.groups.some((group) => group.values.some((value) => value !== null))) throw new RangeError(labels.noValues);
      const compatible = getChartChoices(data, columns.find((column) => column.id === spec.category), locale, config);
      const recommended = compatible.find((choice) => choice.recommended);
      if (!recommended) throw new RangeError(labels.noCompatible);
      setResult({ data, spec, scope: options.scope, type: recommended.type, columns, id: crypto.randomUUID() });
    } catch (reason) {
      if (!controller.signal.aborted) setError(reason instanceof Error && reason.message ? reason.message : labels.error);
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  const definition = result ? readChartDefinition({
    id: result.id, type: result.type, scope: result.scope, fields: result.spec.fields, aggregation: result.spec.aggregation,
    ...(result.spec.mode === "sets" ? { mode: "sets" } : { category: result.spec.category }),
    showTitle: config.showTitle, showDescription: config.showDescription,
    showLegend: config.showLegend, showDataTable: config.showDataTable,
    showFrame: config.showFrame,
    ...(result.type === "quadrant" && result.dividers ? { dividers: result.dividers } : {}),
  }, locale) : null;
  function pin() {
    try {
      onPin(definition);
      onClose();
    } catch (failure) {
      setError(failure instanceof Error && failure.message ? failure.message : labels.storageError);
    }
  }

  return (
    <Dialog id={id} title={labels.title} onClose={onClose} variant="grid">
      {!available && <p role="alert" className={styles.error}>{labels.unavailable}</p>}
      {!columns.length && <p role="alert" className={styles.error}>{labels.noChartableColumns}</p>}
      {!setsMode && columns.length > 0 && !aggregations.length && <p role="alert" className={styles.error}>{labels.noAllowedAggregation}</p>}
      {invalidSets && <p role="alert" className={styles.error}>{labels.needsSetFields}</p>}
      {tooManyRegions && <p role="alert" className={styles.error}>{labels.tooManyCategories(config.limits.maxCategories)}</p>}
      {missingSelection && <p role="alert" className={styles.error}>{labels.invalidSelection}</p>}
      {!setsMode && aggregations.length > 0 && config.defaultAggregation !== "auto" &&
        !aggregations.includes(config.defaultAggregation) && (
        <p role="status" className={styles.hint}>{labels.aggregationFallback(labels.aggregations[initialAggregation])}</p>
      )}
      <div className={styles.layout}>
        <form onSubmit={generate} className={styles.form}>
          <div className={styles.setupHeading}>
            <h3>{labels.setupTitle}</h3>
          </div>
          <fieldset disabled={busy}>
            {setsAllowed && <label>{labels.dataMode}
              <select value={options.mode} onChange={(event) => change({
                mode: event.target.value,
                fields: event.target.value === "sets" ? membership.slice(0, 2).map((column) => column.id)
                  : numeric.slice(0, 1).map((column) => column.id),
              })}>
                <option value="aggregate">{labels.categoryData}</option>
                <option value="sets">{labels.setData}</option>
              </select>
            </label>}
            <label>{labels.scope}
              <select value={options.scope} onChange={(event) => change({ scope: event.target.value })}>
                <option value="filtered">{labels.filtered(total.toLocaleString(locale))}</option>
                <option value="selected" disabled={!selectedCount}>{labels.selected(selectedCount.toLocaleString(locale))}</option>
              </select>
            </label>
            {!setsMode && <><label>{labels.category}
              <select value={options.category} onChange={(event) => change({ category: event.target.value })}>
                {columns.map((column) => <option key={column.id} value={column.id}>{column.header}</option>)}
              </select>
            </label>
            <label>{labels.aggregation}
              <select value={options.aggregation} onChange={(event) => change({ aggregation: event.target.value })}>
                {aggregations.map((value) => <option key={value} value={value}>{labels.aggregations[value]}</option>)}
              </select>
            </label></>}
            <fieldset className={styles.fields} disabled={!setsMode && options.aggregation === "count"}>
              <legend>{setsMode ? labels.setFields : labels.fields}</legend>
              <button type="button" disabled={selectable.length > fieldLimit || !selectable.length}
                onClick={() => change({ fields: selectable.map((column) => column.id) })}>
                {setsMode ? labels.allSetFields : labels.allFields}
              </button>
              <div>{selectable.map((column) => <label key={column.id}>
                <input type="checkbox" name={`${id}-values`}
                  disabled={!options.fields.includes(column.id) && options.fields.length >= fieldLimit}
                  checked={options.fields.includes(column.id)} onChange={(event) => change({
                    fields: event.target.checked
                      ? [...options.fields, column.id] : options.fields.filter((field) => field !== column.id),
                  })} /><span>{column.header}</span>
                {options.fields.includes(column.id) && <small className={styles.fieldOrder} aria-hidden="true">{options.fields.indexOf(column.id) + 1}</small>}
              </label>)}</div>
            </fieldset>
            {!setsMode && options.aggregation === "count" && <p className={styles.hint}>{labels.countHint}</p>}
            <button type="submit" className={styles.generate}
              disabled={!available || !columns.length || !setsMode && !aggregations.length ||
                missingSelection || invalidSets || tooManyRegions}>
              {busy ? labels.generating : labels.generate}
            </button>
          </fieldset>
          {busy && <p role="status">{labels.generating}</p>}
          {error && <p role="alert" className={styles.error}>{error}</p>}
        </form>
        <div className={styles.preview} aria-busy={busy}>
          {result ? <>
            {config.defaultType !== "auto" && !choices.find((choice) => choice.type === config.defaultType && !choice.reason) && (
              <p role="status" className={styles.hint}>{labels.typeFallback(labels.types[result.type])}</p>
            )}
            <Charts type={result.type} data={result.data} columns={result.columns} locale={locale}
              config={{ showTitle: config.showTitle, showDescription: config.showDescription,
                showLegend: config.showLegend, showDataTable: config.showDataTable,
                showFrame: config.showFrame, showPreviewLabel: false,
                ...(result.type === "quadrant" && result.dividers ? { dividers: result.dividers } : {}) }}
              onDividersChange={(dividers) => setResult((current) => ({ ...current, dividers }))} />
            <div className={styles.chartActions}>
              <button type="button" onClick={pin}>{labels.pinChart}</button>
              <CopyChartSettings value={definition} />
              <button type="button" onClick={onClose}>{labels.done}</button>
            </div>
          </> : <div className={styles.empty}>
            <div className={styles.emptyIcon}><ChartIcon /></div>
            <strong>{busy ? labels.generating : labels.emptyTitle}</strong>
            <p>{busy ? labels.analyzingHint : labels.empty}</p>
            <div className={styles.emptyTags} aria-hidden="true">
              {config.allowedTypes.slice(0, 3).map((type) => <span key={type}>{labels.types[type]}</span>)}
              {config.allowedTypes.length > 3 && <span>{labels.moreCharts(config.allowedTypes.length - 3)}</span>}
            </div>
          </div>}
          {result && <div className={styles.chartChooser}>
            <ChartTypePicker choices={choices} value={result.type}
              onChange={(type) => setResult((current) => ({ ...current, type }))} />
          </div>}
        </div>
      </div>
    </Dialog>
  );
}

export default function ChartWorkspace(props) {
  return <LocaleProvider locale={props.locale}><Workspace {...props} /></LocaleProvider>;
}

function Workspace({
  columns, selectedIds = [], selectedCount = selectedIds.length, total, config: chartSettings,
  available = true, disabled, getData, contentHost, persistenceKey, dataVersion = 0,
}) {
  const { locale } = useLocale();
  const placeholders = useMessages(locale);
  const [open, setOpen] = useState(false);
  const id = useId();
  const design = useContext(GridDesignContext);
  const direction = useContext(GridDirectionContext);
  const labels = placeholders.charts;
  const recovered = useMemo(() => recoverChartSettings(chartSettings, undefined, locale), [chartSettings, locale]);
  const config = recovered.settings;
  const store = useSavedCharts(config, persistenceKey);
  const eligible = useMemo(() => getChartColumns(columns), [columns]);
  const source = { getData, columns: eligible, selectedIds, locale, config, dataVersion };
  const board = <PinnedCharts store={store} source={source} warnings={recovered.warnings} />;
  const dialogKey = JSON.stringify({ config,
    columns: eligible.map(({ id, type, header, display, chartSet }) => ({ id, type, header, display, chartSet })) });
  return (
    <>
      {contentHost === undefined ? board : contentHost ? createPortal(board, contentHost) : null}
      <button type="button" className={`${gridStyles.button} ${gridStyles.iconOnlyButton}`}
        aria-label={labels.title} title={labels.title} aria-haspopup="dialog" aria-expanded={open}
        aria-controls={open ? id : undefined} disabled={disabled} onClick={() => setOpen(true)}>
        <ChartIcon />
      </button>
      {open && createPortal(
        <div className={designStyles.design} data-design={design} dir={direction}>
          <ChartDialog key={dialogKey} id={id} columns={eligible} selectedCount={selectedCount} total={total}
            locale={locale} config={config} available={available} source={source} onPin={store.save} onClose={() => setOpen(false)} />
        </div>,
        document.body,
      )}
    </>
  );
}
