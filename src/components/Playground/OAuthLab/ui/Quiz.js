import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, BookOpen, Check, CircleCheck, CircleX, GraduationCap, Info, RotateCcw, X as XIcon } from "lucide-react";
import { localize, useLocale, useT } from "../../../../i18n";
import { loadQuiz, runSize } from "../quiz";
import { addDays, dueObjectives, localDate, pickReview } from "../quiz/progress";
import { advance, answer, createRun, current, isDone, progress, results } from "../quiz/engine";
import { MESSAGES } from "../i18n";
import { Rich } from "./Popover";
import styles from "../OAuthLab.module.css";

// The quiz of one flow (or the cross-flow quiz). The run lives in the lab's memory
// (run/onRun), so it survives a jump into the lab and back; nothing is stored or sent.
//   quizId       flow id or "cross"
//   run, onRun   the run state of this quiz, kept by the lab
//   flowTitle(id) → title of a flow, for links into the lab
//   onOpenLab(target) jumps to a flow step ({ flow, step, opts }) or the overview

// Inline markup used in the quiz texts: `code`, *emphasis* and [[glossary terms]].
function QText({ text }) {
  if (!text) return null;
  const parts = String(text).split(/(`[^`]+`)/g);
  return parts.map((p, i) => {
    if (p.startsWith("`") && p.endsWith("`") && p.length > 1) return <code key={i} className={styles.quizCode}>{p.slice(1, -1)}</code>;
    const em = p.split(/((?:^|(?<=\s))\*[^*\s][^*]*?[^*\s]\*(?=[\s.,;:!?)]|$))/g);
    return em.map((e, j) =>
      /^\*[^*]+\*$/.test(e) ? <em key={`${i}-${j}`}>{e.slice(1, -1)}</em> : <Rich key={`${i}-${j}`} text={e} />
    );
  });
}

// A text with an inline numbered sequence ("… 1. … 2. …") becomes a list.
function Paragraphs({ text }) {
  if (!text) return null;
  if (/(^|\s)1\. \S[\s\S]*\s2\. \S/.test(text)) {
    const [head, ...items] = text.split(/\s(?=\d+\. \S)/);
    const lead = /^1\. /.test(head) ? null : head;
    const list = lead ? items : [head, ...items];
    return (
      <>
        {lead && <p><QText text={lead} /></p>}
        <ol className={styles.quizSteps}>
          {list.map((it) => <li key={it}><QText text={it.replace(/^\d+\. /, "")} /></li>)}
        </ol>
      </>
    );
  }
  return <p><QText text={text} /></p>;
}

// Explanations refer to options as "(B)"; options are shown in a shuffled order with
// new letters, so the references are rewritten to the shown letters.
const relabel = (text, map) => (text ? text.replace(/\(([A-E])\)/g, (m, k) => (map[k] ? `(${map[k]})` : m)) : text);
const LETTERS = "ABCDE";

function LabLinks({ targets, flowTitle, onOpenLab }) {
  const t = useT(MESSAGES);
  if (!targets?.length) return null;
  return (
    <p className={styles.quizLab}>
      <span>{t("quizInLab")}</span>{" "}
      {targets.slice(0, 3).map((tg, i) => (
        <React.Fragment key={i}>
          {i > 0 && " · "}
          <button type="button" className={styles.linkButton} onClick={() => onOpenLab(tg)}>
            {tg.overview ? t("quizStartHere") : t("quizStep", { flow: flowTitle(tg.flow), n: tg.step })}
          </button>
        </React.Fragment>
      ))}
    </p>
  );
}

function CodeBlocks({ code }) {
  if (!code) return null;
  return code.map((c, i) => (
    <pre key={i} className={styles.quizPre} tabIndex={0}>
      <code>{c.text}</code>
    </pre>
  ));
}

function Lesson({ lesson, deep, objective, onContinue, flowTitle, onOpenLab, headingRef }) {
  const t = useT(MESSAGES);
  return (
    <div className={styles.quizLesson}>
      <p className={styles.quizTag}><BookOpen size={16} aria-hidden="true" /> {t(deep ? "lessonTagDeep" : "lessonTag")}</p>
      <h3 className={styles.quizHeading} ref={headingRef} tabIndex={-1}>{lesson.title}</h3>
      <p className={styles.quizMuted}>{t("lessonIntro", { objective: objective.text })}</p>
      <Paragraphs text={lesson.core} />
      <div className={styles.quizPitfalls}>
        <p className={styles.quizLabel}>{t("lessonPitfalls")}</p>
        <ul>{lesson.pitfalls.map((p) => <li key={p}><QText text={p} /></li>)}</ul>
      </div>
      <div className={`${styles.achieved} ${styles.quizTakeaway}`}>
        <GraduationCap size={18} aria-hidden="true" />
        <p><strong>{t("lessonTakeaway")}</strong> <QText text={lesson.takeaway} /></p>
      </div>
      {deep ? (
        <div className={styles.quizDeep}>
          <p className={styles.quizLabel}>{t("lessonDeep")}</p>
          <Paragraphs text={lesson.deep} />
        </div>
      ) : (
        <details className={styles.quizDeepToggle}>
          <summary>{t("lessonDeep")}</summary>
          <Paragraphs text={lesson.deep} />
        </details>
      )}
      <LabLinks targets={lesson.lab} flowTitle={flowTitle} onOpenLab={onOpenLab} />
      <div className={styles.quizActions}>
        <button type="button" className={`${styles.navButton} ${styles.navPrimary}`} onClick={onContinue}>
          {t("lessonContinue")}
        </button>
      </div>
    </div>
  );
}

function Question({ run, item, question, locale, onAnswer, onNext, flowTitle, onOpenLab, headingRef, isLast, onAnnounce }) {
  const t = useT(MESSAGES);
  const q = useMemo(() => localize(question, locale), [question, locale]);
  const perm = run.shuffle[question.id];
  const fb = run.feedback;
  const [choice, setChoice] = useState(() => (question.type === "order" ? perm : question.type === "multi" ? [] : null));
  const feedbackRef = useRef(null);
  // Only a new answer moves the focus to the verdict, not a remount that shows an
  // earlier one (switching flows and back).
  const fbAtMount = useRef(fb);
  useEffect(() => {
    if (fb && fb !== fbAtMount.current) feedbackRef.current?.focus();
  }, [fb]);
  // After a move, the moved item's button keeps the focus (or its other button at the
  // ends of the list), and the new position is announced.
  const orderRef = useRef(null);
  const [moved, setMoved] = useState(null);
  useEffect(() => {
    if (!moved || !orderRef.current) return;
    const buttons = [...orderRef.current.querySelectorAll(`[data-item="${moved.idx}"] button`)];
    const target = buttons.find((b) => b.dataset.dir === moved.dir && !b.disabled) || buttons.find((b) => !b.disabled);
    target?.focus();
  }, [moved]);
  const { done, total } = progress(run);

  // Shown letter per original key.
  const shown = question.type === "order" ? [] : perm.map((i) => q.options[i]);
  const letterOf = Object.fromEntries(shown.map((o, i) => [o.key, LETTERS[i]]));
  const response = fb ? fb.response : choice;
  const canCheck = question.type === "single" ? !!choice : question.type === "multi" ? choice.length > 0 : true;
  const name = `quiz-${question.id}`;

  const move = (from, to) => {
    if (to < 0 || to >= choice.length) return;
    const next = [...choice];
    [next[from], next[to]] = [next[to], next[from]];
    setChoice(next);
    setMoved({ idx: choice[from], dir: to < from ? "up" : "down" });
    onAnnounce(t("quizMoved", { n: to + 1 }));
  };

  return (
    <div className={styles.quizQuestion}>
      <p className={styles.quizProgress}>
        <span>{t("quizQuestionOf", { n: done + (fb ? 0 : 1), total })}</span>
        {item.extra && <span className={styles.quizTag}><RotateCcw size={14} aria-hidden="true" /> {t("quizSecondChance")}</span>}
      </p>
      <h3 className={styles.quizHeading} ref={headingRef} tabIndex={-1}><QText text={q.prompt} /></h3>
      <CodeBlocks code={q.code} />

      {question.type === "order" ? (
        <>
          <p className={styles.quizHint}>{t("quizOrderHint")}</p>
          <ol className={styles.quizOrder} ref={orderRef}>
            {response.map((idx, pos) => {
              const ok = fb && idx === pos;
              return (
                <li key={idx} data-item={idx} className={fb ? (ok ? styles.quizRight : styles.quizWrongItem) : undefined}>
                  <span className={styles.quizOrderText}><QText text={q.items[idx]} /></span>
                  {!fb && (
                    <span className={styles.quizOrderButtons}>
                      <button type="button" className={styles.quizIconButton} data-dir="up" onClick={() => move(pos, pos - 1)} disabled={pos === 0} aria-label={t("quizMoveUp", { n: pos + 1 })}>
                        <ArrowUp size={16} aria-hidden="true" />
                      </button>
                      <button type="button" className={styles.quizIconButton} data-dir="down" onClick={() => move(pos, pos + 1)} disabled={pos === response.length - 1} aria-label={t("quizMoveDown", { n: pos + 1 })}>
                        <ArrowDown size={16} aria-hidden="true" />
                      </button>
                    </span>
                  )}
                  {fb && (ok ? <Check size={16} className={styles.ok} aria-label={t("quizInPlace")} /> : <XIcon size={16} className={styles.bad} aria-label={t("quizOutOfPlace")} />)}
                </li>
              );
            })}
          </ol>
        </>
      ) : (
        <fieldset className={styles.quizOptions} disabled={!!fb}>
          <legend className={styles.quizHint}>{t(question.type === "multi" ? "quizPickAll" : "quizPickOne")}</legend>
          {shown.map((o) => {
            const picked = question.type === "multi" ? response.includes(o.key) : response === o.key;
            let state = "";
            if (fb && o.correct) state = styles.quizRight;
            else if (fb && picked) state = styles.quizWrongItem;
            return (
              <label key={o.key} className={`${styles.quizOption} ${picked ? styles.quizPicked : ""} ${state}`}>
                <input
                  type={question.type === "multi" ? "checkbox" : "radio"}
                  name={name}
                  value={o.key}
                  checked={picked}
                  onChange={() =>
                    setChoice(question.type === "multi" ? (picked ? choice.filter((k) => k !== o.key) : [...choice, o.key]) : o.key)
                  }
                />
                <span className={styles.quizLetter} aria-hidden="true">{letterOf[o.key]}</span>
                <span className={styles.quizOptionText}>
                  <QText text={o.text} />
                  {fb && o.correct && <span className={styles.quizMark}><CircleCheck size={15} aria-hidden="true" /> {t(picked ? "quizRightPicked" : "quizRightMissed")}</span>}
                  {fb && picked && !o.correct && <span className={styles.quizMark}><CircleX size={15} aria-hidden="true" /> {t("quizIsWrong")}</span>}
                  {fb && picked && !o.correct && o.whyNot && <span className={styles.quizWhyNot}><QText text={relabel(o.whyNot, letterOf)} /></span>}
                </span>
              </label>
            );
          })}
        </fieldset>
      )}

      {!fb ? (
        <div className={styles.quizActions}>
          <button type="button" className={`${styles.navButton} ${styles.navPrimary}`} disabled={!canCheck} onClick={() => onAnswer(choice)}>
            {t("quizCheck")}
          </button>
        </div>
      ) : (
        <div className={`${styles.quizFeedback} ${fb.correct ? styles.quizFeedbackOk : styles.quizFeedbackBad}`}>
          <p className={styles.quizVerdict} ref={feedbackRef} tabIndex={-1}>
            {fb.correct ? <CircleCheck size={20} aria-hidden="true" /> : <CircleX size={20} aria-hidden="true" />}
            {t(fb.correct ? "quizCorrect" : "quizWrong")}
          </p>
          {question.type === "order" && !fb.correct && (
            <>
              <p className={styles.quizLabel}>{t("quizRightOrder")}</p>
              <ol className={styles.quizSteps}>{q.items.map((it) => <li key={it}><QText text={it} /></li>)}</ol>
            </>
          )}
          <Paragraphs text={relabel(q.explanation, letterOf)} />
          {question.type === "order" && !fb.correct && q.whyNot.length > 0 && (
            <>
              <p className={styles.quizLabel}>{t("quizOrderMistakes")}</p>
              <ul>{q.whyNot.map((w) => <li key={w}><QText text={w} /></li>)}</ul>
            </>
          )}
          {!fb.correct && <p className={styles.quizMuted}>{t("quizComesBack")}</p>}
          <LabLinks targets={q.lab} flowTitle={flowTitle} onOpenLab={onOpenLab} />
          {q.source && <p className={styles.quizSource}>{t("quizSource")} {q.source}</p>}
          <div className={styles.quizActions}>
            <button type="button" className={`${styles.navButton} ${styles.navPrimary}`} onClick={onNext}>
              {t(isLast ? "quizShowResults" : "quizNext")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Results({ run, quiz, locale, onRestart, onRetry, flowTitle, onOpenLab, headingRef }) {
  const t = useT(MESSAGES);
  const res = results(run);
  const lq = useMemo(() => localize(quiz, locale), [quiz, locale]);
  const missedCount = res.missed.length;
  const madeUp = Object.values(res.objectives).filter((s) => s === "madeUp").length;
  const asked = run.log.filter((e) => e.kind === "question");
  const STATUS = { correct: ["statusCorrect", CircleCheck, styles.ok], madeUp: ["statusMadeUp", RotateCcw, styles.ok], open: ["statusOpen", CircleX, styles.bad] };
  const wrongFirst = Object.entries(run.first).filter(([, ok]) => !ok).map(([id]) => id);

  // Letters as shown in this run, so "(B)" in an explanation matches what the user saw.
  const lettersOf = (question) =>
    question.type === "order" ? {} : Object.fromEntries(run.shuffle[question.id].map((i, pos) => [question.options[i].key, LETTERS[pos]]));
  const answerText = (question, response, letters) => {
    const lqq = lq.questions.find((x) => x.id === question.id);
    if (question.type === "order") return response.map((i) => lqq.items[i]).join(" → ");
    const keys = (Array.isArray(response) ? [...response] : [response]).sort((a, b) => letters[a].localeCompare(letters[b]));
    return keys.map((k) => `${letters[k]}. ${lqq.options.find((o) => o.key === k)?.text}`).join(" · ");
  };
  const rightText = (question, letters) => {
    const lqq = lq.questions.find((x) => x.id === question.id);
    if (question.type === "order") return lqq.items.join(" → ");
    return lqq.options.filter((o) => o.correct).sort((a, b) => letters[a.key].localeCompare(letters[b.key])).map((o) => `${letters[o.key]}. ${o.text}`).join(" · ");
  };

  return (
    <div className={styles.quizResults}>
      <h3 className={styles.quizHeading} ref={headingRef} tabIndex={-1}>{t("resultsTitle")}</h3>
      <p className={styles.quizScore}>
        {t("resultsScore", { score: res.score, total: res.total, pct: res.pct })}
        {res.grade && <strong className={styles.quizGrade}> {t(`grade_${res.grade}`)}</strong>}
      </p>
      {missedCount > 0 && <p>{t("resultsMadeUp", { n: madeUp, m: missedCount })}</p>}

      <h4 className={styles.quizSubheading}>{t("resultsByTopic")}</h4>
      <ul className={styles.quizTopics}>
        {lq.objectives.filter((o) => res.objectives[o.id]).map((o) => {
          const [label, Icon, cls] = STATUS[res.objectives[o.id]];
          const lesson = lq.lessons[o.id];
          return (
            <li key={o.id}>
              <span className={`${styles.quizStatus} ${cls}`}><Icon size={16} aria-hidden="true" /> {t(label)}</span>
              <span>{o.text}</span>
              {res.objectives[o.id] === "open" && (
                <details className={styles.quizDeepToggle}>
                  <summary>{t("resultsLesson")}</summary>
                  <Paragraphs text={lesson.core} />
                  <p><strong>{t("lessonTakeaway")}</strong> <QText text={lesson.takeaway} /></p>
                  <Paragraphs text={lesson.deep} />
                  <LabLinks targets={lesson.lab} flowTitle={flowTitle} onOpenLab={onOpenLab} />
                </details>
              )}
            </li>
          );
        })}
      </ul>

      <details className={styles.quizDeepToggle}>
        <summary>{t("resultsQuestions")}</summary>
        <ol className={styles.quizReview}>
          {asked.map((e, i) => {
            const question = quiz.questions.find((x) => x.id === e.qid);
            const lqq = lq.questions.find((x) => x.id === e.qid);
            const letters = lettersOf(question);
            return (
              <li key={`${e.qid}-${i}`}>
                <p className={styles.quizReviewHead}>
                  {e.correct ? <CircleCheck size={16} className={styles.ok} aria-label={t("quizIsRight")} /> : <CircleX size={16} className={styles.bad} aria-label={t("quizIsWrong")} />}
                  <QText text={lqq.prompt} />
                </p>
                {!e.correct && <p><span className={styles.quizLabel}>{t("yourAnswer")}</span> <QText text={answerText(question, e.response, letters)} /></p>}
                <p><span className={styles.quizLabel}>{t("rightAnswer")}</span> <QText text={rightText(question, letters)} /></p>
                <Paragraphs text={relabel(lqq.explanation, letters)} />
              </li>
            );
          })}
        </ol>
      </details>

      <div className={styles.quizActions}>
        <button type="button" className={`${styles.navButton} ${styles.navPrimary}`} onClick={onRestart}>{t("quizAgain")}</button>
        {wrongFirst.length > 0 && (
          <button type="button" className={styles.navButton} onClick={() => onRetry(wrongFirst)}>{t("quizRetryWrong")}</button>
        )}
      </div>
    </div>
  );
}

// The notice, and the switch for remembering progress in this browser (off by default).
function ProgressSwitch({ memory, onToggle, onDelete }) {
  const t = useT(MESSAGES);
  const id = useId();
  const on = memory.record !== null;
  return (
    <div className={styles.quizProgressBox}>
      <p className={styles.quizNoticeText}>
        <Info size={16} aria-hidden="true" />
        <span>
          {t("quizNotice")} <Link href="/privacy" prefetch={false}>{t("privacyLink")}</Link>
        </span>
      </p>
      <div className={styles.quizSwitchRow}>
        <input id={id} type="checkbox" checked={on} disabled={!memory.available} onChange={(e) => onToggle(e.target.checked)} aria-describedby={`${id}-hint`} />
        <label htmlFor={id}>{t("progressSwitch")}</label>
        {on && (
          <button type="button" className={styles.linkButton} onClick={onDelete}>
            {t("progressDelete")}
          </button>
        )}
      </div>
      <p id={`${id}-hint`} className={styles.quizMuted}>{t(memory.available === false ? "progressBlocked" : "progressHint")}</p>
      <p role="status" className={styles.errorText}>
        {memory.saveFailed ? t("progressSaveFailed") : memory.enableFailed ? t("progressEnableFailed") : ""}
      </p>
    </div>
  );
}

// "Next review" for this quiz: the earliest due date of its (still existing) objectives.
function nextReview(record, quiz, today) {
  if (!record || !quiz) return null;
  const known = quiz.objectives.map((o) => `${quiz.id}:${o.id}`);
  const dues = Object.entries(record.objectives).filter(([k]) => known.includes(k)).map(([, e]) => e.due);
  if (!dues.length) return null;
  const first = dues.sort()[0];
  let days = 0;
  while (days < 400 && addDays(today, days) < first) days++;
  return { days, count: dues.filter((d) => d === first).length };
}

export default function Quiz({ quizId, run, onRun, flowTitle, onOpenLab, title, lead, memory, onRunEnd }) {
  const t = useT(MESSAGES);
  const { locale } = useLocale();
  const [quiz, setQuiz] = useState(null);
  const [error, setError] = useState(false);
  const headingRef = useRef(null);
  const [announce, setAnnounce] = useState("");

  useEffect(() => {
    let alive = true;
    loadQuiz(quizId).then((q) => alive && setQuiz(q)).catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, [quizId]);

  const item = run ? current(run) : null;
  const done = run ? isDone(run) : false;
  const position = run ? `${run.pos}-${!!run.feedback}-${done}` : "start";
  // After moving on, focus goes to the new heading, so keyboard and screen reader
  // users land on the next question, lesson or the result.
  // A run that already existed when the section mounted (back from the lab) does not
  // take the focus.
  const mounted = useRef(false);
  useEffect(() => {
    const first = !mounted.current;
    mounted.current = true;
    if (first && run) return;
    if (run && !run.feedback) headingRef.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [position]);

  const lquiz = useMemo(() => (quiz ? localize(quiz, locale) : null), [quiz, locale]);
  const size = runSize(quizId);

  const start = (questions, mode = "normal") => {
    onRun(createRun(quiz, questions ? { questions, mode } : { size }));
    setAnnounce("");
  };
  const today = localDate();
  const due = memory.record && quiz ? dueObjectives(memory.record, today, quizId, quiz.objectives.map((o) => o.id)) : [];
  const review = () => {
    const ids = pickReview(quiz, memory.record, today, Math.random);
    if (ids.length) start(ids, "review");
  };
  const upcoming = nextReview(memory.record, quiz, today);
  const whenText = upcoming && (upcoming.days <= 0 ? t("whenToday") : upcoming.days === 1 ? t("whenTomorrow") : t("whenDays", { n: upcoming.days }));
  const reviewOffer = due.length > 0 && (
    <div className={styles.quizReviewOffer}>
      <p>{t(due.length === 1 ? "reviewDueOne" : "reviewDue", { n: due.length })}</p>
      <button type="button" className={`${styles.navButton} ${styles.navPrimary}`} onClick={review}>
        {t("reviewNow")}
      </button>
    </div>
  );

  const onAnswer = (response) => {
    const next = answer(run, response);
    onRun(next);
    setAnnounce(t(next.feedback.correct ? "quizCorrect" : "quizWrong"));
  };
  // Moving on clears the live region, so the same verdict twice in a row is read again;
  // the end of a run announces the score, whether it ends with a question or a lesson.
  const moveOn = () => {
    const next = advance(run);
    onRun(next);
    if (isDone(next)) {
      const r = results(next);
      setAnnounce(t("resultsScore", { score: r.score, total: r.total, pct: r.pct }));
      onRunEnd(next);
    } else setAnnounce("");
  };

  let body;
  if (error) body = <p className={styles.errorText}>{t("quizLoadError")}</p>;
  else if (!quiz) body = <p className={styles.loading}>{t("quizLoading")}</p>;
  else if (!run)
    body = (
      <div className={styles.quizStart}>
        {reviewOffer}
        <p>{t("quizHow", { n: Math.min(size, quiz.questions.length), pool: quiz.questions.length })}</p>
        <div className={styles.quizActions}>
          <button type="button" className={`${styles.navButton} ${styles.navPrimary}`} onClick={() => start()}>
            {t("quizStart")}
          </button>
        </div>
      </div>
    );
  else if (done)
    body = (
      <Results
        run={run}
        quiz={quiz}
        locale={locale}
        onRestart={() => start()}
        onRetry={(ids) => start(ids, "retry")}
        flowTitle={flowTitle}
        onOpenLab={onOpenLab}
        headingRef={headingRef}
      />
    );
  else if (item.kind === "lesson")
    body = (
      <Lesson
        key={`lesson-${run.pos}`}
        lesson={lquiz.lessons[item.objective]}
        objective={lquiz.objectives.find((o) => o.id === item.objective)}
        deep={item.deep}
        onContinue={moveOn}
        flowTitle={flowTitle}
        onOpenLab={onOpenLab}
        headingRef={headingRef}
      />
    );
  else {
    const question = quiz.questions.find((x) => x.id === item.qid);
    body = (
      <Question
        key={`q-${run.pos}`}
        run={run}
        item={item}
        question={question}
        locale={locale}
        onAnswer={onAnswer}
        onNext={moveOn}
        onAnnounce={setAnnounce}
        flowTitle={flowTitle}
        onOpenLab={onOpenLab}
        headingRef={headingRef}
        isLast={run.pos + 1 >= run.queue.length}
      />
    );
  }

  return (
    <section className={`${styles.chapter} ${styles.quiz}`} aria-labelledby={`quiz-title-${quizId}`} id={`quiz-${quizId}`}>
      <div className={styles.chapterHeader}>
        <h2 id={`quiz-title-${quizId}`} className={styles.chapterTitle} tabIndex={-1}>{title}</h2>
      </div>
      {lead && <p className={styles.lead}>{lead}</p>}
      <ProgressSwitch memory={memory} onToggle={memory.onToggle} onDelete={memory.onDelete} />
      {body}
      {run && done && upcoming && <p className={styles.quizNextReview}>{t(upcoming.count === 1 ? "nextReviewOne" : "nextReview", { when: whenText, n: upcoming.count })}</p>}
      {run && done && reviewOffer}
      <p className={styles.srOnly} aria-live="polite">{announce}</p>
    </section>
  );
}
