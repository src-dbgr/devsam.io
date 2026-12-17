// Run with: npm run test:oauth-lab
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

// Flows import without file extensions (as Next.js resolves them); add ".js" here.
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

const { createRun, current, answer, advance, results, isCorrect, drawQuestions, mulberry32 } = await import("./quiz/engine.js");
const { QUIZ_IDS } = await import("./quiz/index.js");
const quizzes = await Promise.all(QUIZ_IDS.map(async (id) => (await import(`./quiz/data/${id}.js`)).default));

// A small hand-made quiz: three objectives, so the rules are easy to follow.
const q = (id, objective, correct = "A") => ({
  id,
  objective,
  type: "single",
  prompt: { en: id, de: id },
  options: ["A", "B", "C"].map((key) => ({ key, text: { en: key, de: key }, ...(key === correct ? { correct: true } : {}) })),
  explanation: { en: "", de: "" },
  lab: [],
  source: "",
});
const TOY = {
  id: "toy",
  objectives: [{ id: "L1" }, { id: "L2" }, { id: "L3" }],
  lessons: { L1: {}, L2: {}, L3: {} },
  questions: [q("T-1", "L1"), q("T-2", "L1"), q("T-3", "L1"), q("T-4", "L2"), q("T-5", "L2"), q("T-6", "L3"), q("T-7", "L3")],
};

// Answers the current question right or wrong; lessons are just passed.
function play(run, decide) {
  let r = run;
  for (let guard = 0; guard < 100; guard++) {
    const item = current(r);
    if (!item) return r;
    if (item.kind === "lesson") {
      r = advance(r);
      continue;
    }
    const question = r.quiz.questions.find((x) => x.id === item.qid);
    const right = question.options.find((o) => o.correct).key;
    const wrong = question.options.find((o) => !o.correct).key;
    r = advance(answer(r, decide(item, r) ? right : wrong));
  }
  throw new Error("run did not end");
}

test("every quiz has a lesson per objective, both languages and valid questions", () => {
  assert.equal(quizzes.length, 8);
  for (const quiz of quizzes) {
    const ids = quiz.objectives.map((o) => o.id);
    for (const o of quiz.objectives) assert.ok(o.text?.en && o.text?.de, `${quiz.id} ${o.id}: objective text in EN and DE`);
    for (const id of ids) {
      assert.ok(quiz.lessons[id], `${quiz.id} ${id} has a lesson`);
      assert.ok(quiz.lessons[id].title?.en && quiz.lessons[id].title?.de, `${quiz.id} ${id}: lesson title in EN and DE`);
      for (const p of quiz.lessons[id].pitfalls) assert.ok(p.en && p.de, `${quiz.id} ${id}: pitfall in EN and DE`);
      for (const k of ["core", "takeaway", "deep"]) for (const l of ["en", "de"]) assert.ok(quiz.lessons[id][k][l], `${quiz.id} ${id} ${k} ${l}`);
      assert.ok(quiz.questions.filter((x) => x.objective === id).length >= 3, `${quiz.id} ${id} has at least three questions, so a missed topic can be asked twice more`);
    }
    for (const x of quiz.questions) {
      assert.ok(ids.includes(x.objective), `${x.id} objective`);
      for (const l of ["en", "de"]) {
        assert.ok(x.prompt[l] && x.explanation[l], `${x.id} ${l} text`);
        assert.doesNotMatch(x.prompt[l] + x.explanation[l], /ß/, `${x.id}: Swiss spelling`);
      }
      if (x.type === "order") {
        assert.ok(x.items.length >= 3, x.id);
        assert.ok(Array.isArray(x.whyNot) && x.whyNot.length > 0, `${x.id}: order mistakes as a list`);
        for (const w of x.whyNot) assert.ok(w.en && w.de, `${x.id}: order mistake in EN and DE`);
      }
      else {
        const n = x.options.filter((o) => o.correct).length;
        assert.ok(x.type === "single" ? n === 1 : n >= 2, `${x.id} number of correct options`);
        for (const o of x.options) if (!o.correct) assert.ok(o.whyNot?.en && o.whyNot?.de, `${x.id} ${o.key} explains why it is wrong`);
      }
    }
  }
});

