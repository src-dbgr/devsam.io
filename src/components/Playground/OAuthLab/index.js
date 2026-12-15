import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Info } from "lucide-react";
import FLOWS from "./flows";
import FlowPlayer from "./ui/FlowPlayer";
import { createSigningKey } from "./engine/crypto";
import { GLOSSARY } from "./engine/glossary";
import { WORLD } from "./engine/world";
import styles from "./OAuthLab.module.css";

const SOURCES = [
  { label: "RFC 6749: The OAuth 2.0 Authorization Framework", href: "https://www.rfc-editor.org/rfc/rfc6749" },
  { label: "RFC 7636: Proof Key for Code Exchange (PKCE)", href: "https://www.rfc-editor.org/rfc/rfc7636" },
  { label: "RFC 9700: Best Current Practice for OAuth 2.0 Security (2025)", href: "https://www.rfc-editor.org/rfc/rfc9700" },
  { label: "OAuth 2.1 (draft)", href: "https://datatracker.ietf.org/doc/draft-ietf-oauth-v2-1/" },
  { label: "OAuth 2.0 for Browser-Based Applications", href: "https://datatracker.ietf.org/doc/draft-ietf-oauth-browser-based-apps/" },
  { label: "OpenID Connect Core 1.0", href: "https://openid.net/specs/openid-connect-core-1_0.html" },
  { label: "Microsoft identity platform: authorization code flow", href: "https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-auth-code-flow" },
  { label: "Microsoft identity platform: access token claims", href: "https://learn.microsoft.com/en-us/entra/identity-platform/access-token-claims-reference" },
];

// Reads and writes ?flow=…&step=…&<option>=… so any state can be shared as a link.
// The lab renders only in the browser (dynamic import with ssr: false).
function readUrl() {
  const p = new URLSearchParams(window.location.search);
  const flow = FLOWS.find((f) => f.id === p.get("flow")) || FLOWS[0];
  const opts = {};
  for (const o of flow.options || []) {
    const v = p.get(o.id);
    opts[o.id] = o.choices.some((c) => c.value === v) ? v : o.default;
  }
  const step = Math.max(0, (parseInt(p.get("step"), 10) || 1) - 1);
  return { flowId: flow.id, opts, step };
}

function writeUrl({ flowId, opts, step }) {
  const url = new URL(window.location.href);
  const flow = FLOWS.find((f) => f.id === flowId);
  url.search = "";
  if (flowId !== FLOWS[0].id) url.searchParams.set("flow", flowId);
  for (const o of flow.options || []) if (opts[o.id] !== o.default) url.searchParams.set(o.id, opts[o.id]);
  if (step > 0) url.searchParams.set("step", String(step + 1));
  if (url.href !== window.location.href) window.history.replaceState(window.history.state, "", url);
}

const defaultsOf = (flow) => Object.fromEntries((flow.options || []).map((o) => [o.id, o.default]));

