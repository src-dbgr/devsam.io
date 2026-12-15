// Pure helpers for { en, de } texts, without React, so they can be tested with
// node --test and used outside components.

export const LOCALES = ["en", "de"];
export const DEFAULT_LOCALE = "en";
export const LOCALE_NAMES = { en: "English", de: "Deutsch" };

export const isLocale = (v) => LOCALES.includes(v);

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

export function format(raw, vars) {
  return vars ? raw.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? vars[k] : `{${k}}`)) : raw;
}
