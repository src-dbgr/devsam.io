import React, { useEffect, useMemo, useRef } from "react";
import { centerX } from "./scrollIntoX";
import { useT } from "../../../../i18n";
import { MESSAGES } from "../i18n";
import { useParty } from "./Inspector";
import { InfoTip, plain } from "./Popover";
import { PartyIcon } from "./icons";
import styles from "../OAuthLab.module.css";

// The systems as an architecture sketch, not as columns. Coordinates are in a
// 1000 x 560 canvas. The SPA sits inside the browser frame, because it runs there.
const W = 1000;
const H = 560;
const CARD = { w: 190, h: 104 };

export const DEFAULT_LAYOUT = {
  user: { x: 105, y: 290 },
  browser: { frame: { x: 240, y: 60, w: 330, h: 410 } },
  spa: { x: 405, y: 290 },
  attacker: { x: 680, y: 505 },
  entra: { x: 840, y: 120 },
  api: { x: 875, y: 395 },
};

const pct = (v, of) => `${(v / of) * 100}%`;

function anchor(layout, id) {
  const l = layout[id];
  if (l.frame) return { x: l.frame.x + l.frame.w / 2, y: l.frame.y + 22, frame: true };
  return l;
}

// Point where the line from a box centre towards (tx, ty) leaves the box.
function edge(p, tx, ty, pad = 8) {
  if (p.frame) return { x: p.x, y: p.y };
  const dx = tx - p.x;
  const dy = ty - p.y;
  const hw = CARD.w / 2 + pad;
  const hh = CARD.h / 2 + pad;
  const s = Math.min(Math.abs(dx) ? hw / Math.abs(dx) : Infinity, Math.abs(dy) ? hh / Math.abs(dy) : Infinity);
  return { x: p.x + dx * s, y: p.y + dy * s };
}

function route(layout, step) {
  const a = anchor(layout, step.from);
  const b = anchor(layout, step.to);
  const mids = step.via ? [anchor(layout, step.via)] : [];
  const pts = [a, ...mids, b];
  const first = edge(a, pts[1].x, pts[1].y);
  const last = edge(b, pts[pts.length - 2].x, pts[pts.length - 2].y);
  const all = [first, ...mids.map((m) => ({ x: m.x, y: m.y })), last];
  const d = all.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  // Label on the last leg, so it never covers the browser's address bar.
  const p0 = all[all.length - 2];
  const mid = { x: (p0.x + last.x) / 2, y: (p0.y + last.y) / 2 };
  return { d, mid };
}

function Card({ id, layout, active, holds, processing, outcome }) {
  const party = useParty()(id);
  const p = layout[id];
  return (
    <div
      className={`${styles.sysCard} ${active ? styles.sysActive : ""} ${processing ? styles.sysProcessing : ""} ${outcome === "error" && active ? styles.sysError : ""}`}
      style={{ left: pct(p.x - CARD.w / 2, W), top: pct(p.y - CARD.h / 2, H), width: pct(CARD.w, W) }}
    >
      <span className={styles.sysHead}>
        <PartyIcon name={party.icon} size={18} strokeWidth={1.6} aria-hidden="true" />
        <span className={styles.sysName}>{party.name}</span>
      </span>
      <span className={styles.sysRole}>
        {party.role}
        {party.term && <InfoTip id={party.term} label={party.name} />}
      </span>
      {holds?.length > 0 && (
        <span className={styles.sysHolds}>
          {holds.map((h) => (
            <span key={h} className={styles.chip}>{plain(h)}</span>
          ))}
        </span>
      )}
      {processing && <span className={styles.sysBusy}>{processing}</span>}
    </div>
  );
}

