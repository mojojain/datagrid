"use client";

import { useEffect, useMemo, useReducer, useState, useSyncExternalStore } from "react";
import { gridReducer } from "@/state/grid-state";
import { restoreGridPreferences, serializeGridPreferences } from "@/state/grid-preferences";
import settings from "@/config/grid.json";
import placeholders from "@/config/placeholders";

const subscribe = () => () => {};
const emptySnapshot = () => "";
const clientSnapshot = () => true;
const serverSnapshot = () => false;
const noError = () => null;

function createStorageSession(storageKey) {
  let snapshot;
  let error = null;
  const listeners = new Set();
  function report(next) {
    if (error === next) return;
    error = next;
    listeners.forEach((listener) => listener());
  }
  return {
    readInitialSnapshot() {
      // Read once per mount so our own writes cannot reset live reducer state.
      if (snapshot === undefined) {
        try {
          snapshot = storageKey ? localStorage.getItem(storageKey) ?? "" : "";
        } catch {
          snapshot = JSON.stringify({ storageError: true });
        }
      }
      return snapshot;
    },
    getError: () => error,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    save(serialized) {
      try {
        localStorage.setItem(storageKey, serialized);
        report(null);
      } catch {
        report(placeholders.persistence.writeError);
      }
    },
    remove() {
      try {
        localStorage.removeItem(storageKey);
        report(null);
      } catch {
        report(placeholders.persistence.writeError);
      }
    },
  };
}

export function useGridState(columns, key, initialPageSize, pageSizes, persistPage = true) {
  const storageKey = key ? `${settings.persistence.storagePrefix}${key}` : null;
  const session = useMemo(() => createStorageSession(storageKey), [storageKey]);
  const snapshot = useSyncExternalStore(subscribe, session.readInitialSnapshot, emptySnapshot);
  const hydrated = useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
  const writeError = useSyncExternalStore(session.subscribe, session.getError, noError);
  const source = useMemo(() => ({ storageKey, snapshot }), [storageKey, snapshot]);
  const restored = restoreGridPreferences(snapshot, columns, pageSizes, initialPageSize);
  const restoredState = persistPage ? restored.state : { ...restored.state, page: 1 };
  const [state, dispatch] = useReducer(gridReducer, restoredState);
  const [restoredSource, setRestoredSource] = useState(source);
  const [dismissedSource, setDismissedSource] = useState(null);

  if (source !== restoredSource) {
    setRestoredSource(source);
    dispatch({ type: "restore", state: restoredState });
  }

  const serialized = serializeGridPreferences(persistPage ? state : { ...state, page: 1 });
  useEffect(() => {
    if (!storageKey || !hydrated) return;
    session.save(serialized);
  }, [storageKey, serialized, hydrated, session]);

  function reset() {
    dispatch({ type: "reset", pageSize: initialPageSize });
    setDismissedSource(source);
    if (storageKey) session.remove();
  }

  return { state, dispatch, reset, error: writeError ?? (dismissedSource === source ? null : restored.error) };
}
