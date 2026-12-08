"use client";

import { useLocale } from "@datagrid/core/i18n";
import { getMessages } from "./index.js";

export function useMessages(locale) {
  const inherited = useLocale();
  return getMessages(locale ?? inherited.locale);
}
