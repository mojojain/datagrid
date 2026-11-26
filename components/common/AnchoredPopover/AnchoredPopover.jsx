"use client";

import { useContext, useLayoutEffect, useRef } from "react";
import { GridDesignContext } from "@/components/common/GridDesign/GridDesign";
import designStyles from "@/components/common/GridDesign/GridDesign.module.css";
import { createPortal } from "react-dom";
import styles from "@/components/common/Grid.module.css";

export default function AnchoredPopover({ id, label, triggerRef, onClose, align = "start", className = "", children }) {
  const ref = useRef(null);
  const design = useContext(GridDesignContext);

  useLayoutEffect(() => {
    const popup = ref.current;
    const button = triggerRef.current;

    function position() {
      const anchor = button.getBoundingClientRect();
      const below = Math.max(0, window.innerHeight - anchor.bottom - 16);
      const above = Math.max(0, anchor.top - 16);
      const placeBelow = popup.scrollHeight <= below || below >= above;
      popup.style.maxHeight = `${placeBelow ? below : above}px`;
      const bounds = popup.getBoundingClientRect();
      const left = align === "end" ? anchor.right - bounds.width : anchor.left;
      popup.style.left = `${Math.max(8, Math.min(left, window.innerWidth - bounds.width - 8))}px`;
      popup.style.top = `${Math.max(8, placeBelow ? anchor.bottom + 8 : anchor.top - bounds.height - 8)}px`;
    }

    function outside(event) {
      if (!button.contains(event.target) && !popup.contains(event.target)) onClose();
    }

    position();
    (popup.querySelector("input, select, textarea") ?? popup.querySelector("button"))?.focus({ preventScroll: true });
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(position);
    observer?.observe(popup);
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
    document.addEventListener("pointerdown", outside);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
      document.removeEventListener("pointerdown", outside);
    };
  }, [triggerRef, onClose, align]);

  return createPortal(
    <div ref={ref} id={id} role="dialog" aria-label={label} data-design={design}
      className={`${designStyles.design} ${styles.filterPopover} ${className}`}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !event.defaultPrevented) {
          event.preventDefault();
          event.stopPropagation();
          onClose();
          triggerRef.current.focus({ preventScroll: true });
        }
      }}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget) &&
            !triggerRef.current.contains(event.relatedTarget)) onClose();
      }}>
      {children}
    </div>,
    document.body,
  );
}
