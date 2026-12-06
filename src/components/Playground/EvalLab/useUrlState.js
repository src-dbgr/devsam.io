import { useEffect, useState } from "react";

// Keeps a flat object of numbers in sync with the query string, so any setting can
// be shared as a link. Keys are prefixed per chapter to avoid collisions, and only
// values that differ from the defaults appear in the URL.
// The lab renders only in the browser (dynamic import with ssr: false), so the
// URL can be read while creating the initial state.
function readUrl(prefix, defaults) {
  const params = new URLSearchParams(window.location.search);
  const next = { ...defaults };
  for (const key of Object.keys(defaults)) {
    const raw = params.get(`${prefix}${key}`);
    const num = raw === null ? NaN : Number(raw);
    if (Number.isFinite(num)) next[key] = num;
  }
  return next;
}

export default function useUrlState(prefix, defaults) {
  const [state, setState] = useState(() => readUrl(prefix, defaults));

  useEffect(() => {
    const url = new URL(window.location.href);
    for (const [key, value] of Object.entries(state)) {
      if (value === defaults[key]) url.searchParams.delete(`${prefix}${key}`);
      else url.searchParams.set(`${prefix}${key}`, String(value));
    }
    if (url.href !== window.location.href) {
      window.history.replaceState(window.history.state, "", url);
    }
    // Defaults are constants per chapter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefix, state]);

  const update = (key) => (value) => setState((s) => ({ ...s, [key]: value }));
  return [state, update, setState];
}
