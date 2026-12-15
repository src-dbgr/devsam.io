import React, { useState } from "react";
import { ArrowRight, CircleCheck, ShieldCheck } from "lucide-react";
import { localize, useLocale, useT } from "../../../../i18n";
import { sha256B64url } from "../engine/crypto";
import { PARTIES } from "../engine/world";
import { MESSAGES } from "../i18n";
import JwtViewer, { OpaqueValue, SignatureCheck } from "./JwtViewer";
import { Rich, Term, plain } from "./Popover";
import styles from "../OAuthLab.module.css";

export function useParty() {
  const { locale } = useLocale();
  return (id) => localize(PARTIES[id], locale);
}

function PkceWidget({ pkce, server, holder }) {
  const t = useT(MESSAGES);
  const [hash, setHash] = useState(null);
  const compute = async () => setHash(await sha256B64url(pkce.verifier));
  return (
    <div className={styles.widget}>
      <p className={styles.widgetTitle}>{server ? t("pkceDoWhatEntraDoes") : t("pkceCheckYourself")}</p>
      <dl className={styles.kv}>
        <dt>{server ? t("pkceVerifierLabelServer") : t("pkceVerifierLabel", { holder: plain(holder) || t("theBrowser") })}</dt>
        <dd className={styles.mono}>{pkce.verifier}</dd>
        <dt>{server ? t("pkceChallengeLabelServer") : t("pkceChallengeLabel")}</dt>
        <dd className={styles.mono}>{pkce.challenge}</dd>
      </dl>
      <button type="button" className={styles.pill} onClick={compute}>
        {t("pkceCompute")}
      </button>
      {hash && (
        <p className={`${styles.sigResult} ${hash === pkce.challenge ? styles.ok : styles.bad}`} role="status">
          <CircleCheck size={18} aria-hidden="true" />
          <span>
            <span className={styles.mono}>{hash}</span>
            {hash === pkce.challenge ? t("pkceMatch") : t("pkceNoMatch")}
          </span>
        </p>
      )}
    </div>
  );
}

function JwksWidget({ jwk }) {
  const t = useT(MESSAGES);
  return (
    <div className={styles.widget}>
      <p className={styles.widgetTitle}>{t("jwksTitle")}</p>
      <dl className={styles.kv}>
        <dt>{t("jwksKid")}</dt>
        <dd className={styles.mono}>{jwk.kid}</dd>
        <dt>{t("jwksN")}</dt>
        <dd className={styles.mono}>{jwk.n}</dd>
        <dt>{t("jwksE")}</dt>
        <dd className={styles.mono}>{jwk.e} (= 65537)</dd>
      </dl>
    </div>
  );
}

// New terms of this step as chips; each opens its explanation.
function Terms({ ids }) {
  const t = useT(MESSAGES);
  if (!ids?.length) return null;
  return (
    <div className={styles.terms}>
      <p className={styles.sideTitle}>{t("newHere")}</p>
      <ul className={styles.termChips}>
        {ids.map((id) => (
          <li key={id}><Term id={id} /></li>
        ))}
      </ul>
    </div>
  );
}

