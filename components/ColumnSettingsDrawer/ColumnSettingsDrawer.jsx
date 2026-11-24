"use client";

import { useState } from "react";
import placeholders from "@/config/placeholders";
import Drawer from "@/components/common/Drawer/Drawer";
import styles from "@/components/common/Drawer/Drawer.module.css";

export default function ColumnSettingsDrawer({ columns, preferences, allowReorder = true, onChange, onReset, onClose, error }) {
  const labels = placeholders.tools;
  const [dropTarget, setDropTarget] = useState(null);
  const visibleCount = columns.length - preferences.hidden.length;

  function move(id, target) {
    if (id === target || !preferences.order.includes(id)) return;
    const targetIndex = preferences.order.indexOf(target);
    const order = preferences.order.filter((item) => item !== id);
    order.splice(targetIndex, 0, id);
    onChange({ ...preferences, order });
  }

  return (
    <Drawer title={labels.columns} onClose={onClose}>
      <button type="button" onClick={onReset}>{labels.reset}</button>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <ul className={styles.list}>
        {columns.map((column, index) => {
          const hidden = preferences.hidden.includes(column.id);
          return (
            <li
              key={column.id}
              className={`${styles.item} ${allowReorder && dropTarget === column.id ? styles.dropTarget : ""}`}
              onDragOver={allowReorder ? (event) => {
                event.preventDefault();
                setDropTarget(column.id);
              } : undefined}
              onDrop={allowReorder ? (event) => {
                event.preventDefault();
                move(event.dataTransfer.getData("text/plain"), column.id);
                setDropTarget(null);
              } : undefined}
            >
              {allowReorder && (
                <button
                  type="button"
                  className={styles.handle}
                  draggable
                  aria-label={labels.drag(column.header)}
                  title={labels.reorderHint}
                  onDragStart={(event) => {
                    event.dataTransfer.effectAllowed = "move";
                    event.dataTransfer.setData("text/plain", column.id);
                  }}
                  onDragEnd={() => setDropTarget(null)}
                  onKeyDown={(event) => {
                    const direction = event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0;
                    if (!direction) return;
                    event.preventDefault();
                    const target = columns[index + direction];
                    if (target) move(column.id, target.id);
                  }}
                >
                  <svg aria-hidden="true" width="12" height="20" viewBox="0 0 12 20" fill="currentColor">
                    <path d="M2 1h2v2H2zM8 1h2v2H8zM2 6h2v2H2zM8 6h2v2H8zM2 11h2v2H2zM8 11h2v2H8zM2 16h2v2H2zM8 16h2v2H8z" />
                  </svg>
                </button>
              )}
                <label>
                  <input
                    type="checkbox"
                    aria-label={labels.show(column.header)}
                    checked={!hidden}
                    disabled={!hidden && visibleCount === 1}
                    onChange={() => onChange({
                      ...preferences,
                      hidden: hidden ? preferences.hidden.filter((id) => id !== column.id) : [...preferences.hidden, column.id],
                    })}
                  />
                  {column.header}
                </label>
            </li>
          );
        })}
      </ul>
    </Drawer>
  );
}
