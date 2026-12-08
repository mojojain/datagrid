"use client";

import { useId, useState } from "react";
import { useMessages } from "../../locales/use-messages.js";
import gridStyles from "@datagrid/ui/styles/grid.css";
import styles from "./GoToPage.module.css";

export default function GoToPage({ page, pageCount, disabled, onGo }) {
  const placeholders = useMessages();
  const id = useId();
  const [value, setValue] = useState(String(page));
  const [error, setError] = useState(null);

  function submit(event) {
    event.preventDefault();
    const target = Number(value);
    if (!Number.isSafeInteger(target) || target < 1 || target > pageCount) {
      setError(placeholders.grid.invalidGoToPage(pageCount));
      return;
    }
    setError(null);
    onGo(target);
  }

  return (
    <form className={styles.form} aria-label={placeholders.grid.goToPage} onSubmit={submit} noValidate>
      <label htmlFor={id}>{placeholders.grid.goToPage}</label>
      <input id={id} className={styles.input} type="number" inputMode="numeric"
        min={1} max={pageCount} step={1} required disabled={disabled} value={value}
        aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined}
        onChange={(event) => {
          setValue(event.target.value);
          setError(null);
        }} />
      <button type="submit" className={gridStyles.button} disabled={disabled}>{placeholders.grid.go}</button>
      {error && <p id={`${id}-error`} className={styles.error} role="alert">{error}</p>}
    </form>
  );
}