test("the objective list the lab uses for due topics matches the quiz data", async () => {
  const { QUIZ_OBJECTIVES } = await import("./quiz/index.js");
  for (const quiz of quizzes) assert.deepEqual(QUIZ_OBJECTIVES[quiz.id], quiz.objectives.map((o) => o.id), quiz.id);
});

test("question ids are unique across all quizzes (the progress record keys on them)", () => {
  const ids = quizzes.flatMap((q) => q.questions.map((x) => x.id));
  assert.equal(new Set(ids).size, ids.length);
});

test("every link into the lab points at an existing flow, option and step", async () => {
  const { default: FLOWS } = await import("./flows/index.js");
  const { createSigningKey } = await import("./engine/crypto.js");
  const ctx = { keys: { entra: await createSigningKey() } };
  const counts = new Map();
  const stepsOf = async (flowId, opts = {}) => {
    const key = flowId + JSON.stringify(opts);
    if (!counts.has(key)) {
      const flow = FLOWS.find((f) => f.id === flowId);
      assert.ok(flow, `flow ${flowId} exists`);
      const values = Object.fromEntries((flow.options || []).map((o) => [o.id, o.default]));
      for (const [k, v] of Object.entries(opts)) {
        const option = (flow.options || []).find((o) => o.id === k);
        assert.ok(option && option.choices.some((c) => c.value === v), `${flowId}: option ${k}=${v} exists`);
        values[k] = v;
      }
      counts.set(key, (await flow.build(ctx, values)).length);
    }
    return counts.get(key);
  };
  for (const quiz of quizzes) {
    const targets = [...quiz.questions.flatMap((x) => x.lab.map((t) => [x.id, t])), ...Object.entries(quiz.lessons).flatMap(([id, l]) => l.lab.map((t) => [id, t]))];
    for (const [id, t] of targets) {
      if (t.overview) continue;
      const n = await stepsOf(t.flow, t.opts);
      assert.ok(t.step >= 1 && t.step <= n, `${quiz.id} ${id}: step ${t.step} of ${n} in ${t.flow}`);
    }
  }
});

test("a draw has the requested size, covers every objective and keeps reserves where it can", () => {
  for (let seed = 1; seed <= 50; seed++) {
    const drawn = drawQuestions(TOY, 5, mulberry32(seed));
    assert.equal(drawn.length, 5);
    assert.equal(new Set(drawn).size, 5);
    const objectives = new Set(drawn.map((id) => TOY.questions.find((x) => x.id === id).objective));
    assert.equal(objectives.size, 3);
    // 7 questions, 5 drawn: two stay back, from the objectives with most questions first (L1).
    const left = TOY.questions.filter((x) => !drawn.includes(x.id));
    assert.ok(left.some((x) => x.objective === "L1"), "L1 keeps a reserve");
  }
  for (const quiz of quizzes) {
    const size = quiz.id === "cross" ? 12 : 10;
    const drawn = drawQuestions(quiz, size, mulberry32(7));
    assert.equal(drawn.length, size);
    const covered = new Set(drawn.map((id) => quiz.questions.find((x) => x.id === id).objective));
    assert.equal(covered.size, quiz.objectives.length, `${quiz.id} covers all objectives`);
  }
});

test("isCorrect: single needs the key, multi exactly the set, order the exact sequence", () => {
  const single = TOY.questions[0];
  assert.equal(isCorrect(single, "A"), true);
  assert.equal(isCorrect(single, "B"), false);
  const multi = { type: "multi", options: [{ key: "A", correct: true }, { key: "B" }, { key: "C", correct: true }] };
  assert.equal(isCorrect(multi, ["C", "A"]), true);
  assert.equal(isCorrect(multi, ["A"]), false);
  assert.equal(isCorrect(multi, ["A", "B", "C"]), false);
  const order = { type: "order", items: [{}, {}, {}] };
  assert.equal(isCorrect(order, [0, 1, 2]), true);
  assert.equal(isCorrect(order, [1, 0, 2]), false);
});

test("all right: no lessons, full score, every objective correct", () => {
  const run = createRun(TOY, { size: 5, rng: mulberry32(3) });
  const end = play(run, () => true);
  const res = results(end);
  assert.equal(res.score, 5);
  assert.equal(res.total, 5);
  assert.equal(res.grade, "ready");
  assert.ok(Object.values(res.objectives).every((s) => s === "correct"));
  assert.ok(end.log.every((e) => e.kind === "question"));
});

