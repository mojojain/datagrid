"use client";

import { useRef } from "react";
import { useMessages } from "../../locales/use-messages.js";
import styles from "@datagrid/ui/styles/grid.css";

export default function ColumnResizeHandle({ column, width, onResize, limits, direction = "ltr" }) {
  const placeholders = useMessages();
  const drag = useRef(null);

  function resize(value) {
    onResize(Math.round(Math.min(limits.maxWidth, Math.max(limits.minWidth, value))), drag.current?.gesture);
  }

  function start(event) {
    if (event.button !== 0) return;
    event.preventDefault();
    drag.current = {
      x: event.clientX,
      width: event.currentTarget.closest("th").getBoundingClientRect().width,
      gesture: Symbol("column-resize"),
    };
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function move(event) {
    if (!drag.current) return;
    const { x, width: initialWidth } = drag.current;
    resize(initialWidth + (event.clientX - x) * (direction === "rtl" ? -1 : 1));
  }

  function finish() {
    drag.current = null;
  }

  function keyDown(event) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const currentWidth = event.currentTarget.closest("th").getBoundingClientRect().width;
    const values = {
      ArrowLeft: currentWidth + limits.widthStep * (direction === "rtl" ? 1 : -1),
      ArrowRight: currentWidth + limits.widthStep * (direction === "rtl" ? -1 : 1),
      Home: limits.minWidth,
      End: limits.maxWidth,
    };
    resize(values[event.key]);
  }

  return (
    <div
      role="separator"
      tabIndex={0}
      aria-label={placeholders.tools.resize(column.header)}
      aria-orientation="vertical"
      aria-valuemin={limits.minWidth}
      aria-valuemax={limits.maxWidth}
      aria-valuenow={width}
      className={styles.resizeHandle}
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={finish}
      onPointerCancel={finish}
      onLostPointerCapture={finish}
      onKeyDown={keyDown}
    />
  );
}
