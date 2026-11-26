"use client";

import { useCallback, useId, useRef, useState } from "react";
import AnchoredPopover from "@/components/common/AnchoredPopover/AnchoredPopover";
import { getColumnOptions } from "@/lib/column-options";
import placeholders from "@/config/placeholders";
import styles from "@/components/common/Grid.module.css";
import { FilterIcon } from "@/components/common/Icons/Icons";

export default function ColumnFilter({ column, rows, value, onChange, locale, placement = "header" }) {
  const id = useId();
  const trigger = useRef(null);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const label = placeholders.grid.filter(column.header);

  const control = (
    <div className={styles.field}>
      <label htmlFor={`${id}-value`}>{label}</label>
      {column.filter === "select" ? (
        <select id={`${id}-value`} value={value} onChange={(event) => onChange(event.target.value)}>
          <option value="">{placeholders.grid.all}</option>
          {[...new Set(getColumnOptions(column) ?? rows.map(column.accessor).filter((item) => item != null))]
            .sort((a, b) => String(a).localeCompare(String(b), locale))
            .map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
      ) : (
        <input id={`${id}-value`} type="search" value={value}
          onChange={(event) => onChange(event.target.value)} placeholder={placeholders.grid.search} />
      )}
    </div>
  );

  if (placement === "toolbar") return control;

  return (
    <>
      <button ref={trigger} type="button" className={styles.filterButton}
        aria-label={placeholders.filtering.open(column.header)}
        title={placeholders.filtering.open(column.header)}
        aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? `${id}-panel` : undefined}
        data-active={Boolean(value.trim()) || undefined} onClick={() => setOpen(!open)}>
        <FilterIcon />
      </button>
      {open && (
        <AnchoredPopover id={`${id}-panel`} label={label} triggerRef={trigger} onClose={close} align="end">
          {control}
          <button type="button" className={styles.button} disabled={!value.trim()} onClick={() => onChange("")}>
            {placeholders.filtering.clearColumn(column.header)}
          </button>
        </AnchoredPopover>
      )}
    </>
  );
}
