"use client";

import styles from "./FormsPlayground.module.css";

function ScoreWidget({ id, label, value, disabled, readonly, onChange, onBlur, onFocus, schema, rawErrors }) {
  return <div className={styles.score}>
    <input id={id} type="range" min={schema.minimum} max={schema.maximum} step="1" value={value ?? 0}
      disabled={disabled || readonly} aria-label={label} aria-invalid={Boolean(rawErrors?.length)}
      aria-describedby={`${id}__error ${id}__help`}
      onChange={(event) => onChange(Number(event.target.value))}
      onBlur={() => onBlur(id, value)} onFocus={() => onFocus(id, value)} />
    <output htmlFor={id}>{value ?? 0} / 10</output>
  </div>;
}

export const playgroundWidgets = { ScoreWidget };
