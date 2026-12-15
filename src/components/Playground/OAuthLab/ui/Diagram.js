import React, { useEffect, useRef } from "react";
import { PartyIcon } from "./icons";
import { useT } from "../../../../i18n";
import { centerX } from "./scrollIntoX";
import { MESSAGES } from "../i18n";
import { useParty } from "./Inspector";
import { InfoTip, plain } from "./Popover";
import styles from "../OAuthLab.module.css";

const center = (i, n) => ((i + 0.5) / n) * 100;

function Segment({ a, b, n, top, dashed, active, label, labelBelow, leg }) {
  const x1 = center(a, n);
  const x2 = center(b, n);
  const left = Math.min(x1, x2);
  const width = Math.abs(x2 - x1);
  const dir = x2 >= x1 ? styles.right : styles.left;
  return (
    <div
      className={`${styles.segment} ${dir} ${dashed ? styles.dashed : ""} ${active ? styles.segmentActive : ""}`}
      style={{ left: `${left}%`, width: `${width}%`, top }}
    >
      {label && <span className={`${styles.arrowLabel} ${labelBelow ? styles.labelBelow : ""}`}>{label}</span>}
      {active && <span className={`${styles.dot} ${leg ? styles[`leg${leg}`] : ""}`} aria-hidden="true" />}
    </div>
  );
}

function Row({ step, index, parties, status, onSelect }) {
  const n = parties.length;
  const idx = (p) => parties.indexOf(p);
  const from = idx(step.from);
  const to = idx(step.to);
  const via = step.via ? idx(step.via) : -1;
  const active = status === "current";
  const dashed = step.kind === "response";
  const twoLegs = via >= 0;

  let body;
  if (step.kind === "internal") {
    const x = center(from, n);
    body = (
      <div className={styles.process} style={{ left: `${x}%` }}>
        {plain(step.label)}
      </div>
    );
  } else if (twoLegs) {
    body = (
      <>
        <Segment a={from} b={via} n={n} top="30%" dashed={dashed} active={active} label={plain(step.label)} leg={1} />
        <div
          className={`${styles.bounce} ${active ? styles.segmentActive : ""}`}
          style={{ left: `${center(via, n)}%` }}
        />
        <Segment a={via} b={to} n={n} top="72%" dashed={dashed} active={active} leg={2} />
      </>
    );
  } else {
    body = <Segment a={from} b={to} n={n} top="58%" dashed={dashed} active={active} label={plain(step.label)} />;
  }

  const t = useT(MESSAGES);
  const party = useParty();
  const fromName = party(step.from)?.name;
  const toName = party(step.to)?.name;
  const label = plain(step.label);
  // The name starts with the visible text (number, label, "via browser"), so
  // speech input users can say what they see; the route follows.
  const visible = `${index + 1} ${label}${step.channel === "front" ? ` ${t("viaBrowser")}` : ""}`;
  const route =
    step.kind === "internal"
      ? `${t("stepN", { n: index + 1 })}: ${fromName} ${t("processes")}: ${label}`
      : `${t("stepN", { n: index + 1 })}: ${fromName} ${t("to")} ${toName}${step.via ? ` ${t("via")} ${party(step.via).name}` : ""}: ${label}`;

  return (
    <li className={`${styles.row} ${twoLegs ? styles.rowTall : ""} ${styles[status]} ${step.outcome ? styles[step.outcome] || "" : ""}`}>
      <button
        type="button"
        className={styles.rowButton}
        onClick={() => onSelect(index)}
        aria-current={active ? "step" : undefined}
        aria-label={`${visible}. ${route}`}
      >
        <span className={styles.stepNo} aria-hidden="true">{index + 1}</span>{" "}
        <span className={styles.rowCanvas} aria-hidden="true">
          {body}{" "}
          {step.channel === "front" && <span className={styles.channelTag}>{t("viaBrowser")}</span>}
        </span>
      </button>
    </li>
  );
}

export default function Diagram({ parties, steps, current, onSelect }) {
  const t = useT(MESSAGES);
  const partyOf = useParty();
  const listRef = useRef(null);
  const wrapRef = useRef(null);
  const n = parties.length;

  useEffect(() => {
    const list = listRef.current;
    const row = list?.children[current];
    if (!list || !row) return;
    const box = list.parentElement;
    const top = row.offsetTop - box.clientHeight / 2 + row.offsetHeight / 2;
    box.scrollTo({ top: Math.max(0, top), behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    const hot = row.querySelector(`.${styles.segmentActive}, .${styles.process}`);
    centerX(wrapRef.current, hot);
  }, [current]);

  return (
    <div className={styles.diagramWrap} ref={wrapRef}>
      <p className={styles.swipeHint} aria-hidden="true">{t("swipe")}</p>
      <div className={styles.diagram} role="group" aria-label={t("sequenceDiagram")}>
        <div className={styles.lanes} style={{ "--lanes": n }}>
          <span className={styles.stepNoHead} aria-hidden="true">#</span>
          <div className={styles.laneHeads}>
            {parties.map((p) => {
              const party = partyOf(p);
              const involved = steps[current] && [steps[current].from, steps[current].to, steps[current].via].includes(p);
              return (
                <div key={p} className={`${styles.laneHead} ${involved ? styles.laneHeadActive : ""}`}>
                  <span className={styles.laneIcon}>
                    <PartyIcon name={party.icon} size={20} strokeWidth={1.5} aria-hidden="true" />
                  </span>
                  <span className={styles.laneName}>{party.name}</span>
                  <span className={styles.laneRole}>
                    {party.role}
                    {party.term && <InfoTip id={party.term} label={party.name} />}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
        <div className={styles.rowsScroll}>
          <div className={styles.lifelines} style={{ "--lanes": n }} aria-hidden="true">
            {parties.map((p, i) => (
              <span key={p} style={{ left: `${center(i, n)}%` }} />
            ))}
          </div>
          <ol className={styles.rows} ref={listRef}>
            {steps.map((s, i) => (
              <Row
                key={`${s.from}-${s.to}-${i}`}
                step={s}
                index={i}
                parties={parties}
                status={i < current ? "done" : i === current ? "current" : "future"}
                onSelect={onSelect}
              />
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
