"use client";

import { createContext, useContext, useMemo } from "react";
import { getLanguage, getMessages } from "../locales/index.js";

const LocaleContext = createContext({ locale: "en-US", language: "en", direction: "ltr" });

export function useLocale() {
  return useContext(LocaleContext);
}

export function useMessages(locale) {
  const inherited = useLocale();
  return getMessages(locale ?? inherited.locale);
}

export function LocaleProvider({ locale, direction, children }) {
  const inherited = useLocale();
  const requestedLocale = locale ?? inherited.locale;
  const value = useMemo(() => {
    let resolvedLocale;
    try {
      resolvedLocale = new Intl.Locale(requestedLocale).toString();
    } catch (error) {
      if (!(error instanceof RangeError || error instanceof TypeError)) throw error;
      console.warn("Invalid component locale. Using en-US.", error);
      resolvedLocale = "en-US";
    }
    const language = getLanguage(resolvedLocale);
    const validDirection = direction === "ltr" || direction === "rtl" ? direction : undefined;
    if (direction !== undefined && validDirection === undefined) {
      console.warn("Invalid component direction. Using the locale direction.");
    }
    return {
      locale: resolvedLocale,
      language,
      direction: validDirection ?? (resolvedLocale === inherited.locale ? inherited.direction : language === "ar" ? "rtl" : "ltr"),
    };
  }, [requestedLocale, direction, inherited.locale, inherited.direction]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}
