import en from "./en.js";
import ar from "./ar.js";
import de from "./de.js";

export function getLanguage(locale = "en-US") {
  const language = typeof locale === "string" ? locale.split("-")[0].toLowerCase() : "en";
  return language === "ar" || language === "de" ? language : "en";
}

export function getMessages(locale) {
  return { en, ar, de }[getLanguage(locale)];
}
