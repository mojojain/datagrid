"use client";

import { useEffect, useId, useRef } from "react";
import placeholders from "@/config/placeholders";
import { CloseIcon } from "@/components/common/Icons/Icons";
import styles from "./Dialog.module.css";

export default function Dialog({ id: dialogId, title, onClose, busy = false, variant = "modal", children }) {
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
      className={`${styles.dialog}${variant === "drawer" ? ` ${styles.drawer}` : ""}`}
      aria-labelledby={id}
      aria-modal="true"
      onCancel={dismiss}
      onKeyDown={(event) => {
        if (event.key === "Escape") dismiss(event);
      }}
      onClick={(event) => {
        if (variant !== "modal" || event.target !== event.currentTarget) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right ||
            event.clientY < bounds.top || event.clientY > bounds.bottom) dismiss(event);
      }}
    >
      <header className={styles.header}>
        <h2 id={id}>{title}</h2>
        <button type="button" className={variant === "modal" ? styles.close : undefined}
          aria-label={placeholders.tools.close} onClick={onClose} disabled={busy}>
          {variant === "modal" ? <CloseIcon /> : placeholders.tools.close}
        </button>
      </header>
      <div className={styles.body}>{children}</div>
    </dialog>
  );
}
