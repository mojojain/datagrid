"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import settings from "@/config/grid.json";
import placeholders from "@/config/placeholders";

const changeEvent = "datagrid-column-settings";
const serverSnapshot = () => "";

function subscribe(callback) {
  window.addEventListener("storage", callback);
  window.addEventListener(changeEvent, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(changeEvent, callback);
  };
}

export function useColumnSettings(columns, key) {
  const limits = settings.columnSettings;
  const storageKey = key ? `${limits.storagePrefix}${key}` : null;
  const [writeError, setWriteError] = useState(null);
  const read = useCallback(() => {
    if (!storageKey) return "";
    try {
      return localStorage.getItem(storageKey) ?? "";
    } catch {
      return JSON.stringify({ storageError: true });
    }
  }, [storageKey]);
  const snapshot = useSyncExternalStore(subscribe, read, serverSnapshot);
  let saved;
  let readError = null;
  try {
    if (snapshot) {
      saved = JSON.parse(snapshot);
      if (saved?.storageError) throw new Error(placeholders.tools.storageError);
      const validIds = (ids) => Array.isArray(ids) && ids.every((id) => typeof id === "string") &&
        new Set(ids).size === ids.length;
      if (!saved || !validIds(saved.order) || !validIds(saved.hidden) ||
          !saved.widths || typeof saved.widths !== "object" || Array.isArray(saved.widths) ||
          !Object.values(saved.widths).every((width) => Number.isFinite(width) && width > 0 && width <= limits.maxWidth) ||
          columns.every((column) => saved.hidden.includes(column.id))) {
        throw new Error(placeholders.tools.invalidSettings);
      }
    }
  } catch (error) {
    readError = error instanceof SyntaxError ? placeholders.tools.invalidSettings : error.message;
    saved = null;
  }
  const ids = columns.map((column) => column.id);
  const order = [...(saved?.order ?? []).filter((id) => ids.includes(id))];
  for (const id of ids) if (!order.includes(id)) order.push(id);
  const preferences = {
    order,
    hidden: (saved?.hidden ?? []).filter((id) => ids.includes(id)),
    widths: Object.fromEntries(columns.map((column) => [
      column.id, Math.min(limits.maxWidth, Math.max(limits.minWidth,
        saved?.widths[column.id] ?? column.width ?? limits.defaultWidth)),
    ])),
  };

  function update(next) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      window.dispatchEvent(new Event(changeEvent));
      setWriteError(null);
    } catch {
      setWriteError(placeholders.tools.storageError);
    }
  }

  function reset() {
    try {
      localStorage.removeItem(storageKey);
      window.dispatchEvent(new Event(changeEvent));
      setWriteError(null);
    } catch {
      setWriteError(placeholders.tools.storageError);
    }
  }

  return {
    preferences, update, reset, error: writeError ?? readError,
    orderedColumns: order.map((id) => columns.find((column) => column.id === id)),
  };
}
