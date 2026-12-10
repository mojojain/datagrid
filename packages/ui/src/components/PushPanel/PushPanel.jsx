"use client";

import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CloseIcon } from "../Icons/Icons.jsx";
import { useMessages } from "../../locales/use-messages.js";
import { useLocale } from "@datagrid/core/i18n";
import { GridDirectionContext } from "../../theme/GridDesign.jsx";
import dialogStyles from "../Dialog/Dialog.module.css";
import styles from "./PushPanel.module.css";
import scrollbarStyles from "../ScrollArea/Scrollbar.module.css";
import { observeScrollActivity } from "../ScrollArea/scroll-activity.js";

const PanelContext = createContext(null);

export function PushPanelProvider({ children, variant = "workspace" }) {
  const [host, setHost] = useState(null);
  const [activeId, setActiveId] = useState(null);
  const [activeSize, setActiveSize] = useState("default");
  const active = useRef(null);
  const activate = useCallback((id, onClose, size) => {
    if (active.current && active.current.id !== id && active.current.onClose() === false) {
      onClose();
      return;
    }
    active.current = { id, onClose };
    setActiveId(id);
    setActiveSize(size);
    return () => {
      if (active.current?.id !== id) return;
      active.current = null;
      setActiveId(null);
      setActiveSize("default");
    };
  }, []);
  const value = useMemo(() => ({ host, setHost, activeId, activeSize, activate, variant }),
    [host, activeId, activeSize, activate, variant]);
  return <PanelContext.Provider value={value}>{children}</PanelContext.Provider>;
}

export function PushPanelOutlet({ className }) {
  const { setHost, activeId, activeSize, variant } = useContext(PanelContext);
  return <div ref={setHost} className={className} data-panel={variant}
    data-size={activeSize} data-open={Boolean(activeId)} />;
}

export default function PushPanel({ id: panelId, title, onClose, triggerRef, busy = false, size = "default", children }) {
  const placeholders = useMessages();
  const { locale, direction: localeDirection } = useLocale();
  const direction = useContext(GridDirectionContext) ?? localeDirection;
  const context = useContext(PanelContext);
  const activate = context?.activate;
  const host = context?.host;
  const id = useId();
  const isReady = !context || context.activeId === id;
  const isGrid = context?.variant === "grid";
  const ref = useRef(null);
  const close = useRef(onClose);
  const pending = useRef(busy);
  const setPanel = useCallback((element) => {
    ref.current = element;
    const cleanup = observeScrollActivity(element);
    return () => {
      cleanup?.();
      if (ref.current === element) ref.current = null;
    };
  }, []);

  useEffect(() => {
    close.current = onClose;
    pending.current = busy;
  }, [onClose, busy]);

  useLayoutEffect(() => activate?.(id, () => {
    if (pending.current) return false;
    close.current();
    return true;
  }, size), [activate, id, size]);

  useEffect(() => {
    const panel = ref.current;
    if (!panel || !isReady) return;
    const trigger = triggerRef?.current ?? document.activeElement;
    panel.focus({ preventScroll: isGrid });
    return () => {
      requestAnimationFrame(() => {
        if (!panel.isConnected && trigger instanceof HTMLElement && trigger.isConnected &&
            document.activeElement === document.body) trigger.focus({ preventScroll: isGrid });
      });
    };
  }, [host, isReady, isGrid, triggerRef]);

  const panel = (
    <section ref={setPanel} id={panelId} tabIndex={-1} aria-labelledby={`${id}-title`} aria-busy={busy || undefined}
      lang={locale} dir={direction}
      className={`${dialogStyles.dialog} ${styles.panel} ${scrollbarStyles.scrollArea}${context ? "" : ` ${styles.standalone}`}${isGrid ? ` ${styles.gridPanel}` : ""}`}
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
      <div ref={observeScrollActivity}
        className={`${dialogStyles.body} ${styles.body} ${scrollbarStyles.scrollArea}`}>{children}</div>
    </section>
  );
  // Standalone grids can use the same controls without an application shell.
  return context ? (host ? createPortal(panel, host) : null) : panel;
}
