"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import settings from "../schema/grid.js";
import { useMessages } from "../locales/use-messages.js";
import { aggregationChoices, defaultAggregation, isAggregationSelection } from "../data/column-aggregations.js";

const changeEvent = "datagrid-column-settings";
const serverSnapshot = () => "";

function clampWidth(width, limits) {
  return Math.min(limits.maxWidth, Math.max(limits.minWidth, width));
}

function subscribe(callback) {
  window.addEventListener("storage", callback);
  window.addEventListener(changeEvent, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(changeEvent, callback);
  };
}

export function useColumnSettings(columns, key, limits = settings.columnSettings) {
  const placeholders = useMessages();
  const storageKey = key ? `${limits.storagePrefix}${key}` : null;
  const [writeError, setWriteError] = useState(null);
  const [localSnapshot, setLocalSnapshot] = useState("");
  const read = useCallback(() => {
    if (!storageKey) return "";
    try {
      return localStorage.getItem(storageKey) ?? "";
    } catch {
      return JSON.stringify({ storageError: true });
    }
  }, [storageKey]);
  const storedSnapshot = useSyncExternalStore(subscribe, read, serverSnapshot);
  const snapshot = storageKey ? storedSnapshot : localSnapshot;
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
          (saved.pinned !== undefined && (!saved.pinned || typeof saved.pinned !== "object" || Array.isArray(saved.pinned) ||
            !Object.values(saved.pinned).every((side) => ["", "left", "right"].includes(side)))) ||
          (saved.aggregations !== undefined && (!saved.aggregations || typeof saved.aggregations !== "object" ||
            Array.isArray(saved.aggregations) || !Object.entries(saved.aggregations).every(([id, value]) => {
              const column = columns.find((item) => item.id === id);
              return isAggregationSelection(value) && (!column || aggregationChoices(column).includes(value));
            }))) ||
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
      column.id, clampWidth(saved?.widths[column.id] ?? column.width ?? limits.defaultWidth, limits),
    ])),
    pinned: Object.fromEntries(columns.map((column) => [
      column.id, saved?.pinned?.[column.id] ?? column.pinned ?? "",
    ])),
    aggregations: Object.fromEntries(columns.map((column) => [
      column.id,
      saved?.aggregations && Object.hasOwn(saved.aggregations, column.id)
        ? saved.aggregations[column.id] : defaultAggregation(column),
    ])),
  };
  const changedCount = columns.filter((column, index) =>
    preferences.hidden.includes(column.id) ||
    preferences.order[index] !== column.id ||
    preferences.widths[column.id] !== clampWidth(column.width ?? limits.defaultWidth, limits) ||
    preferences.pinned[column.id] !== (column.pinned ?? "") ||
    preferences.aggregations[column.id] !== defaultAggregation(column)).length;

  function update(next) {
    if (!storageKey) {
      setLocalSnapshot(JSON.stringify(next));
      setWriteError(null);
      return true;
    }
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      window.dispatchEvent(new Event(changeEvent));
      setWriteError(null);
      return true;
    } catch {
      setWriteError(placeholders.tools.storageError);
      return false;
    }
  }

  function reset() {
    if (!storageKey) {
      setLocalSnapshot("");
      setWriteError(null);
      return true;
    }
    try {
      localStorage.removeItem(storageKey);
      window.dispatchEvent(new Event(changeEvent));
      setWriteError(null);
      return true;
    } catch {
      setWriteError(placeholders.tools.storageError);
      return false;
    }
  }

  return {
    preferences, changedCount, update, reset, error: writeError ?? readError,
    orderedColumns: order.map((id) => columns.find((column) => column.id === id)),
  };
}
