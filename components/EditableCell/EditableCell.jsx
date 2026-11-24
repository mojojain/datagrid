"use client";

import { useEffect, useId, useRef, useState } from "react";
import { validateEdit } from "@/services/record-validation";
import placeholders from "@/config/placeholders";
import styles from "@/components/common/Grid.module.css";

export default function EditableCell({ value, column, onSave, options, children }) {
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
    const nextValue = draft.trim() === "" && column.nullable ? null
      : type === "number" && draft.trim() !== "" ? Number(draft) : draft;
    const validationError = validateEdit(nextValue, column);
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
              {column.editor.options.map((option) => (
                <option key={option} value={option}>{option}</option>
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
                <svg
                  aria-hidden="true"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={saving ? styles.savingIcon : undefined}
                >
                  <path d={saving ? "M20 12a8 8 0 1 1-8-8" : "m5 12 4 4L19 6"} />
                </svg>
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
                <svg
                  aria-hidden="true"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <path d="m6 6 12 12M6 18 18 6" />
                </svg>
              )}
            </button>
          </div>
        </form>
      )}
    </>
  );
}
