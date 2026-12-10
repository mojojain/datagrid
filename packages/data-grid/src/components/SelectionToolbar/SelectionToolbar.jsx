"use client";

import { useEffect, useRef, useState } from "react";
import { useMessages } from "../../locales/use-messages.js";
import { parseEditValue, validateEdit } from "@datagrid/core/validation";
import { getColumnOptions, getOptionLabel } from "@datagrid/core/column-options";
import styles from "@datagrid/ui/styles/grid.css";

export default function SelectionToolbar({
  ids, columns, onBulkEdit, onDelete, onClear, busy, onBusyChange,
}) {
  const placeholders = useMessages();
  const [mode, setMode] = useState(null);
  const [columnId, setColumnId] = useState(columns[0]?.id ?? "");
  const [value, setValue] = useState("");
  const [error, setError] = useState(null);
  const [partial, setPartial] = useState(null);
  const pending = useRef(false);
  const focusRef = useRef(null);
  const labels = placeholders.selection;
  const column = columns.find((item) => item.id === columnId) ?? columns[0];

  useEffect(() => {
    focusRef.current?.focus();
  }, [mode]);

  function open(nextMode) {
    setError(null);
    setPartial(null);
    setMode(nextMode);
  }

  async function run(action, bulk = false, retrying = false, submittedValue = value) {
    if (pending.current) return;
    pending.current = true;
    onBusyChange(true);
    setError(null);
    try {
      const outcome = await action();
      if (bulk && outcome && !Array.isArray(outcome)) {
        if (!Array.isArray(outcome.records) || !Array.isArray(outcome.failed) ||
            !outcome.failed.every((item) => item && typeof item.message === "string" && typeof item.retryable === "boolean")) {
          throw new Error(labels.invalidResponse);
        }
        const failed = [...(retrying ? partial.failed.filter((item) => !item.retryable) : []), ...outcome.failed];
        setPartial({ failed, successful: (retrying ? partial.successful : 0) + outcome.records.length,
          retry: outcome.retry, column: retrying ? partial.column : column, value: retrying ? partial.value : submittedValue });
        if (!failed.length) setMode(null);
      } else {
        setMode(null);
        setPartial(null);
      }
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : labels.failed);
    } finally {
      pending.current = false;
      onBusyChange(false);
    }
  }

  function apply(event) {
    event.preventDefault();
    const nextValue = parseEditValue(value, column);
    const validationError = validateEdit(nextValue, column, placeholders);
    if (validationError) {
      setError(validationError);
      return;
    }
    return run(() => onBulkEdit(ids, column, nextValue), true, false, nextValue);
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
        <form aria-label={labels.form} onSubmit={apply} className={styles.bulkForm} noValidate>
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
                setPartial(null);
              }}
            >
              {columns.map((item) => <option key={item.id} value={item.id}>{item.header}</option>)}
            </select>
          </label>
          <label>
            {labels.value}
            {column.editor.type === "select" ? <select value={value} disabled={busy}
              onChange={(event) => { setValue(event.target.value); setPartial(null); setError(null); }}>
              <option value="">{labels.chooseValue}</option>
              {getColumnOptions(column).map((option) => <option key={option} value={option}>{getOptionLabel(column, option)}</option>)}
            </select> : column.editor.type === "textarea"
              ? <textarea value={value} disabled={busy} maxLength={column.editor.maxLength}
                onChange={(event) => { setValue(event.target.value); setPartial(null); setError(null); }} />
              : <input type={column.editor.type} value={value} disabled={busy}
                min={column.min} max={column.max} step={column.editor.type === "number" ? column.editor.step ?? "any" : undefined}
                maxLength={column.editor.maxLength}
                onChange={(event) => { setValue(event.target.value); setPartial(null); setError(null); }} />}
          </label>
          <button type="submit" className={styles.button} disabled={busy || value === "" && !column.nullable}>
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
      {partial && <div className={styles.bulkResult}>
        <p role={partial.failed.length ? "alert" : "status"}>{labels.bulkResult(partial.successful, partial.failed.length)}</p>
        {partial.failed.length > 0 && <>
          <ul>{partial.failed.map((item) => <li key={item.id}>{labels.bulkFailure(item.id, item.message)}</li>)}</ul>
          <button type="button" className={styles.button} disabled={busy || !partial.failed.some((item) => item.retryable)}
            onClick={() => run(() => onBulkEdit(partial.failed.filter((item) => item.retryable).map((item) => item.id),
              partial.column, partial.value, partial.retry), true, true)}>{labels.retryFailed}</button>
        </>}
      </div>}
    </div>
  );
}
