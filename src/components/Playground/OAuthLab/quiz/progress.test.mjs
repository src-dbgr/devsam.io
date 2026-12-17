// Run with: npm run test:oauth-lab
// The opt-in progress record (spaced repetition across visits) and its storage.
// Dates are checked in the site's own time zone, where the UTC day differs after midnight.
process.env.TZ = "Europe/Zurich";
import { test } from "node:test";
import assert from "node:assert/strict";

// Modules import without file extensions (as Next.js resolves them); add ".js" here.
const { registerHooks } = await import("node:module");
registerHooks({
  resolve(spec, ctx, next) {
    try {
      return next(spec, ctx);
    } catch (e) {
      if (spec.startsWith(".") && !spec.endsWith(".js")) return next(`${spec}.js`, ctx);
      throw e;
    }
  },
});

const { localDate, addDays, emptyRecord, normalize, applyRun, dueByQuiz, dueObjectives, pickReview } = await import("./progress.js");
const { KEY, createStore } = await import("./storage.js");

// A finished run as the engine leaves it; only the fields progress.js reads.
const run = ({ quiz = "auth-code-pkce", mode = "normal", last = {}, missed = [], asked = [] } = {}) => ({
  quiz: { id: quiz },
  mode,
  last,
  missed,
  log: asked.map((qid) => ({ kind: "question", qid })),
});

// localStorage stand-in: a Map behind the Storage methods; `fail` makes setItem throw.
function fakeStorage({ fail = false } = {}) {
  const m = new Map();
  return {
    map: m,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => {
      if (fail) throw new Error("QuotaExceededError");
      m.set(k, String(v));
    },
    removeItem: (k) => m.delete(k),
  };
}

test("local dates: built from the local calendar, days added across month ends and DST", () => {
  assert.equal(localDate(new Date(2026, 11, 17, 0, 30)), "2026-12-17", "just after local midnight is still today");
  assert.notEqual(new Date(2026, 0, 15, 0, 30).toISOString().slice(0, 10), "2026-01-15", "the time zone is in effect");
  assert.equal(localDate(new Date(2026, 0, 15, 0, 30)), "2026-01-15", "the local day, not the UTC day");
  assert.equal(localDate(new Date(2026, 11, 17, 23, 59)), "2026-12-17");
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2026-02-27", 3), "2026-03-02");
  assert.equal(addDays("2026-03-28", 1), "2026-03-29", "the day the clocks change in Europe");
  assert.equal(addDays("2026-03-28", 7), "2026-04-04");
  assert.equal(addDays("2026-10-24", 21), "2026-11-14");
});

test("box rules: miss → box 1, new and right → box 2, due and right → one up, not due → unchanged", () => {
  const today = "2026-12-17";
  const r0 = applyRun(emptyRecord(), run({ last: { L1: true, L2: false }, missed: ["L2"] }), today);
  assert.deepEqual(r0.objectives["auth-code-pkce:L1"], { box: 2, due: "2026-12-20" });
  assert.deepEqual(r0.objectives["auth-code-pkce:L2"], { box: 1, due: "2026-12-18" });

  // Made up later in the run still counts as missed (first attempts decide).
  const r1 = applyRun(emptyRecord(), run({ last: { L3: true }, missed: ["L3"] }), today);
  assert.deepEqual(r1.objectives["auth-code-pkce:L3"], { box: 1, due: "2026-12-18" });

  const steps = [
    [{ box: 1, due: "2026-12-17" }, { box: 2, due: "2026-12-20" }],
    [{ box: 2, due: "2026-12-10" }, { box: 3, due: "2026-12-24" }], // late is fine
    [{ box: 3, due: "2026-12-17" }, { box: 4, due: "2027-01-07" }],
    [{ box: 4, due: "2026-12-17" }, { box: 5, due: "2027-02-15" }],
    [{ box: 5, due: "2026-12-17" }, { box: 5, due: "2027-02-15" }],
  ];
  for (const [before, after] of steps) {
    const rec = { ...emptyRecord(), objectives: { "auth-code-pkce:L1": before } };
    assert.deepEqual(applyRun(rec, run({ last: { L1: true } }), today).objectives["auth-code-pkce:L1"], after, JSON.stringify(before));
  }
  // Not yet due: unchanged, also in box 4 (the not-due rule comes first).
  for (const box of [2, 4, 5]) {
    const entry = { box, due: "2026-12-20" };
    const rec = { ...emptyRecord(), objectives: { "auth-code-pkce:L1": entry } };
    assert.deepEqual(applyRun(rec, run({ last: { L1: true } }), today).objectives["auth-code-pkce:L1"], entry);
  }
  // A miss resets whatever box it was in.
  const rec5 = { ...emptyRecord(), objectives: { "auth-code-pkce:L1": { box: 5, due: "2027-02-15" } } };
  assert.deepEqual(applyRun(rec5, run({ last: { L1: false }, missed: ["L1"] }), today).objectives["auth-code-pkce:L1"], { box: 1, due: "2026-12-18" });
});

