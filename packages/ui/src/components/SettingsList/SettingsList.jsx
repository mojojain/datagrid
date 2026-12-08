"use client";

import { useState } from "react";
import { DragHandleIcon } from "../Icons/Icons.jsx";
import { useMessages } from "../../locales/use-messages.js";
import styles from "../Dialog/Dialog.module.css";

export default function SettingsList({
  items, onToggle, onReorder, allowReorder = true, reorderableIds,
  dragLabel: customDragLabel, reorderHint: customReorderHint,
}) {
  const messages = useMessages();
  const dragLabel = customDragLabel ?? messages.tools.drag;
  const reorderHint = customReorderHint ?? messages.tools.reorderHint;
  const [dropTarget, setDropTarget] = useState(null);
  const ids = items.map((item) => item.id);
  const reorderable = reorderableIds ?? ids;
  const canReorder = (id) => allowReorder && reorderable.length > 1 && reorderable.includes(id);

  function move(id, target) {
    if (id === target || !canReorder(id) || !canReorder(target) || !ids.includes(id) || !ids.includes(target)) return;
    const targetIndex = ids.indexOf(target);
    const order = ids.filter((value) => value !== id);
    order.splice(targetIndex, 0, id);
    onReorder(order);
  }

  return (
    <ul className={styles.list}>
      {items.map((item) => {
        const enabled = canReorder(item.id);
        return (
          <li key={item.id}
            className={`${styles.item} ${styles.columnSetting}${dropTarget === item.id ? ` ${styles.dropTarget}` : ""}`}
            onDragOver={enabled ? (event) => {
              event.preventDefault();
              setDropTarget(item.id);
            } : undefined}
            onDrop={enabled ? (event) => {
              event.preventDefault();
              move(event.dataTransfer.getData("text/plain"), item.id);
              setDropTarget(null);
            } : undefined}>
            {allowReorder && (
              <button type="button" className={styles.handle} draggable={enabled} disabled={!enabled}
                aria-label={dragLabel(item.name)} title={reorderHint}
                onDragStart={enabled ? (event) => {
                  event.dataTransfer.effectAllowed = "move";
                  event.dataTransfer.setData("text/plain", item.id);
                } : undefined}
                onDragEnd={() => setDropTarget(null)}
                onKeyDown={(event) => {
                  const direction = event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0;
                  if (!direction || !enabled) return;
                  event.preventDefault();
                  const ordered = ids.filter((id) => reorderable.includes(id));
                  const target = ordered[ordered.indexOf(item.id) + direction];
                  if (target !== undefined) move(item.id, target);
                }}>
                <DragHandleIcon />
              </button>
            )}
            <label>
              <input type="checkbox" aria-label={item.toggleLabel} checked={item.checked} disabled={item.disabled}
                onChange={item.disabled ? undefined : (event) => onToggle(item.id, event.target.checked)} />
              <span className={styles.columnName} title={item.name}>{item.name}</span>
            </label>
            {item.detail}
            {item.actions}
          </li>
        );
      })}
    </ul>
  );
}
