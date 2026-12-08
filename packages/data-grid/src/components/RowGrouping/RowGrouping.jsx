"use client";

import { useCallback, useId, useRef, useState } from "react";
import PushPanel from "@datagrid/ui/push-panel";
import SettingsList from "@datagrid/ui/settings-list";
import { RowsIcon } from "@datagrid/ui/icons";
import { useMessages } from "../../locales/use-messages.js";
import styles from "@datagrid/ui/styles/grid.css";
import dialogStyles from "@datagrid/ui/styles/dialog.css";
import ToolbarBadge from "../ToolbarBadge/ToolbarBadge.jsx";

export default function RowGrouping({ columns, value, disabled, onChange, scope }) {
  const placeholders = useMessages();
  const [open, setOpen] = useState(false);
  const trigger = useRef(null);
  const id = useId();
  const close = useCallback(() => {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }, []);
  const labels = placeholders.grouping;
  const multiple = Array.isArray(value);
  const eligible = columns.filter((column) => column.groupable !== false);
  const selected = [...new Set(multiple ? value : value ? [value] : [])]
    .filter((id) => eligible.some((column) => column.id === id));
  const ordered = [
    ...selected.map((id) => eligible.find((column) => column.id === id)),
    ...eligible.filter((column) => !selected.includes(column.id)),
  ];
  const items = ordered.map((column) => {
    const level = selected.indexOf(column.id);
    return {
      id: column.id, name: column.header, checked: level !== -1, disabled,
      toggleLabel: level === -1 ? labels.field(column.header)
        : `${labels.field(column.header)} (${labels.level(level + 1)})`,
      detail: level === -1 ? null
        : <small className={dialogStyles.settingDetail} aria-hidden="true">{level + 1}</small>,
    };
  });

  return (
    <>
      <button ref={trigger} type="button" className={`${styles.button} ${styles.iconOnlyButton}`}
        aria-label={labels.title} title={labels.title} disabled={disabled}
        aria-describedby={selected.length ? `${id}-count` : undefined}
        aria-expanded={open} aria-controls={open ? id : undefined}
        onClick={() => setOpen(!open)}>
        <RowsIcon />
        <ToolbarBadge id={`${id}-count`} count={selected.length} />
      </button>
      {open && (
        <PushPanel id={id} title={labels.settings} onClose={close} size="wide">
          <h3>{multiple ? labels.levels : labels.label}</h3>
          <p className={styles.filterHint}>{multiple ? labels.levelHint : labels.singleHint}</p>
          <SettingsList items={items} reorderableIds={multiple && !disabled ? selected : []}
            onToggle={(id, checked) => {
              if (disabled) return;
              onChange(multiple
                ? checked ? [...selected, id] : selected.filter((value) => value !== id)
                : checked ? id : "");
            }}
            onReorder={(order) => {
              if (!disabled && multiple) onChange(order.filter((id) => selected.includes(id)));
            }} />
          <button type="button" disabled={disabled || !selected.length}
            onClick={() => onChange(multiple ? [] : "")}>{labels.none}</button>
          <p className={styles.filterHint}>{scope ?? labels.scope}</p>
        </PushPanel>
      )}
    </>
  );
}
