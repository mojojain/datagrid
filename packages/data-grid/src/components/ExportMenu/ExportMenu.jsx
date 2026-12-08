"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useMessages } from "../../locales/use-messages.js";
import styles from "@datagrid/ui/styles/grid.css";
import { ExportIcon } from "@datagrid/ui/icons";

export default function ExportMenu({ disabled, selectedCount, onExport }) {
  const placeholders = useMessages();
  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState(null);
  const container = useRef(null);
  const trigger = useRef(null);
  const id = useId();
  const labels = placeholders.tools;

  useEffect(() => {
    if (!open) return;
    container.current.querySelector('[role="menuitem"]:not(:disabled)').focus();
    const outside = (event) => {
      if (!container.current.contains(event.target)) { setOpen(false); setFormat(null); }
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open, format]);

  function choose(scope, format) {
    setOpen(false);
    setFormat(null);
    trigger.current.focus();
    if (format === "csv") onExport(scope);
    else onExport(scope, format);
  }

  function selectFormat(event) {
    const value = event.currentTarget.value;
    if (selectedCount) setFormat(value);
    else choose("filtered", value);
  }

  function keyDown(event) {
    if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
      setFormat(null);
      trigger.current.focus();
      return;
    }
    if (open && format && event.key === "ArrowLeft") {
      event.preventDefault();
      setFormat(null);
      return;
    }
    if (!open) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setOpen(true);
      }
      return;
    }
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const items = [...container.current.querySelectorAll('[role="menuitem"]:not(:disabled)')];
    const current = items.indexOf(document.activeElement);
    const index = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1
      : (current + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
    items[index].focus();
  }

  return (
    <div ref={container} className={styles.exportMenu} onKeyDown={keyDown} onBlur={(event) => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) { setOpen(false); setFormat(null); }
    }}>
      <button ref={trigger} type="button" className={`${styles.button} ${styles.iconOnlyButton}`} disabled={disabled}
        aria-label={labels.export} title={labels.export}
        aria-haspopup="menu" aria-expanded={open} aria-controls={open ? id : undefined}
        onClick={() => { setOpen(!open); setFormat(null); }}>
        <ExportIcon />
      </button>
      {open && (
        <div id={id} role="menu" aria-label={format ? labels.exportScope(labels.exportFormats[format]) : labels.export}
          className={styles.exportOptions}>
          {format ? <>
            <button type="button" role="menuitem" tabIndex={-1} onClick={() => choose("filtered", format)}>{labels.exportFiltered}</button>
            <button type="button" role="menuitem" tabIndex={-1} disabled={!selectedCount}
              onClick={() => choose("selected", format)}>{labels.exportSelected}<small aria-hidden="true">{selectedCount}</small></button>
            <button type="button" role="menuitem" tabIndex={-1} onClick={() => setFormat(null)}>{labels.backToFormats}</button>
          </> : ["csv", "xlsx", "pdf"].map((value) => (
            <button key={value} value={value} type="button" role="menuitem" tabIndex={-1} onClick={selectFormat}>
              {labels.exportFormats[value]}<small aria-hidden="true">.{value}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
