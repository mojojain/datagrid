"use client";

import { useId, useRef, useState } from "react";
import PushPanel from "@/components/common/PushPanel/PushPanel";
import { validateNewValues } from "@/services/record-validation";
import { getColumnOptions } from "@/lib/column-options";
import placeholders from "@/config/placeholders";
import styles from "@/components/common/Dialog/Dialog.module.css";

export default function AddRecordDrawer({ config, columns, onCreate, onClose }) {
  const [draft, setDraft] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const pending = useRef(false);
  const id = useId();
  const fields = columns.filter((column) => column.field !== config.rowId);

  async function submit(event) {
    event.preventDefault();
    if (pending.current) return;
    const values = Object.fromEntries(fields.map((column) => {
      const value = draft[column.field] ?? "";
      return [column.field, value.trim() === "" && column.nullable ? null
        : column.type === "number" && value.trim() !== "" ? Number(value) : value];
    }));
    const validationError = validateNewValues(values, config);
    if (validationError) {
      setError(validationError);
      return;
    }
    pending.current = true;
    setBusy(true);
    setError(null);
    try {
      await onCreate(values);
      onClose();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : placeholders.create.failed);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <PushPanel title={placeholders.templates[config.labelKey].add} onClose={onClose} busy={busy}>
      <form className={styles.form} onSubmit={submit} noValidate>
        {fields.map((column) => {
          const type = column.editor?.type ?? (column.type === "number" || column.type === "date" ? column.type : "text");
          const options = getColumnOptions(column);
          const inputProps = {
            id: `${id}-${column.id}`,
            value: draft[column.field] ?? "",
            disabled: busy,
            required: !column.nullable,
            onChange: (event) => setDraft({ ...draft, [column.field]: event.target.value }),
          };
          return (
            <label key={column.id} htmlFor={inputProps.id}>
              {column.header}
              {options ? (
                <select {...inputProps}>
                  <option value="">{placeholders.edit.chooseOption}</option>
                  {options.map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
              ) : type === "textarea" ? (
                <textarea {...inputProps} maxLength={column.editor?.maxLength} />
              ) : (
                <input {...inputProps} type={type} min={column.min} max={column.max} step="any" maxLength={column.editor?.maxLength} />
              )}
            </label>
          );
        })}
        {error && <p role="alert">{error}</p>}
        <button type="submit" disabled={busy}>{busy ? placeholders.create.saving : placeholders.create.submit}</button>
      </form>
    </PushPanel>
  );
}
