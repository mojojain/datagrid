import { getLanguage } from "@datagrid/core/locales";
import en from "./en.js";
import ar from "./ar.js";
import de from "./de.js";

export function getMessages(locale) {
  return { en, ar, de }[getLanguage(locale)];
}