function Intro({ flow }) {
  const rows = [
    ["What it is", flow.intro.what],
    ["When to use it", flow.intro.when],
    ["In practice today", flow.intro.today],
    ["Cryptography", flow.intro.crypto],
    ["Typical libraries", flow.intro.libraries],
  ];
  return (
    <div className={styles.introCard}>
      <dl className={styles.introList}>
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {flow.intro.box && (
        <div className={`${styles.achieved} ${styles.introBox}`}>
          <Info size={18} aria-hidden="true" />
          <p><strong>{flow.intro.box.title}.</strong> {flow.intro.box.text}</p>
        </div>
      )}
      {flow.compare && (
        <div className={styles.checkpoint}>
          <p className={styles.checkpointTitle}>{flow.compare.title}</p>
          <ul>{flow.compare.items.map((c) => <li key={c}>{c}</li>)}</ul>
        </div>
      )}
      {flow.setup && (
        <details className={styles.setup}>
          <summary>Configured beforehand by an admin in Entra ID</summary>
          <dl className={styles.introList}>
            {flow.setup.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}
    </div>
  );
}

export default function OAuthLab() {
  const [ctx, setCtx] = useState(null);
  const [error, setError] = useState(() =>
    window.crypto?.subtle ? null : "This tool needs the Web Crypto API, which your browser does not offer on this page."
  );
  const [state, setState] = useState(readUrl);

  useEffect(() => {
    if (!window.crypto?.subtle) return;
    createSigningKey()
      .then((entra) => setCtx({ keys: { entra } }))
      .catch(() => setError("Could not create the signing keys in your browser."));
  }, []);

  useEffect(() => writeUrl(state), [state]);

  const flow = FLOWS.find((f) => f.id === state.flowId);
  // Stable object per option combination, so the flow is only rebuilt when an option changes.
  const optsKey = JSON.stringify(state.opts);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const values = useMemo(() => state.opts, [optsKey]);

  const selectFlow = (id) => {
    const f = FLOWS.find((x) => x.id === id);
    setState({ flowId: id, opts: defaultsOf(f), step: 0 });
  };
  const onOption = useCallback((id, v) => setState((s) => ({ ...s, opts: { ...s.opts, [id]: v }, step: 0 })), []);
  const onStep = useCallback((i) => setState((s) => ({ ...s, step: i })), []);

  return (
    <div className={styles.lab}>
      <p className={styles.intro}>
        OAuth and OpenID Connect are behind almost every &quot;Sign in with …&quot; button and every API call between
        services, yet the flows are hard to picture. Pick a flow and click through it step by step: see every system
        involved, every message that crosses the wire, every token in full, and what each step guarantees. Keys and
        tokens are generated in your browser, so signatures and hashes are real and checkable.
      </p>

      <nav className={styles.flowNav} aria-label="Flows">
        {FLOWS.map((f, i) => (
          <button
            key={f.id}
            type="button"
            className={styles.flowCard}
            aria-pressed={f.id === state.flowId}
            onClick={() => selectFlow(f.id)}
          >
            <span className={styles.flowNo}>{String(i + 1).padStart(2, "0")}</span>
            <span className={styles.flowTitle}>{f.title}</span>
            <span className={styles.flowSub}>{f.subtitle}</span>
            <span className={styles.flowStatus}>{f.status}</span>
          </button>
        ))}
      </nav>

      <section className={styles.chapter} aria-labelledby="oauth-flow-title">
        <div className={styles.chapterHeader}>
          <h2 id="oauth-flow-title" className={styles.chapterTitle}>
            {flow.title}: {flow.subtitle}
          </h2>
        </div>
        <p className={styles.lead}>{flow.tagline}</p>
        <Intro flow={flow} />
        {error && <p className={styles.errorText}>{error}</p>}
        {!error && !ctx && <p className={styles.loading}>Generating an RSA key pair for the simulated Entra ID tenant…</p>}
        {ctx && (
          <FlowPlayer
            key={flow.id}
            flow={flow}
            ctx={ctx}
            values={values}
            onOption={onOption}
            step={state.step}
            onStep={onStep}
          />
        )}
      </section>

      <details className={`${styles.chapter} ${styles.glossary}`}>
        <summary>Glossary</summary>
        <dl>
          {Object.entries({ ...Object.assign({}, ...FLOWS.map((f) => f.glossary || {})), ...GLOSSARY })
            .sort((a, b) => a[1][0].localeCompare(b[1][0]))
            .map(([id, [term, text]]) => (
            <div key={id} className={styles.term}>
              <dt>{term}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      </details>

      <div className={styles.sources}>
        <p className={styles.disclaimer}>
          <Info size={16} aria-hidden="true" /> A simulation: nothing on this page talks to Microsoft or GitHub.{" "}
          {WORLD.company} is a made-up company; IDs, keys and tokens are generated in your browser. Microsoft Entra ID,
          Microsoft Graph and GitHub are trademarks of their respective owners; this page is not affiliated with or
          endorsed by them.
        </p>
        <strong>Sources.</strong>
        <ul>
          {SOURCES.map((s) => (
            <li key={s.href}>
              <a href={s.href} target="_blank" rel="noreferrer">{s.label}</a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
