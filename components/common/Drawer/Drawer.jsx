"use client";

import { useEffect, useId, useRef } from "react";
import placeholders from "@/config/placeholders";
import styles from "./Drawer.module.css";

export default function Drawer({ title, onClose, busy = false, children }) {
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
      className={styles.drawer}
      aria-labelledby={id}
      onCancel={dismiss}
      onKeyDown={(event) => {
        if (event.key === "Escape") dismiss(event);
      }}
    >
      <header className={styles.header}>
        <h2 id={id}>{title}</h2>
        <button type="button" onClick={onClose} disabled={busy}>{placeholders.tools.close}</button>
      </header>
      <div className={styles.body}>{children}</div>
    </dialog>
  );
}
