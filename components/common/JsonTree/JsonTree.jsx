"use client";

import placeholders from "@/config/placeholders";
import { ChevronIcon } from "@/components/common/Icons/Icons";
import styles from "./JsonTree.module.css";

function JsonNode({ value, label, root = false }) {
  const collection = value !== null && typeof value === "object";
  const array = Array.isArray(value);
  const entries = collection ? Object.entries(value) : [];
  const keyLabel = root ? null : typeof label === "number" ? `[${label}]` : JSON.stringify(label);
  const key = keyLabel !== null && (
    <span className={styles.key}>
      {keyLabel}<span className={styles.punctuation}>:</span>
    </span>
  );

  if (!collection || entries.length === 0) {
    const type = value === null ? "null" : typeof value;
    return (
      <div className={`${styles.row} ${styles.leaf}`}>
        {key}
        <span className={collection ? styles.punctuation : styles[type]}>
          {JSON.stringify(value)}
        </span>
      </div>
    );
  }

  const opening = array ? "[" : "{";
  const closing = array ? "]" : "}";
  const count = array
    ? placeholders.structure.items(entries.length)
    : placeholders.structure.properties(entries.length);

  return (
    <details className={styles.branch} open={root}>
      <summary className={styles.row} aria-label={root ? label : undefined}>
        <ChevronIcon className={styles.chevron} />
        {key}
        <span className={styles.punctuation}>{opening}</span>
        <span className={styles.preview}>...{closing}</span>
        <span className={styles.count}>{count}</span>
      </summary>
      <div className={styles.children}>
        {entries.map(([name, child]) => (
          <JsonNode key={name} label={array ? Number(name) : name} value={child} />
        ))}
      </div>
      <div className={styles.closing}>{closing}</div>
    </details>
  );
}

export default function JsonTree({ value, label }) {
  return (
    <div className={styles.tree} role="region" aria-label={label} tabIndex={0}>
      <JsonNode value={value} label={label} root />
    </div>
  );
}
