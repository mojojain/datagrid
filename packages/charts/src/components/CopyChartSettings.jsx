"use client";

import { useState } from "react";
import { CheckIcon, CopyIcon } from "@datagrid/ui/icons";
import { useMessages } from "../locales/use-messages.js";
import styles from "./GridCharts.module.css";

export default function CopyChartSettings({ value, label }) {
  const labels = useMessages().charts;
  const text = JSON.stringify(value, null, 2);
  const [result, setResult] = useState(null);
  const status = result?.text === text ? result.status : null;
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setResult({ text, status: "copied" });
    } catch {
      setResult({ text, status: "failed" });
    }
  }
  return <div className={styles.copySettings}>
    <button type="button" className={styles.iconButton} onClick={copy}
      aria-label={label ?? labels.copySettings} title={label ?? labels.copySettings}>
      {status === "copied" ? <CheckIcon /> : <CopyIcon />}
    </button>
    {status === "copied" && <span role="status" className={styles.visuallyHidden}>{labels.copied}</span>}
    {status === "failed" && <div className={styles.copyFallback}>
      <p role="alert">{labels.copyFailed}</p>
      <textarea readOnly dir="ltr" value={text} aria-label={labels.settingsJson} onFocus={(event) => event.target.select()} />
    </div>}
  </div>;
}
