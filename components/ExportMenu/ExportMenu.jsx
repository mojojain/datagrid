"use client";

import { useEffect, useId, useRef, useState } from "react";
import placeholders from "@/config/placeholders";
import styles from "@/components/common/Grid.module.css";
import { ExportIcon } from "@/components/common/Icons/Icons";

export default function ExportMenu({ disabled, selectedCount, onExport }) {
  const [open, setOpen] = useState(false);
  const container = useRef(null);
  const trigger = useRef(null);
  const id = useId();
  const labels = placeholders.tools;

  useEffect(() => {
    if (!open) return;
    container.current.querySelector('[role="menuitem"]:not(:disabled)').focus();
    const outside = (event) => {
      if (!container.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  function choose(scope) {
    setOpen(false);
    trigger.current.focus();
    onExport(scope);
  }

  function keyDown(event) {
    if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
      trigger.current.focus();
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
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }}>
      <button ref={trigger} type="button" className={`${styles.button} ${styles.iconButton}`} disabled={disabled}
        aria-haspopup="menu" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)}>
        <ExportIcon />
        {labels.export}
      </button>
      {open && (
        <div id={id} role="menu" aria-label={labels.export} className={styles.exportOptions}>
          <button type="button" role="menuitem" tabIndex={-1} onClick={() => choose("filtered")}>{labels.exportFiltered}</button>
          <button type="button" role="menuitem" tabIndex={-1} disabled={!selectedCount}
            onClick={() => choose("selected")}>{labels.exportSelected}</button>
        </div>
      )}
    </div>
  );
}
