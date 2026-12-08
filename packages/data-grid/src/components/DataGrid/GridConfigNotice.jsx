"use client";

import { useLocale } from "@datagrid/core/i18n";
import { useMessages } from "../../locales/use-messages.js";
import styles from "./GridConfigNotice.module.css";

// Show recovery decisions before the grid, or an inline error when it cannot render.
export default function GridConfigNotice({ error, warning, warnings = [] }) {
  const placeholders = useMessages();
  const { locale, direction } = useLocale();
  if (error) return <p role="alert" className={styles.notice} lang={locale} dir={direction}>{error}</p>;
  if (warning) return <p role="alert" className={`${styles.notice} ${styles.warning}`} lang={locale} dir={direction}>{warning}</p>;
  if (!warnings.length) return null;
  return (
    <div role="alert" className={styles.notice} lang={locale} dir={direction}>
      <strong>{placeholders.configuration.warning}</strong>
      <ul>{[...new Set(warnings)].map((warning) => <li key={warning}>{warning}</li>)}</ul>
    </div>
  );
}
