"use client";

import { useCallback, useId, useRef, useState, useSyncExternalStore } from "react";
import AnchoredPopover from "@datagrid/ui/popover";
import PushPanel from "@datagrid/ui/push-panel";
import { CloseIcon, FilterIcon } from "@datagrid/ui/icons";
import FilterBuilder from "../FilterBuilder/FilterBuilder.jsx";
import ToolbarBadge from "../ToolbarBadge/ToolbarBadge.jsx";
import { needsFilterValue } from "../../data/filter-model.js";
import { useMessages } from "../../locales/use-messages.js";
import styles from "@datagrid/ui/styles/grid.css";

function subscribeToResize(listener) {
  window.addEventListener("resize", listener);
  return () => window.removeEventListener("resize", listener);
}

const mobileSnapshot = () => window.innerWidth <= 640;
const serverSnapshot = () => false;

export default function AdvancedFilters({ columns, rows, conditions, match, dispatch, operators }) {
  const placeholders = useMessages();
  const [open, setOpen] = useState(false);
  const mobile = useSyncExternalStore(subscribeToResize, mobileSnapshot, serverSnapshot);
  const trigger = useRef(null);
  const id = useId();
  const close = useCallback(() => setOpen(false), []);
  const labels = placeholders.filtering;
  const activeCount = conditions.filter((condition) =>
    !needsFilterValue(condition.operator) || condition.value.trim()).length;
  const content = <>
    <p className={styles.filterDescription}>{labels.description}</p>
    <FilterBuilder id={`${id}-conditions`} columns={columns} rows={rows}
      conditions={conditions} match={match} dispatch={dispatch} operators={operators} />
  </>;
  return (
    <>
      <button ref={trigger} type="button" className={`${styles.button} ${styles.iconOnlyButton}`}
        aria-label={labels.title} title={labels.title}
        aria-describedby={activeCount ? `${id}-count` : undefined}
        aria-expanded={open} aria-haspopup={mobile ? undefined : "dialog"} aria-controls={open ? id : undefined}
        onClick={() => setOpen(!open)}>
        <FilterIcon />
        <ToolbarBadge id={`${id}-count`} count={activeCount} />
      </button>
      {open && (mobile ? (
        <PushPanel id={id} title={labels.title} onClose={close} triggerRef={trigger} size="wide">
          {content}
        </PushPanel>
      ) : (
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
          {content}
        </AnchoredPopover>
      ))}
    </>
  );
}
