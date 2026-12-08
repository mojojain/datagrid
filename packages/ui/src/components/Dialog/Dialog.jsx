"use client";

import { useContext, useEffect, useId, useRef } from "react";
import { useMessages } from "../../locales/use-messages.js";
import { useLocale } from "@datagrid/core/i18n";
import { GridDirectionContext } from "../../theme/GridDesign.jsx";
import { CloseIcon } from "../Icons/Icons.jsx";
import styles from "./Dialog.module.css";

export default function Dialog({ id: dialogId, title, onClose, busy = false, variant = "modal", children }) {
  const placeholders = useMessages();
  const { locale, direction: localeDirection } = useLocale();
  const direction = useContext(GridDirectionContext) ?? localeDirection;
  const ref = useRef(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  function dismiss(event) {
    event.preventDefault();
    if (!busy) onClose();
  }

  return (
    <dialog
      ref={ref}
      id={dialogId}
      className={`${styles.dialog}${variant === "drawer" ? ` ${styles.drawer}` : variant === "grid" ? ` ${styles.grid}` : ""}`}
      aria-labelledby={id}
      aria-modal="true"
      lang={locale}
      dir={direction}
      onCancel={dismiss}
      onKeyDown={(event) => {
        if (event.key === "Escape") dismiss(event);
      }}
      onClick={(event) => {
        if (variant === "drawer" || event.target !== event.currentTarget) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right ||
            event.clientY < bounds.top || event.clientY > bounds.bottom) dismiss(event);
      }}
    >
      <header className={styles.header}>
        <h2 id={id}>{title}</h2>
        <button type="button" className={variant === "drawer" ? undefined : styles.close}
          aria-label={placeholders.tools.close} onClick={onClose} disabled={busy}>
          {variant === "drawer" ? placeholders.tools.close : <CloseIcon />}
        </button>
      </header>
      <div className={styles.body}>{children}</div>
    </dialog>
  );
}
