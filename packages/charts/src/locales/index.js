import { getLanguage, getMessages as getCoreMessages } from "@datagrid/core/locales";
import en from "./en.js";
import ar from "./ar.js";
import de from "./de.js";

export function getMessages(locale) {
  return { ...getCoreMessages(locale), ...{ en, ar, de }[getLanguage(locale)] };
}
