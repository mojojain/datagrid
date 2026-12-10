"use client";

import { CheckIcon, CloseIcon, SpinnerIcon } from "@datagrid/ui/icons";

import { useEffect, useId, useRef, useState } from "react";
import { parseEditValue, validateEdit } from "@datagrid/core/validation";
import { getColumnOptions, getOptionLabel } from "@datagrid/core/column-options";
import { useMessages } from "../../locales/use-messages.js";
import styles from "@datagrid/ui/styles/grid.css";

export default function EditableCell({ value, column, onSave, options, children }) {
  const placeholders = useMessages();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const errorId = useId();
  const valueId = `${errorId}-value`;
  const inputRef = useRef(null);
  const savingRef = useRef(false);
  const label = placeholders.edit.cell(column.header);
  const type = column.editor.type;

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  if (!["text", "email", "number", "date", "url", "textarea", "select"].includes(type)) {
    throw new Error(placeholders.edit.unknownEditor(type));
  }
  if (!["icons", "text"].includes(options.actionDisplay) ||
      !["left", "right"].includes(options.actionPosition)) {
    throw new Error(placeholders.edit.invalidActions);
  }

  function startEditing() {
    setDraft(value == null ? "" : String(value));
    setError(null);
    setEditing(true);
  }

  async function save(event) {
    event.preventDefault();
    if (savingRef.current) return;
    const nextValue = parseEditValue(draft, column);
    const validationError = validateEdit(nextValue, column, placeholders);
    if (validationError) {
      setError(validationError);
      return;
    }
    if (nextValue === value) {
      setEditing(false);
      return;
    }

    savingRef.current = true;
    setSaving(true);
    setError(null);
    try {
      await onSave(nextValue);
      setEditing(false);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : placeholders.edit.saveFailed);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  const inputProps = {
    ref: inputRef,
    "aria-label": label,
    "aria-invalid": Boolean(error),
    "aria-describedby": error ? errorId : undefined,
    value: draft,
    disabled: saving,
    onChange: (event) => setDraft(event.target.value),
  };

  return (
    <>
      {/* Keep the displayed value in flow so the table retains its dimensions. */}
      <button
        type="button"
        className={`${styles.cellButton}${editing ? ` ${styles.cellAnchor}` : ""}`}
        aria-label={editing ? undefined : label}
        aria-describedby={editing ? undefined : valueId}
        aria-hidden={editing || undefined}
        tabIndex={editing ? -1 : undefined}
        onClick={startEditing}
      >
        <span id={valueId}>{children}</span>
      </button>
      {editing && (
        <form
          className={styles.editor}
          data-action-position={options.actionPosition}
          data-action-display={options.actionDisplay}
          aria-busy={saving}
          onSubmit={save}
          noValidate
          onKeyDown={(event) => {
            if (event.key === "Escape" && !saving) {
              event.preventDefault();
              setEditing(false);
            }
          }}
        >
          {type === "select" ? (
            <select {...inputProps}>
              <option value="">{placeholders.edit.chooseOption}</option>
              {getColumnOptions(column).map((option) => (
                <option key={option} value={option}>{getOptionLabel(column, option)}</option>
              ))}
            </select>
          ) : type === "textarea" ? (
            <textarea {...inputProps} maxLength={column.editor.maxLength} />
          ) : (
            <input
              {...inputProps}
              type={type}
              min={column.min}
              max={column.max}
              step={type === "number" ? (column.editor.step ?? "any") : undefined}
              maxLength={column.editor.maxLength}
            />
          )}
          {error && <p id={errorId} role="alert" className={styles.editError}>{error}</p>}
          <div className={styles.editActions}>
            <button
              type="submit"
              className={styles.editAction}
              disabled={saving}
              aria-label={saving ? placeholders.edit.saving : placeholders.edit.save}
              title={saving ? placeholders.edit.saving : placeholders.edit.save}
            >
              {options.actionDisplay === "text" ? (saving ? placeholders.edit.saving : placeholders.edit.save) : (
                saving ? <SpinnerIcon className={styles.savingIcon} /> : <CheckIcon />
              )}
            </button>
            <button
              type="button"
              className={styles.editAction}
              disabled={saving}
              onClick={() => setEditing(false)}
              aria-label={placeholders.edit.cancel}
              title={placeholders.edit.cancel}
            >
              {options.actionDisplay === "text" ? placeholders.edit.cancel : (
                <CloseIcon />
              )}
            </button>
          </div>
        </form>
      )}
    </>
  );
}