test("objective keys include the quiz, so the same L2 in two quizzes stays apart", () => {
  const a = applyRun(emptyRecord(), run({ quiz: "bff", last: { L2: false }, missed: ["L2"] }), "2026-12-17");
  const b = applyRun(a, run({ quiz: "auth-code-pkce", last: { L2: true } }), "2026-12-17");
  assert.equal(b.objectives["bff:L2"].box, 1);
  assert.equal(b.objectives["auth-code-pkce:L2"].box, 2);
});

test("retry runs change nothing; review runs count like normal ones", () => {
  const rec = { ...emptyRecord(), objectives: { "auth-code-pkce:L1": { box: 3, due: "2026-12-17" } } };
  assert.deepEqual(applyRun(rec, run({ mode: "retry", last: { L1: false }, missed: ["L1"], asked: ["PKCE-01"] }), "2026-12-17"), rec);
  assert.equal(applyRun(rec, run({ mode: "review", last: { L1: true } }), "2026-12-17").objectives["auth-code-pkce:L1"].box, 4);
});

test("seen dates: later date wins, entries older than 30 days are dropped", () => {
  const rec = { ...emptyRecord(), seen: { "PKCE-01": "2026-11-01", "PKCE-02": "2026-12-01", "BFF-03": "2026-12-16" } };
  const next = applyRun(rec, run({ last: { L1: true }, asked: ["PKCE-02", "PKCE-05"] }), "2026-12-17");
  assert.deepEqual(next.seen, { "PKCE-02": "2026-12-17", "PKCE-05": "2026-12-17", "BFF-03": "2026-12-16" });
});

test("normalize: invalid or unknown records are null, bad entries dropped, far-future dates become today", () => {
  const today = "2026-12-17";
  assert.equal(normalize(null, today), null);
  assert.equal(normalize("not json", today), null);
  assert.equal(normalize(JSON.stringify({ v: 2, objectives: {}, seen: {} }), today), null);
  assert.equal(normalize(JSON.stringify([1, 2]), today), null);
  const raw = JSON.stringify({
    v: 1,
    objectives: {
      "bff:L1": { box: 3, due: "2026-12-20" },
      "bff:L2": { box: 9, due: "2026-12-20" },
      "bff:L3": { box: 2, due: "tomorrow" },
      "bff:L4": { box: 2, due: "2027-12-31" },
      nonsense: { box: 1, due: "2026-12-18" },
      "gone:L1": { box: 1, due: "2026-12-18" },
    },
    seen: { "BFF-01": "2026-12-16", "BFF-02": 5 },
  });
  const rec = normalize(raw, today);
  assert.deepEqual(rec.objectives, { "bff:L1": { box: 3, due: "2026-12-20" }, "bff:L4": { box: 2, due: today }, "gone:L1": { box: 1, due: "2026-12-18" } });
  assert.deepEqual(rec.seen, { "BFF-01": "2026-12-16" });
  const future = normalize(JSON.stringify({ v: 1, objectives: {}, seen: { "BFF-01": "2027-05-01" } }), today);
  assert.deepEqual(future.seen, { "BFF-01": today }, "a seen date in the future (wrong clock) counts as today");
});

test("due objectives per quiz and overall", () => {
  const rec = {
    ...emptyRecord(),
    objectives: {
      "bff:L1": { box: 1, due: "2026-12-17" },
      "bff:L2": { box: 3, due: "2026-12-30" },
      "cross:L4": { box: 2, due: "2026-12-01" },
      "auth-code-pkce:L1": { box: 5, due: "2027-02-15" },
    },
  };
  assert.deepEqual(dueObjectives(rec, "2026-12-17", "bff"), ["L1"]);
  assert.deepEqual(dueByQuiz(rec, "2026-12-17"), { bff: 1, cross: 1 });
  assert.deepEqual(dueByQuiz(null, "2026-12-17"), {});
  // Quizzes or objectives that no longer exist are kept in storage but never shown as due.
  const stale = { ...rec, objectives: { ...rec.objectives, "gone:L1": { box: 1, due: "2026-12-01" }, "bff:L9": { box: 1, due: "2026-12-01" } } };
  assert.deepEqual(dueByQuiz(stale, "2026-12-17", { bff: ["L1", "L2"], cross: ["L4"] }), { bff: 1, cross: 1 });
  assert.deepEqual(dueObjectives({ ...rec, objectives: { "bff:L9": { box: 1, due: "2026-12-01" }, "bff:L1": { box: 1, due: "2026-12-01" } } }, "2026-12-17", "bff", ["L1", "L2"]), ["L1"]);
});

