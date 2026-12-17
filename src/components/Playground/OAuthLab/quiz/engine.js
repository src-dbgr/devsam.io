// Quiz logic without React, so it can be tested with node --test.
//
// A run draws questions from the pool so that every learning objective appears at least
// once. When an answer is wrong, the objective comes back in the same run: first the
// lesson for that objective, then a different question on it. The run state lives in
// memory only; nothing here stores or sends anything.
//
// A run is a plain object; every function returns a new one:
//   createRun(quiz, { size, rng, mode, questions }) → run
//   current(run)          → the item to show: { kind: "question", qid, extra } or
//                           { kind: "lesson", objective, deep }
//   answer(run, response) → records the answer to the current question (run.feedback)
//   advance(run)          → moves on to the next item
//   results(run)          → score, grade and the state of each objective

const MAX_EXTRA_PER_OBJECTIVE = 2;
const MAX_EXTRA_PER_RUN = 6;
// The lesson and the extra question come after this many further questions, so the
// answer is not simply still in mind.
const EXTRA_DELAY = 2;

// Small seeded generator, so tests can replay a run.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled(list, rng) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const objectiveOf = (quiz, qid) => quiz.questions.find((x) => x.id === qid).objective;

// Draws `size` question ids: one per objective first, then the rest at random. Where the
// pool allows, one question per objective stays back for a second try in the same run;
// objectives with more questions get their reserve first.
export function drawQuestions(quiz, size, rng) {
  const pool = quiz.questions;
  const n = Math.min(size, pool.length);
  const byObjective = new Map(quiz.objectives.map((o) => [o.id, shuffled(pool.filter((x) => x.objective === o.id).map((x) => x.id), rng)]));
  const chosen = [];
  const reserved = new Set();
  // With more objectives than places (not the case today), chance decides which go.
  for (const ids of shuffled([...byObjective.values()], rng)) if (ids.length) chosen.push(ids[0]);
  const byCount = shuffled([...byObjective.values()], rng).sort((a, b) => b.length - a.length);
  for (const ids of byCount) {
    if (ids.length >= 2 && pool.length - reserved.size - 1 >= n) reserved.add(ids[1]);
  }
  const rest = shuffled(pool.map((x) => x.id).filter((id) => !chosen.includes(id) && !reserved.has(id)), rng);
  const fill = [...rest, ...shuffled([...reserved], rng)];
  while (chosen.length < n && fill.length) chosen.push(fill.shift());
  return shuffled(chosen.slice(0, n), rng);
}

// Order in which options (or the items of an order question) are shown; order questions
// never start in the correct order.
function makeShuffle(question, rng) {
  if (question.type === "order") {
    const ids = question.items.map((_, i) => i);
    if (ids.length < 2) return ids;
    let perm;
    do perm = shuffled(ids, rng);
    while (perm.every((v, i) => v === i));
    return perm;
  }
  return shuffled(question.options.map((_, i) => i), rng);
}

// single: the option key; multi: an array of keys; order: item indices in the chosen order.
export function isCorrect(question, response) {
  if (question.type === "single") return question.options.some((o) => o.correct && o.key === response);
  if (question.type === "multi") {
    const want = question.options.filter((o) => o.correct).map((o) => o.key).sort();
    const got = [...new Set(response || [])].sort();
    return want.length === got.length && want.every((k, i) => k === got[i]);
  }
  return Array.isArray(response) && response.length === question.items.length && response.every((v, i) => v === i);
}

export function createRun(quiz, { size = 10, rng = Math.random, mode = "normal", questions } = {}) {
  const order = questions ? [...questions] : drawQuestions(quiz, size, rng);
  const shuffle = {};
  for (const x of quiz.questions) shuffle[x.id] = makeShuffle(x, rng);
  return {
    quiz,
    mode,
    rng,
    order,
    shuffle,
    queue: order.map((qid) => ({ kind: "question", qid, extra: false })),
    pos: 0,
    log: [],
    first: {}, // first attempt per drawn question: true or false
    last: {}, // last answer per objective in this run: true or false
    missed: [], // objectives with a wrong first attempt
    extras: {}, // extra questions per objective
    extrasTotal: 0,
    feedback: null,
  };
}

export const current = (run) => (run.feedback ? run.feedback.item : run.queue[run.pos]) || null;

