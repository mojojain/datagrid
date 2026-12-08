"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { MoonIcon, SunIcon } from "@datagrid/ui/icons";
import placeholders from "@/configs/placeholders";
import styles from "./AppShell.module.css";

const storageKey = "datagrid:color-mode";
const systemQuery = "(prefers-color-scheme: dark)";

function subscribe(notify) {
  const media = window.matchMedia?.(systemQuery);
  media?.addEventListener("change", notify);
  window.addEventListener("storage", notify);
  window.addEventListener(storageKey, notify);
  return () => {
    media?.removeEventListener("change", notify);
    window.removeEventListener("storage", notify);
    window.removeEventListener(storageKey, notify);
  };
}

function readMode() {
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved === "dark" || saved === "light") return saved;
  } catch (error) {
    console.warn("Could not read the saved color mode.", error);
  }
  return window.matchMedia?.(systemQuery).matches ? "dark" : "light";
}

export default function ThemeToggle() {
  const savedOrSystem = useSyncExternalStore(subscribe, readMode, () => null);
  const [temporaryMode, setTemporaryMode] = useState(null);
  const mode = temporaryMode ?? savedOrSystem;
  const dark = mode === "dark";
  const label = placeholders.app.darkMode;

  useEffect(() => {
    if (!mode) return;
    const root = document.documentElement;
    root.dataset.colorMode = mode;
    return () => { delete root.dataset.colorMode; };
  }, [mode]);

  function toggle() {
    const next = dark ? "light" : "dark";
    try {
      localStorage.setItem(storageKey, next);
      setTemporaryMode(null);
      window.dispatchEvent(new Event(storageKey));
    } catch (error) {
      console.warn("Could not save the color mode.", error);
      setTemporaryMode(next);
    }
  }

  return (
    <button type="button" className={styles.themeButton} role="switch" aria-label={label}
      aria-checked={dark} title={label} onClick={toggle}>
      {dark ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}
