"use client";

import { useLocale } from "@datagrid/core/i18n";
import en from "./en.js";
import ar from "./ar.js";
import de from "./de.js";

export function useMessages() {
  const { language } = useLocale();
  return { en, ar, de }[language];
}
