// Site-wide language support, prepared for later use across the whole site.
// Today only the OAuth Flow Lab switches language; it wraps itself in a
// LocaleProvider. To switch the whole site later, wrap the app in
// <LocaleProvider> in pages/_app.js: nested providers then defer to it, so no
// component that uses useLocale() has to change.
//
// Texts are either plain strings (same in every language) or objects keyed by
// locale, e.g. { en: "Sign in", de: "Anmelden" }. tr() picks the right one and
// falls back to English; localize() does that for a whole data structure.
//
// SSR: the server and the first client render use the default locale; the
// stored or requested locale (?lang=, localStorage) applies right after
// hydration via useSyncExternalStore, so there is no hydration mismatch.

import React, { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from "react";
import { DEFAULT_LOCALE, LOCALES, LOCALE_NAMES, format, isLocale, localize, tr } from "./localize";

export { DEFAULT_LOCALE, LOCALES, LOCALE_NAMES, localize, tr };

const STORAGE_KEY = "lang";
const LocaleContext = createContext(null);

// One module-wide current locale, read once from the URL or storage.
let current = null;
const listeners = new Set();

function readInitial() {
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

function getSnapshot() {
  if (current === null) current = readInitial();
  return current;
}

const getServerSnapshot = () => DEFAULT_LOCALE;

function subscribe(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

function setLocale(next) {
  if (!isLocale(next) || next === current) return;
  current = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Not persisted; the choice still applies for this visit.
  }
  listeners.forEach((cb) => cb());
}

function RootProvider({ children }) {
  const locale = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const value = useMemo(() => ({ locale, setLocale }), [locale]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function LocaleProvider({ children }) {
  const parent = useContext(LocaleContext);
  return parent ? children : <RootProvider>{children}</RootProvider>;
}

const FALLBACK = { locale: DEFAULT_LOCALE, setLocale: () => {} };

export function useLocale() {
  return useContext(LocaleContext) || FALLBACK;
}

// Message catalogue for UI strings: messages = { en: {key: "…{name}…"}, de: {…} }.
export function useT(messages) {
  const { locale } = useLocale();
  return useCallback(
    (key, vars) => format(messages[locale]?.[key] ?? messages.en[key] ?? key, vars),
    [messages, locale]
  );
}