// Index after the next `count` questions from position `from` (or the end).
function afterQuestions(queue, from, count) {
  let seen = 0;
  for (let i = from; i < queue.length; i++) {
    if (queue[i].kind === "question" && ++seen === count) return i + 1;
  }
  return queue.length;
}

function scheduleRepeat(run, objective) {
  const queue = [...run.queue];
  const from = run.pos + 1;
  const deep = run.log.some((e) => e.kind === "question" && e.objective === objective && !e.correct && e !== run.log[run.log.length - 1]);
  // A lesson for this objective that is still to come is enough; it only gets deeper.
  const pending = queue.findIndex((it, i) => i >= from && it.kind === "lesson" && it.objective === objective);
  if (pending >= 0) {
    queue[pending] = { ...queue[pending], deep: queue[pending].deep || deep };
    return { ...run, queue };
  }
  const lesson = { kind: "lesson", objective, deep };
  // A drawn question on the same objective still to come: the lesson goes right before it.
  const next = queue.findIndex((it, i) => i >= from && it.kind === "question" && objectiveOf(run.quiz, it.qid) === objective);
  if (next >= 0) {
    queue.splice(next, 0, lesson);
    return { ...run, queue };
  }
  const used = new Set([...run.queue.filter((it) => it.kind === "question").map((it) => it.qid)]);
  const candidates = run.quiz.questions.filter((x) => x.objective === objective && !used.has(x.id));
  const count = run.extras[objective] || 0;
  if (!candidates.length || count >= MAX_EXTRA_PER_OBJECTIVE || run.extrasTotal >= MAX_EXTRA_PER_RUN) {
    // No further question: the lesson comes now, the objective stays open.
    queue.splice(from, 0, lesson);
    return { ...run, queue };
  }
  const pick = candidates[Math.floor(run.rng() * candidates.length)];
  const at = afterQuestions(queue, from, EXTRA_DELAY);
  queue.splice(at, 0, lesson, { kind: "question", qid: pick.id, extra: true });
  return { ...run, queue, extras: { ...run.extras, [objective]: count + 1 }, extrasTotal: run.extrasTotal + 1 };
}

export function answer(run, response) {
  const item = run.queue[run.pos];
  if (!item || item.kind !== "question" || run.feedback) return run;
  const question = run.quiz.questions.find((x) => x.id === item.qid);
  const correct = isCorrect(question, response);
  const entry = { kind: "question", qid: item.qid, objective: question.objective, extra: item.extra, response, correct };
  let next = { ...run, log: [...run.log, entry], last: { ...run.last, [question.objective]: correct }, feedback: { item, response, correct } };
  if (!item.extra && !(item.qid in run.first)) {
    next.first = { ...run.first, [item.qid]: correct };
    if (!correct && !run.missed.includes(question.objective)) next.missed = [...run.missed, question.objective];
  }
  if (!correct) next = scheduleRepeat(next, question.objective);
  return next;
}

export function advance(run) {
  if (run.feedback) return { ...run, feedback: null, pos: run.pos + 1 };
  const item = run.queue[run.pos];
  if (!item) return run;
  if (item.kind === "lesson") return { ...run, log: [...run.log, item], pos: run.pos + 1 };
  return run; // a question has to be answered first
}

export const isDone = (run) => !run.feedback && run.pos >= run.queue.length;

// Counts for the progress line: position among all questions, which can grow by extras.
export function progress(run) {
  const questions = run.queue.filter((it) => it.kind === "question");
  const done = run.log.filter((e) => e.kind === "question").length;
  return { done, total: questions.length };
}

export function results(run) {
  const firsts = Object.values(run.first);
  const score = firsts.filter(Boolean).length;
  const total = firsts.length;
  const pct = total ? Math.round((score / total) * 100) : 0;
  let grade = null;
  if (run.mode === "normal" && total) grade = pct >= 90 ? "ready" : pct >= 70 ? "almost" : "again";
  const objectives = {};
  for (const o of run.quiz.objectives) {
    if (!(o.id in run.last)) continue;
    if (!run.missed.includes(o.id) && run.last[o.id]) objectives[o.id] = "correct";
    else objectives[o.id] = run.last[o.id] ? "madeUp" : "open";
  }
  return { score, total, pct, grade, objectives, missed: [...run.missed] };
}