test("a wrong answer brings the lesson and, two questions later, another question on the same objective", () => {
  const run = createRun(TOY, { size: 3, rng: mulberry32(11) });
  // With three drawn questions there is one per objective and four in reserve.
  const first = current(run);
  const objective = run.quiz.questions.find((x) => x.id === first.qid).objective;
  let r = advance(answer(run, "C"));
  const seen = [];
  for (let i = 0; i < 10 && current(r); i++) {
    const item = current(r);
    seen.push(item.kind === "lesson" ? `lesson:${item.objective}` : item.qid);
    if (item.kind === "lesson") r = advance(r);
    else r = advance(answer(r, "A"));
  }
  const lessonAt = seen.indexOf(`lesson:${objective}`);
  assert.equal(lessonAt, 2, `lesson after two more questions: ${seen}`);
  const extra = r.quiz.questions.find((x) => x.id === seen[lessonAt + 1]);
  assert.equal(extra.objective, objective);
  assert.notEqual(extra.id, first.qid);
  const res = results(r);
  assert.equal(res.score, 2, "only first attempts of drawn questions count");
  assert.equal(res.objectives[objective], "madeUp");
  assert.deepEqual(res.missed, [objective]);
});

test("a drawn question on the same objective replaces the extra one, with the lesson before it", () => {
  // Size 5 draws two L1 questions; answer the first L1 question wrong.
  for (let seed = 1; seed <= 30; seed++) {
    const run = createRun(TOY, { size: 5, rng: mulberry32(seed) });
    const l1 = run.order.filter((id) => TOY.questions.find((x) => x.id === id).objective === "L1");
    if (l1.length < 2) continue;
    let failed = false;
    const end = play(run, (item) => {
      const isFirstL1 = item.qid === l1[0] && !failed;
      if (isFirstL1) failed = true;
      return !isFirstL1;
    });
    const items = end.log.map((e) => (e.kind === "lesson" ? `lesson:${e.objective}` : e.qid));
    const at = items.indexOf("lesson:L1");
    assert.ok(at > 0, items.join());
    assert.equal(items[at + 1], l1[1], `lesson comes right before the next drawn L1 question: ${items}`);
    assert.equal(items.filter((x) => x.startsWith("T-")).length, 5, "no extra question");
    const res = results(end);
    assert.equal(res.objectives.L1, "madeUp");
    assert.ok(res.missed.includes("L1"), "one wrong first attempt counts the objective as missed");
    return;
  }
  assert.fail("no seed drew two L1 questions");
});

test("wrong again: the lesson with the deep part, at most two extras per objective, then open", () => {
  const run = createRun(TOY, { size: 3, rng: mulberry32(5) });
  const end = play(run, (item, r) => r.quiz.questions.find((x) => x.id === item.qid).objective !== "L1");
  const lessons = end.log.filter((e) => e.kind === "lesson" && e.objective === "L1");
  assert.deepEqual(lessons.map((l) => l.deep), [false, true, true]);
  const l1Questions = end.log.filter((e) => e.kind === "question" && TOY.questions.find((x) => x.id === e.qid).objective === "L1");
  assert.equal(l1Questions.length, 3, "the drawn one plus two extras");
  assert.equal(results(end).objectives.L1, "open");
});

test("no question left: only the lesson, the objective stays open", () => {
  const tiny = { ...TOY, questions: TOY.questions.filter((x) => ["T-1", "T-4", "T-6"].includes(x.id)) };
  const end = play(createRun(tiny, { size: 3, rng: mulberry32(1) }), (item) => item.qid !== "T-1");
  const items = end.log.map((e) => (e.kind === "lesson" ? `lesson:${e.objective}` : e.qid));
  assert.equal(items.filter((x) => x === "T-1").length, 1, "an explained question is not asked again");
  assert.ok(items.includes("lesson:L1"));
  assert.equal(results(end).objectives.L1, "open");
});

