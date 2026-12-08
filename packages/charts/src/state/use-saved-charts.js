"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import { readChartDefinition } from "../data/chart-data.js";
import { useMessages } from "../locales/use-messages.js";

const eventName = "datagrid-chart-settings";
const empty = () => "";
const emptyRecord = () => ({ version: 1, overrides: [], removed: [] });
function subscribe(callback) {
  window.addEventListener("storage", callback);
  window.addEventListener(eventName, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(eventName, callback);
  };
}

export function useSavedCharts(config, inheritedKey) {
  const labels = useMessages().charts;
  const namespace = config.persistence.key ?? inheritedKey;
  const storageKey = config.persistence.enabled && namespace ? `datagrid:charts:v1:${namespace}` : null;
  const [memory, setMemory] = useState(emptyRecord);
  const [writeError, setWriteError] = useState(null);
  const read = useCallback(() => {
    if (!storageKey) return "";
    try { return localStorage.getItem(storageKey) ?? ""; } catch {
      return JSON.stringify({ storageError: true });
    }
  }, [storageKey]);
  const snapshot = useSyncExternalStore(subscribe, read, empty);
  let record = storageKey ? emptyRecord() : memory;
  let error = null;
  if (storageKey && snapshot) {
    try {
      const saved = JSON.parse(snapshot);
      if (saved?.storageError) throw new Error(labels.storageError);
      if (!saved || saved.version !== 1 || !Array.isArray(saved.overrides) || !Array.isArray(saved.removed) ||
          Object.keys(saved).some((key) => !["version", "overrides", "removed"].includes(key)) ||
          !saved.removed.every((id) => typeof id === "string" && id.trim()) ||
          new Set(saved.removed).size !== saved.removed.length) throw new RangeError(labels.invalidSaved);
      const overrides = saved.overrides.map((item) => readChartDefinition(item));
      if (new Set(overrides.map((item) => item.id)).size !== overrides.length) throw new RangeError(labels.invalidSaved);
      record = { version: 1, overrides, removed: saved.removed };
    } catch (failure) {
      if (!(failure instanceof Error)) throw failure;
      error = failure instanceof SyntaxError || failure instanceof RangeError ? labels.invalidSaved : failure.message;
    }
  }
  const overrides = new Map(record.overrides.map((item) => [item.id, item]));
  const configuredIds = new Set(config.items.map((item) => item.id));
  const items = [
    ...config.items.filter((item) => !record.removed.includes(item.id)).map((item) => overrides.get(item.id) ?? item),
    ...record.overrides.filter((item) => !configuredIds.has(item.id) && !record.removed.includes(item.id)),
  ];

  function commit(next, reset = false) {
    if (!storageKey) {
      setMemory(next);
      setWriteError(null);
      return;
    }
    try {
      if (reset) localStorage.removeItem(storageKey);
      else localStorage.setItem(storageKey, JSON.stringify(next));
      window.dispatchEvent(new Event(eventName));
      setWriteError(null);
    } catch (failure) {
      setWriteError({ key: storageKey, message: labels.storageError });
      throw new Error(labels.storageError, { cause: failure });
    }
  }

  return {
    items, error: writeError?.key === storageKey ? writeError.message : error, temporary: !storageKey,
    save(definition) {
      const item = readChartDefinition(definition);
      const exists = record.overrides.some((previous) => previous.id === item.id);
      commit({ ...record, removed: record.removed.filter((id) => id !== item.id),
        overrides: exists ? record.overrides.map((previous) => previous.id === item.id ? item : previous)
          : [...record.overrides, item] });
    },
    remove(id) {
      commit({ ...record, overrides: record.overrides.filter((item) => item.id !== id),
        removed: [...new Set([...record.removed, id])] });
    },
    reset() { commit(emptyRecord(), true); },
  };
}