test("review picks one question per due objective, preferring one not shown in the last 7 days", () => {
  const quiz = {
    id: "bff",
    objectives: [{ id: "L1" }, { id: "L2" }],
    questions: [
      { id: "BFF-01", objective: "L1" },
      { id: "BFF-02", objective: "L1" },
      { id: "BFF-03", objective: "L2" },
    ],
  };
  const rec = { ...emptyRecord(), objectives: { "bff:L1": { box: 1, due: "2026-12-17" }, "bff:L2": { box: 2, due: "2026-12-30" } }, seen: { "BFF-01": "2026-12-15" } };
  for (let i = 0; i < 20; i++) assert.deepEqual(pickReview(quiz, rec, "2026-12-17", Math.random), ["BFF-02"]);
  const allSeen = { ...rec, seen: { "BFF-01": "2026-12-15", "BFF-02": "2026-12-16" } };
  assert.equal(pickReview(quiz, allSeen, "2026-12-17", Math.random).length, 1, "falls back to a seen one");
  const gone = { ...rec, objectives: { "bff:L9": { box: 1, due: "2026-12-01" } } };
  assert.deepEqual(pickReview(quiz, gone, "2026-12-17", Math.random), [], "an objective the quiz no longer has gives no question");
});

test("storage: off stores nothing; on writes only the one key; delete removes it", () => {
  const s = fakeStorage();
  const store = createStore(s);
  assert.equal(store.read("2026-12-17"), null, "off by default");
  assert.deepEqual(store.saveRun(run({ last: { L1: true } }), "2026-12-17"), { ok: false, off: true });
  assert.equal(s.map.size, 0, "a finished run without consent leaves storage empty");
  assert.equal(store.enable(), true);
  assert.deepEqual([...s.map.keys()], [KEY]);
  assert.deepEqual(JSON.parse(s.map.get(KEY)), { v: 1, objectives: {}, seen: {} });
  const saved = store.saveRun(run({ last: { L1: true }, asked: ["PKCE-01"] }), "2026-12-17");
  assert.equal(saved.ok, true);
  assert.deepEqual(JSON.parse(s.map.get(KEY)), { v: 1, objectives: { "auth-code-pkce:L1": { box: 2, due: "2026-12-20" } }, seen: { "PKCE-01": "2026-12-17" } });
  assert.deepEqual([...s.map.keys()], [KEY]);
  store.disable();
  assert.equal(s.map.size, 0);
});

test("storage: a tab that still shows the switch on cannot recreate the key after another tab removed it", () => {
  const s = fakeStorage();
  const tabA = createStore(s);
  const tabB = createStore(s);
  tabA.enable();
  tabA.disable();
  const result = tabB.saveRun(run({ last: { L1: true } }), "2026-12-17");
  assert.deepEqual(result, { ok: false, off: true });
  assert.equal(s.getItem(KEY), null);
});

test("storage: a miss in one tab is not lost to another tab's older state", () => {
  const s = fakeStorage();
  const store = createStore(s);
  store.enable();
  s.setItem(KEY, JSON.stringify({ v: 1, objectives: { "bff:L1": { box: 3, due: "2026-12-24" }, "bff:L2": { box: 2, due: "2026-12-19" } }, seen: {} }));
  // Tab A misses L1 and saves; tab B, opened earlier, then saves a run that only had L2.
  createStore(s).saveRun(run({ quiz: "bff", last: { L1: false }, missed: ["L1"] }), "2026-12-17");
  createStore(s).saveRun(run({ quiz: "bff", last: { L2: true } }), "2026-12-19");
  const rec = JSON.parse(s.getItem(KEY));
  assert.deepEqual(rec.objectives["bff:L1"], { box: 1, due: "2026-12-18" });
  assert.deepEqual(rec.objectives["bff:L2"], { box: 3, due: "2026-12-26" });
});

test("storage: invalid content under the key is replaced, a failing write keeps the result in memory", () => {
  const s = fakeStorage();
  s.setItem(KEY, "{broken");
  const store = createStore(s);
  assert.deepEqual(store.read("2026-12-17"), { v: 1, objectives: {}, seen: {} }, "the switch stays on with an empty record");
  const saved = store.saveRun(run({ last: { L1: false }, missed: ["L1"] }), "2026-12-17");
  assert.equal(saved.ok, true);
  assert.equal(JSON.parse(s.getItem(KEY)).objectives["auth-code-pkce:L1"].box, 1);

  const full = fakeStorage();
  full.map.set(KEY, JSON.stringify(emptyRecord()));
  const failing = createStore({ ...full, setItem: () => { throw new Error("QuotaExceededError"); } });
  const res = failing.saveRun(run({ last: { L1: true } }), "2026-12-17");
  assert.equal(res.ok, false);
  assert.equal(res.error, true);
  assert.equal(res.record.objectives["auth-code-pkce:L1"].box, 2, "the result is still there for this visit");
  assert.equal(failing.enable(), false, "switching on fails cleanly when storage is full");
});

test("storage: blocked or missing storage is reported as unavailable", () => {
  assert.equal(createStore(null).available(), false);
  const blocked = { getItem: () => { throw new Error("SecurityError"); }, setItem: () => { throw new Error("SecurityError"); }, removeItem: () => {} };
  const store = createStore(blocked);
  assert.equal(store.available(), false);
  assert.equal(store.read("2026-12-17"), null);
  assert.equal(createStore(fakeStorage()).available(), true);
});