test("at most six extra questions per run; lessons still come after that", () => {
  const big = {
    id: "big",
    objectives: Array.from({ length: 8 }, (_, i) => ({ id: `L${i + 1}` })),
    lessons: Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`L${i + 1}`, {}])),
    questions: Array.from({ length: 32 }, (_, i) => q(`B-${i + 1}`, `L${(i % 8) + 1}`)),
  };
  const end = play(createRun(big, { size: 8, rng: mulberry32(2) }), () => false);
  const extras = end.log.filter((e) => e.kind === "question" && e.extra);
  assert.equal(extras.length, 6);
  const lessonObjectives = new Set(end.log.filter((e) => e.kind === "lesson").map((e) => e.objective));
  assert.equal(lessonObjectives.size, 8, "every missed objective gets its lesson");
  assert.ok(end.log.filter((e) => e.kind === "question").length <= 14);
});

test("grades: from 90 % interview-ready, from 70 % almost, below that again; none for a retry", () => {
  const graded = (n, of) => results({ ...createRun(TOY, { size: 3, rng: mulberry32(1) }), log: [], first: Object.fromEntries(Array.from({ length: of }, (_, i) => [`x${i}`, i < n])) }).grade;
  assert.equal(graded(9, 10), "ready");
  assert.equal(graded(7, 10), "almost");
  assert.equal(graded(6, 10), "again");
  const retry = createRun(TOY, { questions: ["T-1", "T-4"], mode: "retry", rng: mulberry32(1) });
  assert.equal(results(play(retry, () => true)).grade, null);
});

test("options are shuffled per run and order questions never start solved", () => {
  const orderQ = { id: "O-1", objective: "L1", type: "order", items: [{}, {}, {}, {}], prompt: {}, explanation: {}, lab: [], source: "" };
  const quiz = { ...TOY, questions: [...TOY.questions, orderQ] };
  for (let seed = 1; seed <= 40; seed++) {
    const run = createRun(quiz, { questions: ["O-1"], rng: mulberry32(seed) });
    const start = run.shuffle["O-1"];
    assert.notDeepEqual(start, [0, 1, 2, 3]);
    assert.deepEqual([...start].sort(), [0, 1, 2, 3]);
  }
  const orders = new Set(Array.from({ length: 20 }, (_, s) => createRun(TOY, { questions: ["T-1"], rng: mulberry32(s + 1) }).shuffle["T-1"].join("")));
  assert.ok(orders.size > 1);
});

test("only quiz/storage.js touches storage, and only its one key; no quiz code uses the network", () => {
  const code = [join(here, "quiz/engine.js"), join(here, "quiz/progress.js"), join(here, "quiz/index.js"), join(here, "ui/Quiz.js")];
  const forbidden = /localStorage|sessionStorage|indexedDB|document\.cookie|fetch\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|history\.(push|replace)State|location\.(href|search|hash)\s*=/;
  for (const f of code) assert.doesNotMatch(readFileSync(f, "utf8"), forbidden, f);
  const storage = readFileSync(join(here, "quiz/storage.js"), "utf8");
  assert.doesNotMatch(storage, /sessionStorage|indexedDB|document\.cookie|fetch\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource/);
  assert.equal((storage.match(/"[^"]*"/g) || []).filter((s) => /^"oauthLab/.test(s)).join(), '"oauthLabProgress"', "one key only");
  for (const m of storage.matchAll(/\.(getItem|setItem|removeItem)\(([^,)]+)/g)) assert.equal(m[2].trim(), "KEY", `${m[1]} uses the key constant`);
  // No other file of the lab may bypass storage.js for the progress key.
  const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
  for (const f of walk(here).filter((f) => /\.js$/.test(f) && !f.endsWith("quiz/storage.js"))) {
    assert.doesNotMatch(readFileSync(f, "utf8"), /oauthLabProgress/, f);
  }
  // The data modules are plain data: one object literal, no code that could run.
  for (const f of readdirSync(join(here, "quiz/data"))) {
    const text = readFileSync(join(here, "quiz/data", f), "utf8");
    const m = text.match(/^(?:\/\/.*\n)*const QUIZ = (\{[\s\S]*\});\n\nexport default QUIZ;\n$/);
    assert.ok(m, `${f} is a single data literal`);
    assert.doesNotThrow(() => JSON.parse(m[1]), `${f} is valid JSON`);
  }
});
