"use client";

import { useId, useRef, useState } from "react";
import { validateNewValues } from "@datagrid/core/validation";
import { getColumnOptions, isDetailColumn } from "@datagrid/core/column-options";
import { LocaleProvider, useLocale, useMessages } from "@datagrid/core/i18n";
import styles from "@datagrid/ui/styles/dialog.css";

export default function DynamicForm(props) {
  return (
    <LocaleProvider locale={props.locale ?? props.config.formatting?.locale}>
      <FormFields {...props} />
    </LocaleProvider>
  );
}

function FormFields({ config, columns = config.columns, onCreate, onSuccess }) {
  const placeholders = useMessages();
  const { locale, direction } = useLocale();
  const [draft, setDraft] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const pending = useRef(false);
  const id = useId();
  const fields = columns.filter((column) => !isDetailColumn(column) && column.field !== config.rowId);

  async function submit(event) {
    event.preventDefault();
    if (pending.current) return;
    const values = Object.fromEntries(fields.flatMap((column) => {
      const value = draft[column.field] ?? "";
      if (!value.trim() && column.required !== true) return [];
      return [[column.field, value.trim() === "" && column.nullable ? null
        : column.type === "number" && value.trim() !== "" ? Number(value) : value]];
    }));
    const validationError = validateNewValues(values, { ...config, columns }, placeholders);
    if (validationError) {
      setError(validationError);
      return;
    }
    pending.current = true;
    setBusy(true);
    setError(null);
    try {
      await onCreate(values);
      onSuccess?.();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : placeholders.create.failed);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
      <form className={styles.form} onSubmit={submit} noValidate lang={locale} dir={direction}>
        {fields.map((column) => {
          const type = column.editor?.type ?? (column.type === "number" || column.type === "date" ? column.type : "text");
          const options = getColumnOptions(column);
          const inputProps = {
            id: `${id}-${column.id}`,
            value: draft[column.field] ?? "",
            disabled: busy,
            required: column.required === true,
            onChange: (event) => setDraft({ ...draft, [column.field]: event.target.value }),
          };
          return (
            <label key={column.id} htmlFor={inputProps.id}>
              <span>
                {column.header ?? column.id}
                {column.required === true && <span className={styles.requiredMarker} aria-hidden="true">*</span>}
              </span>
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
  );
}
