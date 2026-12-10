"use client";

import { useState } from "react";
import Charts from "@datagrid/charts";
import chartMessages from "@datagrid/charts/messages";
import designStyles from "@datagrid/ui/styles/design.css";
import { chartExamples } from "@/configs/chart-examples";
import placeholders from "@/configs/placeholders";
import styles from "./ChartsPlayground.module.css";

const defaults = { showTitle: true, showDescription: true, showLegend: true, showDataTable: true, showFrame: true };

export default function ChartsPlayground() {
  const labels = placeholders.site.chartsPlayground;
  const names = chartMessages.charts.types;
  const [type, setType] = useState(chartExamples[0].type);
  const [display, setDisplay] = useState(defaults);
  const [title, setTitle] = useState("");
  const sample = chartExamples.find((entry) => entry.type === type);
  const config = { ...display, title: title.trim() || names[type], showPreviewLabel: false };

  return <section className={`${designStyles.design} ${styles.playground}`} data-design="inherit" aria-label={labels.preview}>
    <aside className={styles.settings}>
      <h2>{labels.settings}</h2>
      <label>{labels.chartType}<select value={type} onChange={(event) => setType(event.target.value)}>
        {chartExamples.map((entry) => <option key={entry.type} value={entry.type}>{names[entry.type]}</option>)}
      </select></label>
      <label>{labels.title}<input value={title} placeholder={names[type]} onChange={(event) => setTitle(event.target.value)} /></label>
      <fieldset><legend>{placeholders.chartGallery.displayOptions}</legend>
        {Object.entries(placeholders.chartGallery.visibility).map(([key, label]) => <label key={key} className={styles.toggle}>
          <input type="checkbox" checked={display[key]} onChange={(event) => {
            const checked = event.target.checked;
            setDisplay((current) => ({ ...current, [key]: checked }));
          }} />{label}
        </label>)}
      </fieldset>
      <button type="button" onClick={() => { setDisplay(defaults); setTitle(""); }}>{labels.reset}</button>
      <p>{labels.note}</p>
    </aside>
    <div className={styles.workspace}>
      <div className={styles.preview} data-framed={display.showFrame}>
        <Charts key={type} {...sample} config={config} locale="en-US" />
      </div>
      <section className={styles.source} aria-labelledby="chart-configuration-title">
        <h2 id="chart-configuration-title">{labels.config}</h2>
        <pre dir="ltr">{JSON.stringify({ type, config }, null, 2)}</pre>
      </section>
      <details className={styles.source}><summary>{labels.data}</summary><pre dir="ltr">{JSON.stringify(sample.data, null, 2)}</pre></details>
    </div>
  </section>;
}
