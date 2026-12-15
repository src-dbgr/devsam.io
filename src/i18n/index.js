// Site-wide language support, prepared for later use across the whole site.
// Today only the OAuth Flow Lab switches language; it wraps itself in a
// LocaleProvider. To switch the whole site later, wrap the app in
// <LocaleProvider> in pages/_app.js: nested providers then defer to it, so no
// component that uses useLocale() has to change.
//
// Texts are either plain strings (same in every language) or objects keyed by
// locale, e.g. { en: "Sign in", de: "Anmelden" }. tr() picks the right one and
// falls back to English; localize() does that for a whole data structure.

import React, { createContext, useCallback, useContext, useMemo, useState } from "react";

export const LOCALES = ["en", "de"];
export const DEFAULT_LOCALE = "en";
export const LOCALE_NAMES = { en: "English", de: "Deutsch" };
const STORAGE_KEY = "lang";

const LocaleContext = createContext(null);

const isLocale = (v) => LOCALES.includes(v);

// Reads ?lang=… first, then the stored choice. On the server it returns the
// default; a site-wide provider would read the locale from the route instead.
function initialLocale() {
  if (typeof window === "undefined") return DEFAULT_LOCALE;
  const fromUrl = new URLSearchParams(window.location.search).get("lang");
  if (isLocale(fromUrl)) return fromUrl;
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (isLocale(stored)) return stored;
  } catch {
    // Storage can be blocked; the default is fine then.
  }
  return DEFAULT_LOCALE;
}

function RootProvider({ children }) {
  const [locale, setLocaleState] = useState(initialLocale);
  const setLocale = useCallback((next) => {
    if (!isLocale(next)) return;
    setLocaleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Not persisted; the choice still applies for this visit.
    }
  }, []);
  const value = useMemo(() => ({ locale, setLocale }), [locale, setLocale]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function LocaleProvider({ children }) {
  const parent = useContext(LocaleContext);
  return parent ? children : <RootProvider>{children}</RootProvider>;
}

export function useLocale() {
  return useContext(LocaleContext) || { locale: DEFAULT_LOCALE, setLocale: () => {} };
}

const isTranslation = (v) =>
  v !== null &&
  typeof v === "object" &&
  !Array.isArray(v) &&
  typeof v.en === "string" &&
  Object.keys(v).every(isLocale);

export function tr(value, locale) {
  if (isTranslation(value)) return value[locale] ?? value.en;
  return value;
}

// Replaces every { en, de } leaf in a data structure by the string for locale.
// Functions, class instances (keys) and other values are kept as they are.
export function localize(value, locale) {
  if (isTranslation(value)) return value[locale] ?? value.en;
  if (Array.isArray(value)) return value.map((v) => localize(v, locale));
  if (value && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = localize(v, locale);
    return out;
  }
  return value;
}

// Message catalogue for UI strings: messages = { en: {key: "…{name}…"}, de: {…} }.
export function useT(messages) {
  const { locale } = useLocale();
  return useCallback(
    (key, vars) => {
      const raw = messages[locale]?.[key] ?? messages.en[key] ?? key;
      return vars ? raw.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? vars[k] : `{${k}}`)) : raw;
    },
    [messages, locale]
  );
}
