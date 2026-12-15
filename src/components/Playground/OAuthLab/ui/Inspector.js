import React, { useState } from "react";
import { ArrowRight, CircleCheck, ShieldCheck } from "lucide-react";
import { sha256B64url } from "../engine/crypto";
import { PARTIES } from "../engine/world";
import { glossaryEntry } from "../engine/glossary";
import JwtViewer, { OpaqueValue, SignatureCheck } from "./JwtViewer";
import styles from "../OAuthLab.module.css";

function PkceWidget({ pkce, server, holder = "the browser" }) {
  const [hash, setHash] = useState(null);
  const compute = async () => setHash(await sha256B64url(pkce.verifier));
  return (
    <div className={styles.widget}>
      <p className={styles.widgetTitle}>{server ? "Do what Entra does: hash the verifier" : "Check it yourself"}</p>
      <dl className={styles.kv}>
        <dt>code_verifier (secret, stays in {holder}{server ? " until now" : ""})</dt>
        <dd className={styles.mono}>{pkce.verifier}</dd>
        <dt>code_challenge = BASE64URL(SHA-256(code_verifier)){server ? ", stored by Entra at step 4" : ""}</dt>
        <dd className={styles.mono}>{pkce.challenge}</dd>
      </dl>
      <button type="button" className={styles.pill} onClick={compute}>
        Compute SHA-256 of the verifier
      </button>
      {hash && (
        <p className={`${styles.sigResult} ${hash === pkce.challenge ? styles.ok : styles.bad}`} role="status">
          <CircleCheck size={18} aria-hidden="true" />
          <span>
            <span className={styles.mono}>{hash}</span>
            {hash === pkce.challenge
              ? " matches the challenge. Only someone who knows the verifier can produce it, and the hash cannot be reversed."
              : " does not match."}
          </span>
        </p>
      )}
    </div>
  );
}

function JwksWidget({ jwk }) {
  return (
    <div className={styles.widget}>
      <p className={styles.widgetTitle}>The public key, in full</p>
      <dl className={styles.kv}>
        <dt>kid: the name every token header refers to</dt>
        <dd className={styles.mono}>{jwk.kid}</dd>
        <dt>n: RSA modulus (2048 bits)</dt>
        <dd className={styles.mono}>{jwk.n}</dd>
        <dt>e: public exponent</dt>
        <dd className={styles.mono}>{jwk.e} (= 65537)</dd>
      </dl>
    </div>
  );
}

function Terms({ ids, extra }) {
  if (!ids?.length) return null;
  return (
    <div className={styles.terms}>
      <p className={styles.sideTitle}>New here</p>
      <dl>
        {ids.map((id) => {
          const [term, text] = glossaryEntry(id, extra);
          return (
            <div key={id} className={styles.term}>
              <dt>{term}</dt>
              <dd>{text}</dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}

export function Checkpoint({ phase, flowEnd }) {
  if (!phase?.checkpoint) return null;
  const c = phase.checkpoint;
  return (
    <div className={styles.checkpoint}>
      <p className={styles.checkpointTitle}>
        <ShieldCheck size={18} aria-hidden="true" /> Checkpoint after &quot;{phase.title}&quot;
      </p>
      <p><strong>Now in place:</strong> {c.have}</p>
      <p><strong>Secured:</strong></p>
      <ul>{c.secured.map((s) => <li key={s}>{s}</li>)}</ul>
      {c.missing && !flowEnd && <p><strong>Still missing:</strong> {c.missing}</p>}
    </div>
  );
}

export function FlowSummary({ flow, steps }) {
  const last = steps[steps.length - 1];
  const s = flow.summary;
  return (
    <div className={`${styles.checkpoint} ${styles.summaryBox}`}>
      <p className={styles.checkpointTitle}>
        <ShieldCheck size={18} aria-hidden="true" /> Flow complete
      </p>
      <p>{last.outcome === "error" ? `This run ended with a refusal: ${last.achieved}` : s.achieved}</p>
      <p><strong>Protects against:</strong></p>
      <ul>{s.protects.map((p) => <li key={p}>{p}</li>)}</ul>
      <p><strong>Does not protect against:</strong> {s.doesNot}</p>
    </div>
  );
}

export default function Inspector({ step, index, total, phase, isPhaseEnd, flow, steps, ctx }) {
  const from = PARTIES[step.from];
  const to = PARTIES[step.to];
  const via = step.via ? PARTIES[step.via] : null;
  const entraKey = ctx.keys.entra;

  return (
    <section className={styles.inspector} aria-live="polite" aria-label={`Step ${index + 1} details`}>
      <div className={styles.inspectorHead}>
        <span className={styles.stepBadge}>Step {index + 1} of {total}</span>
        <span className={styles.phaseBadge}>{phase?.title}</span>
        <span className={styles.route}>
          {step.kind === "internal" ? (
            <>{from.name} · internal processing</>
          ) : (
            <>
              {from.name} <ArrowRight size={14} aria-hidden="true" />
              {via && <>{via.name} <ArrowRight size={14} aria-hidden="true" /></>}
              {to.name}
            </>
          )}
        </span>
        {step.channel && step.kind !== "internal" && step.kind !== "user" && (
          <span className={styles.badge}>{step.channel === "front" ? "Front channel: via browser redirect" : "Back channel: direct HTTPS"}</span>
        )}
      </div>
      <p className={`${styles.stepTitle} ${step.outcome ? styles[step.outcome] || "" : ""}`}>{step.title}</p>

      <div className={styles.inspectorGrid}>
        <div>
          <p className={styles.sideTitle}>What happens</p>
          <p className={styles.text}>{step.detail}</p>
          {step.reaction && (
            <>
              <p className={styles.sideTitle}>How {step.kind === "response" ? from.name : to.name} reacts</p>
              <p className={styles.text}>{step.reaction}</p>
            </>
          )}
          <div className={styles.achieved}>
            <CircleCheck size={18} aria-hidden="true" />
            <p><strong>Achieved:</strong> {step.achieved}</p>
          </div>
          <Terms ids={step.terms} extra={flow.glossary} />
        </div>
        <div>
          {step.wire && (
            <>
              <p className={styles.sideTitle}>
                {step.kind === "internal" ? "State" : "On the wire"}
                {step.carries && <span className={styles.carries}> carries: {step.carries}</span>}
              </p>
              <pre className={styles.wire} tabIndex={0}>{step.wire}</pre>
              {step.wireNote && <p className={styles.note}>{step.wireNote}</p>}
            </>
          )}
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
          {step.tokens.map((t) =>
            t.kind === "jwt" ? (
              <JwtViewer
                key={step.compareTokens ? `compare-${t.label}` : t.label}
                label={t.label}
                audience={t.audience}
                value={t.value}
                notes={t.notes}
                highlight={t.highlight}
                publicKey={(t.key || entraKey).publicKey}
                issuer={t.issuer}
                verifyNote={t.verifyNote}
                hideEncoded={step.compareTokens}
              />
            ) : (
              <OpaqueValue key={t.label} label={t.label} value={t.value} note={t.note} />
            )
          )}
        </div>
      )}

      {isPhaseEnd && <Checkpoint phase={phase} flowEnd={step.end} />}
      {step.end && <FlowSummary flow={flow} steps={steps} />}
    </section>
  );
}
