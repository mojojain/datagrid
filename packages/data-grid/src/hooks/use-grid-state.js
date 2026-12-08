"use client";

import { useCallback, useEffect, useMemo, useReducer, useState, useSyncExternalStore } from "react";
import { gridReducer } from "../state/grid-state.js";
import { restoreGridPreferences, serializeGridPreferences } from "../state/grid-preferences.js";
import { getGridUrlParams, readGridUrl, writeGridUrl } from "../state/grid-url.js";
import settings from "../schema/grid.js";
import { useMessages } from "../locales/use-messages.js";

const subscribe = () => () => {};
const emptySnapshot = () => "";
const clientSnapshot = () => true;
const serverSnapshot = () => false;
const noError = () => null;

// Capture the initial URL and storage snapshots once so our writes do not reset live state.
function createPreferenceSession(storageKey, prefix, legacyKey) {
  let snapshot;
  let urlSnapshot;
  let ownsUrlParams = false;
  const errors = { storage: null, url: null };
  const listeners = new Set();
  const getError = () => errors.storage ?? errors.url;
  function report(next, source = "storage") {
    const previous = getError();
    errors[source] = next;
    if (getError() === previous) return;
    listeners.forEach((listener) => listener());
  }
  return {
    readInitialSnapshot() {
      if (snapshot === undefined) {
        try {
          snapshot = storageKey ? localStorage.getItem(storageKey) ?? "" : "";
        } catch {
          snapshot = JSON.stringify({ storageError: true });
        }
      }
      return snapshot;
    },
    readInitialUrl(enabled) {
      urlSnapshot ??= enabled
        ? getGridUrlParams(new URLSearchParams(window.location.search), prefix, legacyKey).toString() : "";
      return urlSnapshot;
    },
    getError,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    save(serialized) {
      try {
        localStorage.setItem(storageKey, serialized);
        report(null);
      } catch {
        report("writeError");
      }
    },
    remove() {
      try {
        localStorage.removeItem(storageKey);
        report(null);
      } catch {
        report("writeError");
      }
    },
    syncAddressBar(enabled, query) {
      // Disabling a live preview removes only this grid's parameters.
      if (!enabled && !ownsUrlParams) {
        report(null, "url");
        return;
      }
      try {
        const url = new URL(window.location.href);
        const current = getGridUrlParams(url.searchParams, prefix, legacyKey);
        if (current.toString() !== query) {
          for (const key of current.keys()) url.searchParams.delete(key);
          for (const [key, value] of new URLSearchParams(query)) url.searchParams.append(key, value);
          window.history.replaceState(null, "", url);
        }
        ownsUrlParams = enabled;
        report(null, "url");
      } catch {
        report("urlWriteError", "url");
      }
    },
  };
}

// Restore a shared link or saved preferences, then mirror changes from the live reducer.
export function useGridState(columns, key, initialPageSize, pageSizes, {
  persistPage = true, syncUrl = false, urlPrefix = key, shareAdvancedFilters = true,
  persistence = settings.persistence, filtering = settings.filtering,
} = {}) {
  const placeholders = useMessages();
  const { storagePrefix, version } = persistence;
  const { defaultMatch } = filtering;
  const storageKey = key ? `${storagePrefix}${key}` : null;
  const prefix = urlPrefix ? `${urlPrefix}.` : "";
  const legacyKey = key ? `grid.${key}` : "grid";
  const session = useMemo(() => createPreferenceSession(storageKey, prefix, legacyKey), [storageKey, prefix, legacyKey]);
  const snapshot = useSyncExternalStore(subscribe, session.readInitialSnapshot, emptySnapshot);
  const readInitialUrl = useCallback(() => session.readInitialUrl(syncUrl), [session, syncUrl]);
  const urlSnapshot = useSyncExternalStore(subscribe, readInitialUrl, emptySnapshot);
  const hydrated = useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
  const writeErrorKey = useSyncExternalStore(session.subscribe, session.getError, noError);
  const writeError = writeErrorKey ? placeholders.persistence[writeErrorKey] : null;
  const source = useMemo(() => ({ storageKey, snapshot, urlSnapshot }), [storageKey, snapshot, urlSnapshot]);
  const restoreOptions = { version, filtering, messages: placeholders.persistence };
  const linked = urlSnapshot
    ? restoreGridPreferences(readGridUrl(urlSnapshot, prefix, legacyKey, initialPageSize, defaultMatch, version),
      columns, pageSizes, initialPageSize, restoreOptions)
    : null;
  const restored = linked && !linked.error
    ? linked : restoreGridPreferences(snapshot, columns, pageSizes, initialPageSize, restoreOptions);
  const restoredState = persistPage ? restored.state : { ...restored.state, page: 1 };
  const [state, dispatch] = useReducer((current, action) => gridReducer(current, action, defaultMatch), restoredState);
  const [restoredSource, setRestoredSource] = useState(source);
  const [dismissedSource, setDismissedSource] = useState(null);

  if (source !== restoredSource) {
    setRestoredSource(source);
    dispatch({ type: "restore", state: restoredState });
  }

  // Search mode is configuration, not a saved or shared view preference.
  const preferences = { ...state, ...(persistPage ? {} : { page: 1 }), searchMode: undefined };
  const serialized = serializeGridPreferences(preferences, version);
  const query = syncUrl
    ? writeGridUrl(shareAdvancedFilters ? preferences : { ...preferences, conditions: [] }, prefix, initialPageSize, defaultMatch)
    : "";
  useEffect(() => {
    if (!storageKey || !hydrated) return;
    session.save(serialized);
  }, [storageKey, serialized, hydrated, session]);
  useEffect(() => {
    if (hydrated) session.syncAddressBar(syncUrl, query);
  }, [syncUrl, query, hydrated, session]);

  function reset() {
    dispatch({ type: "reset", pageSize: initialPageSize });
    setDismissedSource(source);
    if (storageKey) session.remove();
  }

  const restoreError = syncUrl && linked?.error ? placeholders.persistence.invalidUrl : restored.error;
  return { state, dispatch, reset, error: writeError ?? (dismissedSource === source ? null : restoreError) };
}
