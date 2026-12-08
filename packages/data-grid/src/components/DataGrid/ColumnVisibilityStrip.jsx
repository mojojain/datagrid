"use client";

import { useLocale } from "@datagrid/core/i18n";
import { CheckIcon, ColumnsIcon } from "@datagrid/ui/icons";
import ScrollArea from "@datagrid/ui/scroll-area";
import { useMessages } from "../../locales/use-messages.js";
import styles from "@datagrid/ui/styles/grid.css";

export default function ColumnVisibilityStrip({ columns, preferences, onChange }) {
  const { locale } = useLocale();
  const { columnVisibility: labels } = useMessages();
  if (!columns.length) return null;
  const visibleCount = columns.length - preferences.hidden.length;
  return (
    <div className={styles.columnVisibility}>
      <span className={styles.columnVisibilityLabel}>
        <ColumnsIcon />{labels.title}
        <small dir="ltr">{visibleCount.toLocaleString(locale)}/{columns.length.toLocaleString(locale)}</small>
      </span>
      <ScrollArea className={styles.columnStrip} role="group" aria-label={labels.controls} tabIndex={0}>
        {columns.map((column) => {
          const visible = !preferences.hidden.includes(column.id);
          return (
            <button key={column.id} type="button" className={styles.columnChip} aria-pressed={visible}
              aria-label={labels.toggle(column.header, visible)} disabled={visible && visibleCount === 1}
              onClick={() => onChange({
                ...preferences,
                hidden: visible ? [...preferences.hidden, column.id]
                  : preferences.hidden.filter((id) => id !== column.id),
              })}>
              {visible && <CheckIcon />}<span>{column.header}</span>
            </button>
          );
        })}
      </ScrollArea>
    </div>
  );
}
