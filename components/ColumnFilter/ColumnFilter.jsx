"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import placeholders from "@/config/placeholders";
import styles from "@/components/common/Grid.module.css";

export default function ColumnFilter({ column, rows, value, onChange, locale, placement = "header" }) {
  const id = useId();
  const trigger = useRef(null);
  const panel = useRef(null);
  const [open, setOpen] = useState(false);
  const label = placeholders.grid.filter(column.header);

  useLayoutEffect(() => {
    if (!open || placement !== "header") return;
    const popup = panel.current;
    const button = trigger.current;

    function position() {
      const anchor = button.getBoundingClientRect();
      const bounds = popup.getBoundingClientRect();
      const below = anchor.bottom + 8;
      popup.style.left = `${Math.max(8, Math.min(anchor.right - bounds.width, window.innerWidth - bounds.width - 8))}px`;
      popup.style.top = `${Math.max(8, below + bounds.height <= window.innerHeight - 8 ? below : anchor.top - bounds.height - 8)}px`;
    }

    function outside(event) {
      if (!button.contains(event.target) && !popup.contains(event.target)) setOpen(false);
    }

    function escape(event) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setOpen(false);
      button.focus({ preventScroll: true });
    }

    position();
    popup.querySelector("input, select").focus({ preventScroll: true });
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open, placement]);

  const control = (
    <div className={styles.field}>
      <label htmlFor={`${id}-value`}>{label}</label>
      {column.filter === "select" ? (
        <select id={`${id}-value`} value={value} onChange={(event) => onChange(event.target.value)}>
          <option value="">{placeholders.grid.all}</option>
          {[...new Set(column.editor?.options ?? column.values ?? rows.map(column.accessor).filter((item) => item != null))]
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
        <svg aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 16 16"
          fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
          <path d="M2 3h12L9.5 8v4.5l-3 1V8z" />
        </svg>
      </button>
      {open && createPortal(
        <div ref={panel} id={`${id}-panel`} role="dialog" aria-label={label}
          className={styles.filterPopover} onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget) && event.relatedTarget !== trigger.current) setOpen(false);
          }}>
          {control}
          <button type="button" className={styles.button} disabled={!value.trim()} onClick={() => onChange("")}>
            {placeholders.filtering.clearColumn(column.header)}
          </button>
        </div>,
        document.body,
      )}
    </>
  );
}
