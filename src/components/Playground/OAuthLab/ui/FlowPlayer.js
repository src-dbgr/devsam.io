import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, RotateCcw, Check } from "lucide-react";
import Diagram from "./Diagram";
import SystemMap from "./SystemMap";
import Inspector from "./Inspector";
import styles from "../OAuthLab.module.css";

function Options({ flow, values, onChange }) {
  if (!flow.options?.length) return null;
  return (
    <div className={styles.options}>
      {flow.options.map((opt) => (
        <div key={opt.id} className={styles.option} role="group" aria-label={opt.label}>
          <span className={styles.optionLabel}>{opt.label}</span>
          <div className={styles.presets}>
            {opt.choices.map((c) => (
              <button
                key={c.value}
                type="button"
                className={styles.preset}
                aria-pressed={values[opt.id] === c.value}
                onClick={() => onChange(opt.id, c.value)}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function Progress({ flow, steps, current, onSelect }) {
  const groups = flow.phases
    .map((ph) => ({ ph, idx: steps.map((s, i) => (s.phase === ph.id ? i : -1)).filter((i) => i >= 0) }))
    .filter((g) => g.idx.length);
  return (
    <nav className={styles.progress} aria-label="Phases and steps">
      {groups.map(({ ph, idx }) => (
        <div key={ph.id} className={styles.progressPhase} style={{ flexGrow: idx.length }}>
          <span className={`${styles.progressTitle} ${idx.includes(current) ? styles.progressTitleActive : ""}`}>
            {ph.title}
          </span>
          <span className={styles.progressTicks}>
            {idx.map((i) => (
              <button
                key={i}
                type="button"
                className={`${styles.tick} ${i < current ? styles.tickDone : ""} ${i === current ? styles.tickCurrent : ""} ${steps[i].outcome === "error" ? styles.tickError : ""}`}
                onClick={() => onSelect(i)}
                aria-label={`Go to step ${i + 1}`}
                aria-current={i === current ? "step" : undefined}
              />
            ))}
          </span>
        </div>
      ))}
    </nav>
  );
}

function Checklist({ flow, steps, current }) {
  const securedAt = {};
  steps.forEach((s, i) => (s.secures || []).forEach((id) => {
    if (securedAt[id] === undefined) securedAt[id] = i;
  }));
  return (
    <div className={styles.checklist}>
      <p className={styles.sideTitle}>Secured so far</p>
      <ul>
        {flow.checklist.map((c) => {
          const at = securedAt[c.id];
          const done = at !== undefined && at <= current;
          return (
            <li key={c.id} className={done ? styles.checkDone : styles.checkOpen}>
              <span className={styles.checkBox} aria-hidden="true">{done && <Check size={14} />}</span>
              <span>
                {c.label}
                <span className={styles.srOnly}>{done ? " (secured)" : " (not yet)"}</span>
                {done && <span className={styles.checkStep}> step {at + 1}</span>}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function FlowPlayer({ flow, ctx, values, onOption, step, onStep }) {
  const [steps, setSteps] = useState(null);

  useEffect(() => {
    let alive = true;
    flow.build(ctx, values).then((s) => {
      if (alive) setSteps(s);
    });
    return () => {
      alive = false;
    };
  }, [flow, ctx, values]);

  const total = steps?.length || 0;
  const current = Math.min(step, Math.max(total - 1, 0));
  const go = useCallback((i) => onStep(Math.max(0, Math.min(total - 1, i))), [onStep, total]);

  const onKey = (e) => {
    if (e.target.closest("button[aria-pressed], pre, input")) return;
    if (e.key === "ArrowRight") { e.preventDefault(); go(current + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(current - 1); }
  };

  const parties = useMemo(() => flow.parties(values), [flow, values]);

  if (!steps) return <p className={styles.loading}>Preparing keys and tokens…</p>;

  const s = steps[current];
  const phase = flow.phases.find((p) => p.id === s.phase);
  const isPhaseEnd = current === total - 1 || steps[current + 1].phase !== s.phase;

  return (
    // Arrow keys move through the steps while focus is inside the player.
    <div className={styles.player} onKeyDown={onKey}>
      <Options flow={flow} values={values} onChange={onOption} />
      <Progress flow={flow} steps={steps} current={current} onSelect={go} />
      <div className={styles.overviewHead}>
        <p className={styles.sideTitle}>The whole flow at a glance</p>
        <p className={styles.note}>Every message in order, one column per system. The marked row is where you are; click any row to jump there.</p>
      </div>
      <Diagram parties={parties} steps={steps} current={current} onSelect={go} />
      <div className={styles.controls}>
        <button type="button" className={styles.navButton} onClick={() => go(current - 1)} disabled={current === 0}>
          <ChevronLeft size={18} aria-hidden="true" /> Back
        </button>
        <span className={styles.counter} aria-live="polite">
          Step {current + 1} of {total}
        </span>
        {current < total - 1 ? (
          <button type="button" className={`${styles.navButton} ${styles.navPrimary}`} onClick={() => go(current + 1)}>
            Next <ChevronRight size={18} aria-hidden="true" />
          </button>
        ) : (
          <button type="button" className={`${styles.navButton} ${styles.navPrimary}`} onClick={() => go(0)}>
            <RotateCcw size={16} aria-hidden="true" /> Start over
          </button>
        )}
      </div>
      <p className={styles.keyHint}>Tip: use the arrow keys ← → to step through.</p>
      <p className={`${styles.sideTitle} ${styles.detailHead}`}>Step {current + 1} in detail</p>
      <div className={styles.stage}>
        <SystemMap parties={parties} steps={steps} current={current} layout={flow.layout} />
        <Checklist flow={flow} steps={steps} current={current} />
      </div>
      <Inspector
        step={s}
        index={current}
        total={total}
        phase={phase}
        isPhaseEnd={isPhaseEnd}
        flow={flow}
        steps={steps}
        ctx={ctx}
      />
    </div>
  );
}
