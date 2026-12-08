"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import { gridDesigns } from "../data/grid-config.js";
import { useMessages } from "../locales/use-messages.js";

const changeEvent = "datagrid-design";
const storageError = "__storage_error__";
const serverSnapshot = () => "";

function subscribe(callback) {
  window.addEventListener("storage", callback);
  window.addEventListener(changeEvent, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(changeEvent, callback);
  };
}

export function useGridDesign(defaultDesign, key, onDesignChange) {
  const placeholders = useMessages();
  const storageKey = onDesignChange ? null : `datagrid:design:${key ?? "default"}`;
  const [writeError, setWriteError] = useState(null);
  const read = useCallback(() => {
    if (!storageKey) return "";
    try {
      return sessionStorage.getItem(storageKey) ?? "";
    } catch {
      return storageError;
    }
  }, [storageKey]);
  const saved = useSyncExternalStore(subscribe, read, serverSnapshot);
  const valid = gridDesigns.includes(saved);
  const error = saved === storageError ? placeholders.designs.storageError
    : saved && !valid ? placeholders.designs.invalidStored : writeError;

  function change(design) {
    try {
      if (!gridDesigns.includes(design)) throw new Error(placeholders.designs.invalidStored);
      if (onDesignChange) onDesignChange(design);
      else {
        sessionStorage.setItem(storageKey, design);
        window.dispatchEvent(new Event(changeEvent));
      }
      setWriteError(null);
    } catch (cause) {
      setWriteError(cause instanceof Error ? cause.message : placeholders.designs.storageError);
    }
  }
  return { design: valid ? saved : defaultDesign, change, error };
}
