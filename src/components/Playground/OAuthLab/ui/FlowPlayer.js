import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, RotateCcw, Check } from "lucide-react";
import { localize, useLocale, useT } from "../../../../i18n";
import { MESSAGES } from "../i18n";
import Diagram from "./Diagram";
import SystemMap from "./SystemMap";
import Inspector from "./Inspector";
import { GlossaryContext, Rich, plain } from "./Popover";
import styles from "../OAuthLab.module.css";

function Options({ flow, values, onChange }) {
  if (!flow.options?.length) return null;
  return (
    <div className={styles.options}>
      {flow.options.map((opt) => (
        <div key={opt.id} className={styles.option} role="group" aria-label={plain(opt.label)}>
          <span className={styles.optionLabel}>{plain(opt.label)}</span>
          <div className={styles.presets}>
            {opt.choices.map((c) => (
              <button
                key={c.value}
                type="button"
                className={styles.preset}
                aria-pressed={values[opt.id] === c.value}
                onClick={() => onChange(opt.id, c.value)}
              >
                {plain(c.label)}
              </button>
            ))}
          </div>
          {opt.help && <p className={styles.optionHelp}><Rich text={opt.help} /></p>}
        </div>
      ))}
    </div>
  );
}

// Phases with one mark per step. Purely visual: the overview rows and the step
// bar do the navigating, so these marks are not separate tiny click targets.
function Progress({ flow, steps, current }) {
  const t = useT(MESSAGES);
  const groups = flow.phases
    .map((ph) => ({ ph, idx: steps.map((s, i) => (s.phase === ph.id ? i : -1)).filter((i) => i >= 0) }))
    .filter((g) => g.idx.length);
  const phase = flow.phases.find((p) => p.id === steps[current]?.phase);
  return (
    <div
      className={styles.progress}
      role="img"
      aria-label={`${t("phasesAndSteps")}: ${plain(phase?.title || "")}, ${t("stepOf", { n: current + 1, total: steps.length })}`}
    >
      {groups.map(({ ph, idx }) => (
        <div key={ph.id} className={styles.progressPhase} style={{ flexGrow: idx.length }} aria-hidden="true">
          <span className={`${styles.progressTitle} ${idx.includes(current) ? styles.progressTitleActive : ""}`}>
            {plain(ph.title)}
          </span>
          <span className={styles.progressTicks}>
            {idx.map((i) => (
              <span
                key={i}
                className={`${styles.tick} ${i < current ? styles.tickDone : ""} ${i === current ? styles.tickCurrent : ""} ${steps[i].outcome === "error" ? styles.tickError : ""}`}
              />
            ))}
          </span>
        </div>
      ))}
    </div>
  );
}

