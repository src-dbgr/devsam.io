// The optional progress record for spaced repetition across visits, as pure functions
// (no storage here; quiz/storage.js reads and writes it, and only if the user switched
// it on). Per learning objective it keeps a Leitner box and the date it is due again;
// per question the date it was last shown. Nothing else: no answers, no scores.
//
//   { v: 1, objectives: { "<quizId>:<objectiveId>": { box, due } }, seen: { "<questionId>": date } }
//
// Boxes 1–4 come back after 1, 3, 7 and 21 days; box 5 is consolidated and is checked
// once more after 60 days. Dates are local calendar dates, "YYYY-MM-DD".

export const VERSION = 1;
const INTERVAL = { 1: 1, 2: 3, 3: 7, 4: 21, 5: 60 };
const SEEN_DAYS = 30;
const AVOID_RECENT_DAYS = 7;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const pad = (n) => String(n).padStart(2, "0");

// From the local year, month and day; toISOString would give the UTC day, which in
// Switzerland is yesterday until 01:00 or 02:00.
export const localDate = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// Adds days on the calendar (noon avoids any daylight-saving edge).
export function addDays(date, days) {
  const [y, m, d] = date.split("-").map(Number);
  return localDate(new Date(y, m - 1, d + days, 12));
}

export const emptyRecord = () => ({ v: VERSION, objectives: {}, seen: {} });

const validDate = (s) => typeof s === "string" && DATE.test(s) && addDays(s, 0) === s;

// Parses stored text. Returns null for anything that is not a version-1 record; drops
// malformed entries; a due date more than 60 days ahead (a wrong clock) counts as today.
export function normalize(raw, today) {
  let data;
  try {
    data = typeof raw === "string" ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
  if (!data || typeof data !== "object" || Array.isArray(data) || data.v !== VERSION) return null;
  const limit = addDays(today, 60);
  const objectives = {};
  for (const [key, e] of Object.entries(data.objectives || {})) {
    if (!/^[a-z0-9-]+:L\d+$/.test(key) || !e || !Number.isInteger(e.box) || e.box < 1 || e.box > 5 || !validDate(e.due)) continue;
    objectives[key] = { box: e.box, due: e.due > limit ? today : e.due };
  }
  const seen = {};
  for (const [id, date] of Object.entries(data.seen || {})) {
    if (/^[A-Z]+-\d+$/.test(id) && validDate(date)) seen[id] = date > today ? today : date;
  }
  return { v: VERSION, objectives, seen };
}

// The record after a finished run. Normal and review runs count; a retry ("only the
// missed ones again") is immediate repetition and changes nothing. An objective counts
// as missed if any first attempt on it was wrong, even if it was made up later.
export function applyRun(record, run, today) {
  if (run.mode === "retry") return record;
  const objectives = { ...record.objectives };
  for (const id of Object.keys(run.last)) {
    const key = `${run.quiz.id}:${id}`;
    const entry = objectives[key];
    if (run.missed.includes(id)) objectives[key] = { box: 1, due: addDays(today, INTERVAL[1]) };
    else if (!entry) objectives[key] = { box: 2, due: addDays(today, INTERVAL[2]) };
    else if (today < entry.due) continue;
    else {
      const box = Math.min(entry.box + 1, 5);
      objectives[key] = { box, due: addDays(today, INTERVAL[box]) };
    }
  }
  const oldest = addDays(today, -SEEN_DAYS);
  const seen = {};
  for (const [id, date] of Object.entries(record.seen)) if (date >= oldest) seen[id] = date;
  for (const e of run.log) if (e.kind === "question" && !(seen[e.qid] > today)) seen[e.qid] = today;
  return { v: VERSION, objectives, seen };
}

// Objective ids of one quiz that are due today. With `known` (the quiz's objective ids),
// entries for objectives the quiz no longer has are left out.
export function dueObjectives(record, today, quizId, known) {
  if (!record) return [];
  return Object.entries(record.objectives)
    .filter(([key, e]) => key.startsWith(`${quizId}:`) && e.due <= today)
    .map(([key]) => key.slice(quizId.length + 1))
    .filter((id) => !known || known.includes(id));
}

// Number of due objectives per quiz, for the line under the flow navigation. With
// `known` ({ quizId: [objective ids] }), quizzes and objectives that no longer exist
// are left out.
export function dueByQuiz(record, today, known) {
  const out = {};
  if (!record) return out;
  for (const [key, e] of Object.entries(record.objectives)) {
    if (e.due > today) continue;
    const [quizId, objective] = key.split(":");
    if (known && !known[quizId]?.includes(objective)) continue;
    out[quizId] = (out[quizId] || 0) + 1;
  }
  return out;
}

// One question per due objective of this quiz, preferring one not shown in the last days.
export function pickReview(quiz, record, today, rng) {
  const recent = addDays(today, -AVOID_RECENT_DAYS);
  const ids = [];
  for (const objective of dueObjectives(record, today, quiz.id, quiz.objectives.map((o) => o.id))) {
    const pool = quiz.questions.filter((x) => x.objective === objective);
    if (!pool.length) continue;
    const fresh = pool.filter((x) => !(record.seen[x.id] && record.seen[x.id] > recent));
    const from = fresh.length ? fresh : pool;
    ids.push(from[Math.floor(rng() * from.length)].id);
  }
  return ids;
}
