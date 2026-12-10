"use client";

import { useState } from "react";
import Charts from "@datagrid/charts";
import chartMessages from "@datagrid/charts/messages";
import placeholders from "@/configs/placeholders";
import styles from "./ChartCatalog.module.css";

export default function ChartGallery({ examples }) {
  const labels = placeholders.chartGallery;
  const names = chartMessages.charts.types;
  const [display, setDisplay] = useState({
    showTitle: true, showDescription: true, showLegend: true, showDataTable: true, showFrame: true,
  });
  return <>
    <fieldset className={styles.displayOptions}>
      <legend>{labels.displayOptions}</legend>
      {Object.entries(labels.visibility).map(([key, label]) => <label key={key}>
        <input type="checkbox" checked={display[key]} onChange={(event) => {
          const checked = event.target.checked;
          setDisplay((current) => ({ ...current, [key]: checked }));
        }} />
        <span>{label}</span>
      </label>)}
    </fieldset>
    <div className={styles.cards}>
      {examples.map(({ type, data, columns }) => (
        <article key={type} id={`chart-${type}`} className={styles.card} data-framed={display.showFrame}
          aria-label={names[type]} tabIndex={-1}>
          <Charts type={type} data={data} columns={columns} locale="en-US"
            config={{ ...display, title: names[type], showPreviewLabel: false }} />
        </article>
      ))}
    </div>
  </>;
}
