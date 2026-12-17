// The only place where the quiz touches browser storage, and only if the user switched
// on "Remember my progress in this browser". One localStorage key; nothing is ever sent.
// The switch is on exactly while the key exists, so there is no second entry.
import { applyRun, emptyRecord, normalize } from "./progress";

export const KEY = "oauthLabProgress";

// storage: window.localStorage in the browser, a stand-in in tests, null if there is none.
export function createStore(storage) {
  const get = () => {
    try {
      return storage ? storage.getItem(KEY) : null;
    } catch {
      return null;
    }
  };
  return {
    // Usable at all (not blocked by the browser or its settings)?
    available() {
      if (!storage) return false;
      try {
        storage.getItem(KEY);
        return true;
      } catch {
        return false;
      }
    },
    // null while switched off; otherwise the record (an empty one if the content is unusable).
    read(today) {
      const raw = get();
      if (raw === null) return null;
      return normalize(raw, today) || emptyRecord();
    },
    enable() {
      try {
        storage.setItem(KEY, JSON.stringify(emptyRecord()));
        return true;
      } catch {
        return false;
      }
    },
    disable() {
      try {
        storage?.removeItem(KEY);
      } catch {
        // Nothing to remove if storage is blocked.
      }
    },
    // After a run: read the stored record fresh, apply only this run, write it back, but
    // only if the key still exists. Another tab may have switched off in the meantime;
    // then nothing is written. A failed write keeps the result for this visit only.
    saveRun(run, today) {
      const raw = get();
      if (raw === null) return { ok: false, off: true };
      const record = applyRun(normalize(raw, today) || emptyRecord(), run, today);
      try {
        storage.setItem(KEY, JSON.stringify(record));
        return { ok: true, record };
      } catch {
        return { ok: false, error: true, record };
      }
    },
  };
}
