"use client";

import { useCallback, useId, useRef, useState } from "react";
import AnchoredPopover from "@/components/common/AnchoredPopover/AnchoredPopover";
import { ChevronIcon, CloseIcon, FilterIcon } from "@/components/common/Icons/Icons";
import FilterBuilder from "@/components/FilterBuilder/FilterBuilder";
import placeholders from "@/config/placeholders";
import styles from "@/components/common/Grid.module.css";

export default function AdvancedFilters({ columns, rows, conditions, match, dispatch, operators }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef(null);
  const id = useId();
  const close = useCallback(() => setOpen(false), []);
  const labels = placeholders.filtering;
  return (
    <>
      <button ref={trigger} type="button" className={`${styles.button} ${styles.advancedToggle}`}
        aria-expanded={open} aria-haspopup="dialog" aria-controls={open ? id : undefined}
        onClick={() => setOpen(!open)}>
        {labels.title}
        <ChevronIcon style={{ transform: open ? "rotate(180deg)" : "rotate(0deg)" }} />
        <FilterIcon className={styles.leadingIcon} />
      </button>
      {open && (
        <AnchoredPopover id={id} label={labels.title} triggerRef={trigger} onClose={close}
          className={styles.advancedPopover}>
          <div className={styles.popoverHeading}>
            <h3>{labels.title}</h3>
            <button type="button" className={styles.popoverClose} aria-label={placeholders.tools.close}
              onClick={() => {
                close();
                trigger.current.focus({ preventScroll: true });
              }}>
              <CloseIcon />
            </button>
          </div>
          <p className={styles.filterDescription}>{labels.description}</p>
          <FilterBuilder id={`${id}-conditions`} columns={columns} rows={rows}
            conditions={conditions} match={match} dispatch={dispatch} operators={operators} />
        </AnchoredPopover>
      )}
    </>
  );
}
