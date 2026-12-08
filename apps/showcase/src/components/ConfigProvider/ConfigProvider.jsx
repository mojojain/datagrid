"use client";

import { createContext, useContext, useState, useSyncExternalStore } from "react";
import { gridConfig as defaults } from "@datagrid/data-grid/config";
import placeholders from "@/configs/placeholders";
import { validateSessionConfig } from "@/lib/session-config";

const ConfigContext = createContext(null);
const storageKey = "datagrid:session-config:v1";
const serverSnapshot = () => defaults;
const noError = () => null;

function createConfigStore() {
  let settings = defaults;
  let initialized = false;
  let error = null;
  const listeners = new Set();
  function notify() {
    listeners.forEach((listener) => listener());
  }
  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot() {
      if (!initialized) {
        initialized = true;
        try {
          const saved = sessionStorage.getItem(storageKey);
          if (saved) settings = validateSessionConfig(JSON.parse(saved));
        } catch (cause) {
          error = placeholders.configs.restoreError(cause.message);
        }
      }
      return settings;
    },
    getError: () => error,
    update(next) {
      validateSessionConfig(next);
      sessionStorage.setItem(storageKey, JSON.stringify(next));
      settings = next;
      error = null;
      notify();
    },
    reset() {
      sessionStorage.removeItem(storageKey);
      settings = defaults;
      error = null;
      notify();
      return defaults;
    },
  };
}

export function useConfig() {
  const context = useContext(ConfigContext);
  if (!context) throw new Error(placeholders.configs.missingProvider);
  return context;
}

export default function ConfigProvider({ children }) {
  const [store] = useState(createConfigStore);
  const settings = useSyncExternalStore(store.subscribe, store.getSnapshot, serverSnapshot);
  const error = useSyncExternalStore(store.subscribe, store.getError, noError);
  return (
    <ConfigContext.Provider value={{ settings, error, update: store.update, reset: store.reset }}>
      {children}
    </ConfigContext.Provider>
  );
}