function Checklist({ flow, steps, current }) {
  const t = useT(MESSAGES);
  const securedAt = {};
  steps.forEach((s, i) => (s.secures || []).forEach((id) => {
    if (securedAt[id] === undefined) securedAt[id] = i;
  }));
  return (
    <div className={styles.checklist}>
      <p className={styles.sideTitle}>{t("securedSoFar")}</p>
      <ul>
        {flow.checklist.map((c) => {
          const at = securedAt[c.id];
          const done = at !== undefined && at <= current;
          return (
            <li key={c.id} className={done ? styles.checkDone : styles.checkOpen}>
              <span className={styles.checkBox} aria-hidden="true">{done && <Check size={14} />}</span>
              <span>
                <Rich text={c.label} />
                <span className={styles.srOnly}> ({done ? t("secured") : t("notYet")})</span>
                {done && <span className={styles.checkStep}> {t("stepN", { n: at + 1 })}</span>}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// Back / position / Next. Shown below the overview and again as a slim bar that
// stays at the bottom of the screen while the player is in view.
function StepNav({ current, total, go, sticky, live, title }) {
  const t = useT(MESSAGES);
  const last = current >= total - 1;
  return (
    <div className={sticky ? styles.stickyNav : styles.controls}>
      <button type="button" className={styles.navButton} onClick={() => go(current - 1)} disabled={current === 0}>
        <ChevronLeft size={16} aria-hidden="true" /> {t("back")}
      </button>
      <span className={styles.counter} aria-live={live ? "polite" : undefined}>
        {t("stepOf", { n: current + 1, total })}
        {sticky && title && <span className={styles.stickyTitle}>{title}</span>}
        {!sticky && title && <span className={styles.srOnly}>: {title}</span>}
      </span>
      {last ? (
        <button type="button" className={`${styles.navButton} ${styles.navPrimary}`} onClick={() => go(0)}>
          <RotateCcw size={14} aria-hidden="true" /> {t("startOver")}
        </button>
      ) : (
        <button type="button" className={`${styles.navButton} ${styles.navPrimary}`} onClick={() => go(current + 1)}>
          {t("next")} <ChevronRight size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export default function FlowPlayer({ flow: rawFlow, ctx, values, onOption, step, onStep, wide }) {
  const t = useT(MESSAGES);
  const { locale } = useLocale();
  // Steps and the option values that built them are kept together, so the
  // systems on screen always match the steps while a new build is running.
  const [built, setBuilt] = useState(null);
  const [failed, setFailed] = useState(false);
  // Selected tab in the side-by-side view; kept while stepping.
  const [tab, setTab] = useState("what");

  useEffect(() => {
    let alive = true;
    rawFlow
      .build(ctx, values)
      .then((s) => {
        if (alive) setBuilt({ values, steps: s });
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [rawFlow, ctx, values]);
  const rawSteps = built?.steps || null;

  // Flow texts are { en, de } objects; resolve them once per language.
  const flow = useMemo(() => localize(rawFlow, locale), [rawFlow, locale]);
  const steps = useMemo(() => (rawSteps ? localize(rawSteps, locale) : null), [rawSteps, locale]);

  const total = steps?.length || 0;
  const current = Math.min(step, Math.max(total - 1, 0));
  const go = useCallback((i) => onStep(Math.max(0, Math.min(total - 1, i))), [onStep, total]);

  // Arrow keys step through the flow wherever the focus is on the page: also
  // after a click elsewhere, or when the step card was rebuilt and focus fell
  // back to the page. Text fields, open popups and code blocks keep their keys.
  useEffect(() => {
    const onKey = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented) return;
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const el = e.target instanceof Element ? e.target : null;
      if (el?.closest("input, textarea, select, [contenteditable=''], [contenteditable=true], pre, [role=dialog]")) return;
      e.preventDefault();
      go(current + (e.key === "ArrowRight" ? 1 : -1));
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [go, current]);

  const parties = useMemo(() => (built ? rawFlow.parties(built.values) : []), [rawFlow, built]);

  // Keep the step in the URL within range once the number of steps is known.
  useEffect(() => {
    if (total && step > total - 1) onStep(total - 1);
  }, [step, total, onStep]);

  if (failed) return <p className={styles.errorText}>{t("keyError")}</p>;
  if (!steps) return <p className={styles.loading}>{t("preparing")}</p>;

  const s = steps[current];
  const phase = flow.phases.find((p) => p.id === s.phase);
  const isPhaseEnd = current === total - 1 || steps[current + 1].phase !== s.phase;

  return (
    <GlossaryContext.Provider value={flow.glossary || {}}>
      {/* Arrow keys move through the steps while focus is inside the player. */}
      <div className={styles.player}>
        <Options flow={flow} values={values} onChange={onOption} />
        <Progress flow={flow} steps={steps} current={current} />
        {/* Side by side (wide screens, on request): the overview on the left, the
            step in detail as tabs on the right, both columns of equal height. */}
        <div className={wide ? styles.split : undefined}>
          <div className={wide ? styles.splitLeft : undefined}>
            <div className={styles.overviewHead}>
              <p className={styles.sideTitle}>{t("overviewTitle")}</p>
              <p className={styles.note}>{t("overviewNote")}</p>
            </div>
            <Diagram parties={parties} steps={steps} current={current} onSelect={go} />
            {/* Side by side, the sticky bar below is always in view; a second
                set of buttons under the diagram would only repeat it. */}
            {!wide && <StepNav current={current} total={total} go={go} live title={plain(s.label)} />}
            <p className={styles.keyHint}>{t("keyHint")}</p>
          </div>
          <div className={wide ? styles.splitRight : undefined}>
            <p className={`${styles.sideTitle} ${styles.detailHead}`}>{t("stepInDetail", { n: current + 1 })}</p>
            {wide ? (
              <Inspector
                key={current}
                step={s}
                index={current}
                total={total}
                phase={phase}
                isPhaseEnd={isPhaseEnd}
                flow={flow}
                steps={steps}
                ctx={ctx}
                tabbed
                tab={tab}
                onTab={setTab}
                mapSlot={<SystemMap parties={parties} steps={steps} current={current} layout={flow.layout} />}
                checklistSlot={<Checklist flow={flow} steps={steps} current={current} />}
              />
            ) : (
              <>
                <div className={styles.stage}>
                  <SystemMap parties={parties} steps={steps} current={current} layout={flow.layout} />
                  <Checklist flow={flow} steps={steps} current={current} />
                </div>
                <Inspector
                  key={current}
                  step={s}
                  index={current}
                  total={total}
                  phase={phase}
                  isPhaseEnd={isPhaseEnd}
                  flow={flow}
                  steps={steps}
                  ctx={ctx}
                />
              </>
            )}
          </div>
        </div>
        <StepNav current={current} total={total} go={go} sticky live={wide} title={plain(s.label)} />
      </div>
    </GlossaryContext.Provider>
  );
}
