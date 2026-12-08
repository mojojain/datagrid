"use client";

import { useLocale } from "@datagrid/core/i18n";
import { useMessages } from "../../locales/use-messages.js";
import styles from "@datagrid/ui/styles/grid.css";

export default function ToolbarBadge({ id, count }) {
  const { locale } = useLocale();
  const messages = useMessages();
  if (!count) return null;
  const formatted = count.toLocaleString(locale);
  return (
    <span id={id} className={styles.toolbarBadge}>
      <span aria-hidden="true">{formatted}</span>
      <span className={styles.visuallyHidden}>{messages.tools.activeCount(formatted)}</span>
    </span>
  );
}