export default function SystemMap({ parties, steps, current, layout = DEFAULT_LAYOUT }) {
  const step = steps[current];
  const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // What each system holds after the current step (cumulative).
  const holds = useMemo(() => {
    const h = {};
    steps.slice(0, current + 1).forEach((s) => {
      Object.entries(s.holds || {}).forEach(([p, items]) => {
        h[p] = [...new Set([...(h[p] || []), ...items])];
      });
    });
    return h;
  }, [steps, current]);

  // Connections already used, once per direction, with the number of their first use.
  const past = useMemo(() => {
    const seen = new Map();
    steps.slice(0, current).forEach((s, i) => {
      if (s.kind === "internal") return;
      const k = `${s.from}>${s.via || ""}>${s.to}`;
      if (!seen.has(k)) seen.set(k, { s, n: i + 1 });
    });
    return [...seen.values()];
  }, [steps, current]);

  const wrapRef = useRef(null);
  useEffect(() => {
    const wrap = wrapRef.current;
    centerX(wrap, wrap?.querySelector(`.${styles.packetLabel}, .${styles.sysProcessing}`));
  }, [current, steps]);

  const involved = new Set([step.from, step.to, step.via].filter(Boolean));
  const cur = step.kind !== "internal" ? route(layout, step) : null;
  const frame = parties.includes("browser") ? layout.browser.frame : null;
  const tone = step.outcome === "error" ? styles.toneError : "";
  const browserActive = involved.has("browser");

  const party = useParty();
  const t = useT(MESSAGES);
  const label = `${party(step.from).name}${step.kind === "internal" ? ` ${t("processes")}` : ` ${t("to")} ${party(step.to).name}`}${step.via ? ` ${t("via")} ${party(step.via).name}` : ""}: ${plain(step.label)}`;

  return (
    <div className={styles.mapWrap} ref={wrapRef}>
      <div className={`${styles.map} ${tone}`} role="group" aria-label={t("systemMap", { n: current + 1, label })}>
        {frame && (
          <div
            className={`${styles.browserFrame} ${browserActive ? styles.sysActive : ""}`}
            style={{ left: pct(frame.x, W), top: pct(frame.y, H), width: pct(frame.w, W), height: pct(frame.h, H) }}
          >
            <span className={styles.browserBar}>
              <span className={styles.browserDots} aria-hidden="true" />
              <span className={styles.sysName}>Browser</span>
              <span className={styles.sysRole}>
                {t("browserRole")}
                <InfoTip id="user-agent" label="Browser" />
              </span>
            </span>
            {holds.browser?.length > 0 && (
              <span className={`${styles.sysHolds} ${styles.browserHolds}`}>
                {holds.browser.map((h) => <span key={h} className={styles.chip}>{plain(h)}</span>)}
              </span>
            )}
          </div>
        )}

        <svg className={styles.mapSvg} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <marker id="oauth-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" className={styles.markerHot} />
            </marker>
            <marker id="oauth-arrow-past" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" className={styles.markerPast} />
            </marker>
          </defs>
          {past.map(({ s }) => (
            <path key={`${s.from}-${s.via}-${s.to}`} d={route(layout, s).d} className={styles.pastPath} markerEnd="url(#oauth-arrow-past)" />
          ))}
          {cur && (
            <>
              <path id="oauth-current" d={cur.d} className={`${styles.curPath} ${step.kind === "response" ? styles.dashedPath : ""}`} markerEnd="url(#oauth-arrow)" />
              {!reduce && (
                <circle r="7" className={styles.packet}>
                  <animateMotion dur="1.8s" repeatCount="indefinite" path={cur.d} />
                </circle>
              )}
            </>
          )}
        </svg>

        {past.map(({ s, n }) => {
          const r = route(layout, s);
          return (
            <span key={`n-${s.from}-${s.via}-${s.to}`} className={styles.pastNo} style={{ left: pct(r.mid.x, W), top: pct(r.mid.y, H) }} aria-hidden="true">
              {n}
            </span>
          );
        })}

        {parties
          .filter((p) => p !== "browser")
          .map((p) => (
            <Card
              key={p}
              id={p}
              layout={layout}
              active={involved.has(p)}
              holds={holds[p]}
              processing={step.kind === "internal" && step.from === p ? plain(step.label) : null}
              outcome={step.outcome}
            />
          ))}

        {cur && (
          <span className={styles.packetLabel} style={{ left: pct(cur.mid.x, W), top: pct(cur.mid.y, H) }}>
            <span className={styles.packetNo}>{current + 1}</span>
            {plain(step.label)}
            {step.carries && <span className={styles.packetCarries}>{plain(step.carries)}</span>}
          </span>
        )}
      </div>
    </div>
  );
}