// step.fields: [{ name, text }] explains the values of the message one by one.
function Fields({ fields }) {
  const t = useT(MESSAGES);
  if (!fields?.length) return null;
  return (
    <div className={styles.fields}>
      <p className={styles.sideTitle}>{t("fieldsTitle")}</p>
      <dl>
        {fields.map((f) => (
          <div key={f.name}>
            <dt><code>{plain(f.name)}</code></dt>
            <dd><Rich text={f.text} /></dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function Checkpoint({ phase, flowEnd }) {
  const t = useT(MESSAGES);
  if (!phase?.checkpoint) return null;
  const c = phase.checkpoint;
  return (
    <div className={styles.checkpoint}>
      <p className={styles.checkpointTitle}>
        <ShieldCheck size={18} aria-hidden="true" /> {t("checkpointAfter", { phase: plain(phase.title) })}
      </p>
      <p><strong>{t("nowInPlace")}</strong> <Rich text={c.have} /></p>
      <p><strong>{t("securedLabel")}</strong></p>
      <ul>{c.secured.map((s) => <li key={s}><Rich text={s} /></li>)}</ul>
      {c.missing && !flowEnd && <p><strong>{t("stillMissing")}</strong> <Rich text={c.missing} /></p>}
    </div>
  );
}

export function FlowSummary({ flow, steps }) {
  const t = useT(MESSAGES);
  const last = steps[steps.length - 1];
  const s = flow.summary;
  return (
    <div className={`${styles.checkpoint} ${styles.summaryBox}`}>
      <p className={styles.checkpointTitle}>
        <ShieldCheck size={18} aria-hidden="true" /> {t("flowComplete")}
      </p>
      <p><Rich text={last.outcome === "error" ? t("endedWithRefusal", { text: last.achieved }) : s.achieved} /></p>
      <p><strong>{t("protectsAgainst")}</strong></p>
      <ul>{s.protects.map((p) => <li key={p}><Rich text={p} /></li>)}</ul>
      <p><strong>{t("doesNotProtect")}</strong> <Rich text={s.doesNot} /></p>
    </div>
  );
}

export default function Inspector({ step, index, total, phase, isPhaseEnd, flow, steps, ctx }) {
  const t = useT(MESSAGES);
  const party = useParty();
  const from = party(step.from);
  const to = party(step.to);
  const via = step.via ? party(step.via) : null;
  const entraKey = ctx.keys.entra;

  return (
    <section className={styles.inspector} aria-label={t("stepDetails", { n: index + 1 })}>
      <div className={styles.inspectorHead}>
        <span className={styles.stepBadge}>{t("stepOf", { n: index + 1, total })}</span>
        <span className={styles.phaseBadge}>{plain(phase?.title)}</span>
        <span className={styles.route}>
          {step.kind === "internal" ? (
            <>{from.name} · {t("internal")}</>
          ) : (
            <>
              {from.name} <ArrowRight size={14} aria-hidden="true" />
              {via && <>{via.name} <ArrowRight size={14} aria-hidden="true" /></>}
              {to.name}
            </>
          )}
        </span>
        {step.channel && step.kind !== "internal" && step.kind !== "user" && (
          <span className={styles.badge}>{step.channel === "front" ? t("frontChannel") : t("backChannel")}</span>
        )}
      </div>
      <p className={`${styles.stepTitle} ${step.outcome ? styles[step.outcome] || "" : ""}`}><Rich text={step.title} /></p>

      <div className={styles.inspectorGrid}>
        <div>
          <p className={styles.sideTitle}>{t("whatHappens")}</p>
          <p className={styles.text}><Rich text={step.detail} /></p>
          {step.reaction && (
            <>
              <p className={styles.sideTitle}>{t("howReacts", { name: step.kind === "internal" ? from.name : to.name })}</p>
              <p className={styles.text}><Rich text={step.reaction} /></p>
            </>
          )}
          <div className={styles.achieved}>
            <CircleCheck size={18} aria-hidden="true" />
            <p><strong>{t("achieved")}</strong> <Rich text={step.achieved} /></p>
          </div>
          <Terms ids={step.terms} />
        </div>
        <div>
          {step.wire && (
            <>
              <p className={styles.sideTitle}>
                {step.kind === "internal" ? t("state") : t("onTheWire")}
                {step.carries && <span className={styles.carries}> {t("carries")} {plain(step.carries)}</span>}
              </p>
              <pre className={styles.wire} tabIndex={0}>{step.wire}</pre>
              {step.wireNote && <p className={styles.note}><Rich text={step.wireNote} /></p>}
            </>
          )}
          <Fields fields={step.fields} />
          {step.widget === "pkce" && <PkceWidget pkce={step.pkce} holder={step.pkceHolder} />}
          {step.widget === "pkce-verify" && <PkceWidget pkce={step.pkce} holder={step.pkceHolder} server />}
          {step.widget === "jwks" && <JwksWidget jwk={(step.key || entraKey).jwk} />}
          {step.widget === "verify" && !step.tokens?.length && (
            <SignatureCheck token={step.verifyToken} publicKey={(step.key || entraKey).publicKey} issuer={step.issuer} />
          )}
        </div>
      </div>

      {step.tokens?.length > 0 && (
        <div className={`${styles.tokens} ${step.compareTokens ? styles.tokensCompare : ""}`}>
          {step.tokens.map((tk) =>
            tk.kind === "jwt" ? (
              <JwtViewer
                key={step.compareTokens ? `compare-${tk.label}` : tk.label}
                label={tk.label}
                audience={tk.audience}
                value={tk.value}
                notes={tk.notes}
                highlight={tk.highlight}
                publicKey={(tk.key || entraKey).publicKey}
                issuer={tk.issuer}
                verifyNote={tk.verifyNote}
                hideEncoded={step.compareTokens}
              />
            ) : (
              <OpaqueValue key={tk.label} label={tk.label} value={tk.value} note={tk.note} />
            )
          )}
        </div>
      )}

      {isPhaseEnd && <Checkpoint phase={phase} flowEnd={step.end} />}
      {step.end && <FlowSummary flow={flow} steps={steps} />}
    </section>
  );
}
