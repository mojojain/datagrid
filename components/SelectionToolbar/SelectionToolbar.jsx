"use client";

import { useEffect, useRef, useState } from "react";
import placeholders from "@/config/placeholders";
import { validateEdit } from "@/services/record-validation";
import { getColumnOptions } from "@/lib/column-options";
import styles from "@/components/common/Grid.module.css";

export default function SelectionToolbar({
  ids, columns, onBulkEdit, onDelete, onClear, busy, onBusyChange,
}) {
  const [mode, setMode] = useState(null);
  const [columnId, setColumnId] = useState(columns[0]?.id ?? "");
  const [value, setValue] = useState("");
  const [error, setError] = useState(null);
  const pending = useRef(false);
  const focusRef = useRef(null);
  const labels = placeholders.selection;
  const column = columns.find((item) => item.id === columnId) ?? columns[0];

  useEffect(() => {
    focusRef.current?.focus();
  }, [mode]);

  function open(nextMode) {
    setError(null);
    setMode(nextMode);
  }

  async function run(action) {
    if (pending.current) return;
    pending.current = true;
    onBusyChange(true);
    setError(null);
    try {
      await action();
      setMode(null);
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : labels.failed);
    } finally {
      pending.current = false;
      onBusyChange(false);
    }
  }

  function apply(event) {
    event.preventDefault();
    const validationError = validateEdit(value, column);
    if (validationError) {
      setError(validationError);
      return;
    }
    return run(() => onBulkEdit(ids, column, value));
  }

  return (
    <div role="region" aria-label={labels.actions} className={styles.selectionToolbar} aria-busy={busy}>
      <div className={styles.selectionActions}>
        <p role="status">{labels.count(ids.length)}</p>
        {onBulkEdit && columns.length > 0 && (
          <button type="button" className={styles.button} disabled={busy} onClick={() => open("edit")}>
            {labels.bulkEdit}
          </button>
        )}
        {onDelete && (
          <button type="button" className={styles.button} disabled={busy} onClick={() => open("delete")}>
            {labels.delete}
          </button>
        )}
        <button type="button" className={styles.button} disabled={busy} onClick={onClear}>
          {labels.clear}
        </button>
      </div>
      {mode === "edit" && onBulkEdit && columns.length > 0 && (
        <form aria-label={labels.form} onSubmit={apply} className={styles.bulkForm}>
          <label>
            {labels.column}
            <select
              ref={focusRef}
              value={column.id}
              disabled={busy}
              onChange={(event) => {
                setColumnId(event.target.value);
                setValue("");
                setError(null);
              }}
            >
              {columns.map((item) => <option key={item.id} value={item.id}>{item.header}</option>)}
            </select>
          </label>
          <label>
            {labels.value}
            <select value={value} disabled={busy} onChange={(event) => setValue(event.target.value)}>
              <option value="">{labels.chooseValue}</option>
              {getColumnOptions(column).map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </label>
          <button type="submit" className={styles.button} disabled={busy || value === ""}>
            {busy ? labels.applying : labels.apply}
          </button>
          <button type="button" className={styles.button} disabled={busy} onClick={() => open(null)}>
            {placeholders.edit.cancel}
          </button>
        </form>
      )}
      {mode === "delete" && (
        <div role="group" aria-label={labels.confirmation} className={styles.deleteConfirmation}>
          <p>{labels.deletePrompt(ids.length)}</p>
          <button type="button" className={styles.button} disabled={busy} onClick={() => run(() => onDelete(ids))}>
            {busy ? labels.deleting : labels.confirmDelete}
          </button>
          <button ref={focusRef} type="button" className={styles.button} disabled={busy} onClick={() => open(null)}>
            {placeholders.edit.cancel}
          </button>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
