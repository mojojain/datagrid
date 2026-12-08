"use client";

import { useCallback, useId, useRef, useState } from "react";
import { useMessages } from "../../locales/use-messages.js";
import PushPanel from "@datagrid/ui/push-panel";
import AnchoredPopover from "@datagrid/ui/popover";
import SettingsList from "@datagrid/ui/settings-list";
import styles from "@datagrid/ui/styles/dialog.css";
import gridStyles from "@datagrid/ui/styles/grid.css";
import { AggregationIcon, PinIcon } from "@datagrid/ui/icons";
import { aggregationChoices, defaultAggregation } from "../../data/column-aggregations.js";

function ColumnPinControl({ name, side, onChange }) {
  const placeholders = useMessages();
  const labels = placeholders.tools;
  const [open, setOpen] = useState(false);
  const trigger = useRef(null);
  const id = useId();
  const close = useCallback(() => setOpen(false), []);
  const pinned = side === "left" || side === "right";
  const status = side === "left" ? labels.pinnedLeft : side === "right" ? labels.pinnedRight : labels.unpinned;

  function choose(position) {
    onChange(position);
    close();
    trigger.current?.focus({ preventScroll: true });
  }

  return (
    <>
      <button ref={trigger} type="button" className={styles.settingAction} data-active={pinned}
        aria-label={labels.pin(name)} title={`${labels.pin(name)} (${status})`}
        aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? id : undefined}
        onClick={() => setOpen(!open)}>
        <PinIcon pinned={pinned} />
      </button>
      {open && (
        <AnchoredPopover id={id} label={labels.pin(name)} triggerRef={trigger}
          onClose={close} align="end" className={styles.settingPopover}>
          <strong>{labels.pin(name)}</strong>
          <button type="button" className={gridStyles.button} aria-pressed={side === "left"}
            onClick={() => choose("left")}>{labels.pinLeft}</button>
          <button type="button" className={gridStyles.button} aria-pressed={side === "right"}
            onClick={() => choose("right")}>{labels.pinRight}</button>
          {pinned && (
            <button type="button" className={gridStyles.button}
              onClick={() => choose("")}>{labels.unpin}</button>
          )}
        </AnchoredPopover>
      )}
    </>
  );
}

function ColumnAggregationControl({ column, value, onChange }) {
  const placeholders = useMessages();
  const labels = placeholders.aggregations;
  const [open, setOpen] = useState(false);
  const trigger = useRef(null);
  const id = useId();
  const close = useCallback(() => setOpen(false), []);
  function name(choice) {
    if (choice === null) return labels.configured;
    if (choice === "") return labels.none;
    const label = labels.operations[choice];
    return typeof label === "string" ? label : choice.charAt(0).toUpperCase() + choice.slice(1);
  }

  function choose(choice) {
    onChange(choice);
    close();
    trigger.current?.focus({ preventScroll: true });
  }

  return (
    <>
      <button ref={trigger} type="button" className={styles.settingAction} data-active={value !== ""}
        aria-label={labels.title(column.header)} title={`${labels.title(column.header)} (${name(value)})`}
        aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? id : undefined}
        onClick={() => setOpen(!open)}>
        <AggregationIcon />
      </button>
      {open && (
        <AnchoredPopover id={id} label={labels.title(column.header)} triggerRef={trigger}
          onClose={close} align="end" className={styles.settingPopover}>
          <strong>{labels.title(column.header)}</strong>
          {aggregationChoices(column).map((choice) => (
            <button key={choice === null ? "configured" : `operation:${choice}`} type="button"
              className={gridStyles.button} aria-pressed={value === choice}
              onClick={() => choose(choice)}>{name(choice)}</button>
          ))}
        </AnchoredPopover>
      )}
    </>
  );
}

export default function ColumnSettingsDrawer({ columns, preferences, allowReorder = true, onChange, onReset, onClose, error }) {
  const placeholders = useMessages();
  const labels = placeholders.tools;
  const visibleCount = columns.length - preferences.hidden.length;
  const items = columns.map((column) => {
    const hidden = preferences.hidden.includes(column.id);
    const aggregation = preferences.aggregations && Object.hasOwn(preferences.aggregations, column.id)
      ? preferences.aggregations[column.id] : defaultAggregation(column);
    return {
      id: column.id,
      name: column.header,
      checked: !hidden,
      disabled: !hidden && visibleCount === 1,
      toggleLabel: labels.show(column.header),
      actions: <>
        <ColumnAggregationControl column={column} value={aggregation}
          onChange={(value) => onChange({
            ...preferences, aggregations: { ...preferences.aggregations, [column.id]: value },
          })} />
        <ColumnPinControl name={column.header} side={preferences.pinned[column.id]}
          onChange={(side) => onChange({
            ...preferences, pinned: { ...preferences.pinned, [column.id]: side },
          })} />
      </>,
    };
  });

  return (
    <PushPanel title={labels.columns} onClose={onClose} size="wide">
      <button type="button" onClick={onReset}>{labels.reset}</button>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <SettingsList items={items} allowReorder={allowReorder}
        onReorder={(order) => onChange({ ...preferences, order })}
        onToggle={(id, visible) => onChange({
          ...preferences,
          hidden: visible ? preferences.hidden.filter((value) => value !== id) : [...preferences.hidden, id],
        })} />
    </PushPanel>
  );
}
