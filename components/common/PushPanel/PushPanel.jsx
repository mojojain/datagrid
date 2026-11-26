"use client";

import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CloseIcon } from "@/components/common/Icons/Icons";
import placeholders from "@/config/placeholders";
import dialogStyles from "@/components/common/Dialog/Dialog.module.css";
import styles from "./PushPanel.module.css";

const PanelContext = createContext(null);

export function PushPanelProvider({ children, variant = "workspace" }) {
  const [host, setHost] = useState(null);
  const [activeId, setActiveId] = useState(null);
  const active = useRef(null);
  const activate = useCallback((id, onClose) => {
    if (active.current && active.current.id !== id && active.current.onClose() === false) {
      onClose();
      return;
    }
    active.current = { id, onClose };
    setActiveId(id);
    return () => {
      if (active.current?.id !== id) return;
      active.current = null;
      setActiveId(null);
    };
  }, []);
  const value = useMemo(() => ({ host, setHost, activeId, activate, variant }), [host, activeId, activate, variant]);
  return <PanelContext.Provider value={value}>{children}</PanelContext.Provider>;
}

export function PushPanelOutlet({ className }) {
  const { setHost, activeId } = useContext(PanelContext);
  return <div ref={setHost} className={className} data-open={Boolean(activeId)} />;
}

export default function PushPanel({ title, onClose, busy = false, children }) {
  const context = useContext(PanelContext);
  const activate = context?.activate;
  const host = context?.host;
  const id = useId();
  const ref = useRef(null);
  const close = useRef(onClose);
  const pending = useRef(busy);

  useEffect(() => {
    close.current = onClose;
    pending.current = busy;
  }, [onClose, busy]);

  useEffect(() => activate?.(id, () => {
    if (pending.current) return false;
    close.current();
    return true;
  }), [activate, id]);

  useEffect(() => {
    const panel = ref.current;
    if (!panel) return;
    const trigger = document.activeElement;
    panel.focus();
    return () => {
      requestAnimationFrame(() => {
        if (!panel.isConnected && trigger instanceof HTMLElement && trigger.isConnected &&
            document.activeElement === document.body) trigger.focus();
      });
    };
  }, [host]);

  const panel = (
    <section ref={ref} tabIndex={-1} aria-labelledby={`${id}-title`} aria-busy={busy || undefined}
      className={`${dialogStyles.dialog} ${styles.panel}${context ? "" : ` ${styles.standalone}`}${context?.variant === "grid" ? ` ${styles.gridPanel}` : ""}`}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !event.defaultPrevented) {
          event.preventDefault();
          event.stopPropagation();
          if (!busy) onClose();
        }
      }}>
      <header className={dialogStyles.header}>
        <h2 id={`${id}-title`}>{title}</h2>
        <button type="button" className={dialogStyles.close} aria-label={placeholders.tools.close}
          onClick={onClose} disabled={busy}>
          <CloseIcon />
        </button>
      </header>
      <div className={`${dialogStyles.body} ${styles.body}`}>{children}</div>
    </section>
  );
  // Standalone grids can use the same controls without an application shell.
  return context ? (host ? createPortal(panel, host) : null) : panel;
}
