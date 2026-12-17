import React, { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { ArrowDown, Info, Search } from "lucide-react";
import { LOCALES, LOCALE_NAMES, LocaleProvider, localize, useLocale, useT } from "../../../i18n";
import FLOWS from "./flows";
import FlowPlayer from "./ui/FlowPlayer";
import Quiz from "./ui/Quiz";
import { KEY as PROGRESS_KEY, createStore } from "./quiz/storage";
import { dueByQuiz, localDate } from "./quiz/progress";
import { QUIZ_OBJECTIVES } from "./quiz";
import Overview from "./ui/Overview";
import { GlossaryContext, Rich, plain } from "./ui/Popover";
import { createSigningKey } from "./engine/crypto";
import { GLOSSARY, normalizeEntry } from "./engine/glossary";
import { WORLD } from "./engine/world";
import { MESSAGES } from "./i18n";
import styles from "./OAuthLab.module.css";

const SOURCES = [
  { label: "RFC 6749: The OAuth 2.0 Authorization Framework", href: "https://www.rfc-editor.org/rfc/rfc6749" },
  { label: "RFC 7636: Proof Key for Code Exchange (PKCE)", href: "https://www.rfc-editor.org/rfc/rfc7636" },
  { label: "RFC 7523: JWT Profile for OAuth 2.0 Client Authentication and Authorization Grants", href: "https://www.rfc-editor.org/rfc/rfc7523" },
  { label: "RFC 8628: OAuth 2.0 Device Authorization Grant", href: "https://www.rfc-editor.org/rfc/rfc8628" },
  { label: "RFC 9700: Best Current Practice for OAuth 2.0 Security (2025)", href: "https://www.rfc-editor.org/rfc/rfc9700" },
  { label: "OAuth 2.0 for Browser-Based Applications (RFC 10017, 2026)", href: "https://datatracker.ietf.org/doc/draft-ietf-oauth-browser-based-apps/" },
  { label: "OAuth 2.1 (draft)", href: "https://datatracker.ietf.org/doc/draft-ietf-oauth-v2-1/" },
  { label: "OpenID Connect Core 1.0", href: "https://openid.net/specs/openid-connect-core-1_0.html" },
  { label: "Microsoft identity platform: authorization code flow", href: "https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-auth-code-flow" },
  { label: "Microsoft identity platform: client credentials flow", href: "https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-client-creds-grant-flow" },
  { label: "Microsoft identity platform: On-Behalf-Of flow", href: "https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-on-behalf-of-flow" },
  { label: "Microsoft identity platform: device code flow", href: "https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-device-code" },
  { label: "Microsoft identity platform: access token claims", href: "https://learn.microsoft.com/en-us/entra/identity-platform/access-token-claims-reference" },
  { label: "Microsoft Entra: workload identity federation", href: "https://learn.microsoft.com/en-us/entra/workload-id/workload-identity-federation" },
  { label: "GitHub Docs: OpenID Connect in GitHub Actions", href: "https://docs.github.com/en/actions/reference/security/oidc" },
];

// Reads and writes ?flow=…&step=…&<option>=… so any state can be shared as a link.
// The language (?lang=) is handled by the LocaleProvider. The lab renders only in
// the browser (dynamic import with ssr: false).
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

function writeUrl({ flowId, opts, step }, locale) {
  const url = new URL(window.location.href);
  const flow = FLOWS.find((f) => f.id === flowId);
  // Remove only the lab's own parameters; anything else in the URL stays.
  const own = new Set(["flow", "step", "lang", ...FLOWS.flatMap((f) => (f.options || []).map((o) => o.id))]);
  for (const k of [...url.searchParams.keys()]) if (own.has(k)) url.searchParams.delete(k);
  if (flowId !== FLOWS[0].id) url.searchParams.set("flow", flowId);
  for (const o of flow.options || []) if (opts[o.id] !== o.default) url.searchParams.set(o.id, opts[o.id]);
  if (step > 0) url.searchParams.set("step", String(step + 1));
  if (locale !== "en") url.searchParams.set("lang", locale);
  if (url.href !== window.location.href) window.history.replaceState(window.history.state, "", url);
}

const defaultsOf = (flow) => Object.fromEntries((flow.options || []).map((o) => [o.id, o.default]));

function LanguageSwitch() {
  const { locale, setLocale } = useLocale();
  const t = useT(MESSAGES);
  return (
    <div className={styles.langSwitch} role="group" aria-label={t("language")}>
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          className={styles.langButton}
          aria-pressed={locale === l}
          onClick={() => setLocale(l)}
          title={LOCALE_NAMES[l]}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

// Stacked (default) or side by side. Only offered on wide screens (CSS hides
// the switch and the split below 1100px); the choice is remembered.
const LAYOUT_KEY = "oauthLabLayout";
const readLayout = () => {
  try {
    return window.localStorage.getItem(LAYOUT_KEY) === "wide";
  } catch {
    return false;
  }
};

// True while the window is at least 1100px wide; follows resizes and rotation.
const WIDE_QUERY = "(min-width: 1100px)";
const subscribeWide = (cb) => {
  const mq = window.matchMedia(WIDE_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const useWideScreen = () =>
  useSyncExternalStore(subscribeWide, () => window.matchMedia(WIDE_QUERY).matches, () => false);

function LayoutSwitch({ wide, onChange }) {
  const t = useT(MESSAGES);
  return (
    <div className={styles.layoutSwitch} role="group" aria-label={t("layout")}>
      <span className={styles.layoutLabel}>{t("layout")}</span>
      <button type="button" className={styles.langButton} aria-pressed={!wide} onClick={() => onChange(false)}>
        {t("layoutStacked")}
      </button>
      <button type="button" className={styles.langButton} aria-pressed={wide} onClick={() => onChange(true)}>
        {t("layoutWide")}
      </button>
    </div>
  );
}

function Intro({ flow }) {
  const t = useT(MESSAGES);
  const rows = [
    [t("officialNames"), flow.intro.names],
    [t("whatItIs"), flow.intro.what],
    [t("whenToUse"), flow.intro.when],
    [t("inPractice"), flow.intro.today],
    [t("crypto"), flow.intro.crypto],
    [t("libraries"), flow.intro.libraries],
  ];
  return (
    <div className={styles.introCard}>
      <dl className={styles.introList}>
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd><Rich text={v} /></dd>
          </div>
        ))}
      </dl>
      {flow.intro.box && (
        <div className={`${styles.achieved} ${styles.introBox}`}>
          <Info size={18} aria-hidden="true" />
          <p><strong>{plain(flow.intro.box.title)}.</strong> <Rich text={flow.intro.box.text} /></p>
        </div>
      )}
      {flow.compare && (
        <div className={styles.checkpoint}>
          <p className={styles.checkpointTitle}>{plain(flow.compare.title)}</p>
          <ul>{flow.compare.items.map((c) => <li key={c}><Rich text={c} /></li>)}</ul>
        </div>
      )}
      {flow.setup && (
        <details className={styles.setup}>
          <summary>{t("setupTitle")}</summary>
          <dl className={styles.introList}>
            {flow.setup.map(([k, v]) => (
              <div key={k}>
                <dt>{plain(k)}</dt>
                <dd><Rich text={v} /></dd>
              </div>
            ))}
          </dl>
        </details>
      )}
    </div>
  );
}

function Glossary() {
  const t = useT(MESSAGES);
  const { locale } = useLocale();
  const entries = useMemo(() => {
    const all = { ...Object.assign({}, ...FLOWS.map((f) => f.glossary || {})), ...GLOSSARY };
    return Object.entries(all)
      .map(([id, e]) => [id, localize(normalizeEntry(e), locale)])
      .sort((a, b) => String(a[1].term).localeCompare(String(b[1].term), locale));
  }, [locale]);
  // Filter as you type: matches in the term (or its long form) come first, then
  // entries that only mention the word in their explanation.
  const [query, setQuery] = useState("");
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries;
    const hay = (v) => (v ? String(plain(v)).toLowerCase() : "");
    const inTerm = [];
    const inText = [];
    for (const entry of entries) {
      const e = entry[1];
      if (hay(e.term).includes(q) || hay(e.full).includes(q)) inTerm.push(entry);
      else if (hay(e.text).includes(q) || hay(e.why).includes(q)) inText.push(entry);
    }
    return [...inTerm, ...inText];
  }, [entries, query]);
  return (
    <details className={`${styles.chapter} ${styles.glossary}`}>
      <summary>{t("glossary")}</summary>
      <div className={styles.glossarySearch} role="search">
        <Search size={16} aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("glossarySearch")}
          aria-label={t("glossarySearch")}
          aria-describedby="oauth-glossary-count"
        />
        <span id="oauth-glossary-count" className={styles.glossaryCount} aria-live="polite">
          {query.trim() ? t("glossaryCount", { n: shown.length, total: entries.length }) : ""}
        </span>
      </div>
      {shown.length === 0 && <p className={styles.note}>{t("glossaryNone")}</p>}
      <dl>
        {shown.map(([id, e]) => (
          <div key={id} className={styles.termEntry}>
            <dt>
              {plain(e.term)}
              {e.full && <span className={styles.termFull}> · {plain(e.full)}</span>}
            </dt>
            <dd>
              <Rich text={e.text} />
              {e.why && <> <strong>{t("whyItMatters")}</strong> <Rich text={e.why} /></>}
            </dd>
          </div>
        ))}
      </dl>
    </details>
  );
}

function Lab() {
  const t = useT(MESSAGES);
  const { locale } = useLocale();
  const [ctx, setCtx] = useState(null);
  const [error, setError] = useState(() => (window.crypto?.subtle ? null : "noCrypto"));
  const [state, setState] = useState(readUrl);
  const [wideChoice, setWide] = useState(readLayout);
  // The side-by-side choice only applies where it fits; narrower screens stack.
  const wide = useWideScreen() && wideChoice;
  const changeLayout = useCallback((next) => {
    setWide(next);
    try {
      window.localStorage.setItem(LAYOUT_KEY, next ? "wide" : "stacked");
    } catch {
      // Not remembered; the choice still applies now.
    }
  }, []);

  useEffect(() => {
    if (!window.crypto?.subtle) return;
    createSigningKey()
      .then((entra) => setCtx({ keys: { entra } }))
      .catch(() => setError("keyError"));
  }, []);

  useEffect(() => writeUrl(state, locale), [state, locale]);

  const flow = FLOWS.find((f) => f.id === state.flowId);
  const lflow = useMemo(() => localize(flow, locale), [flow, locale]);
  // Stable object per option combination, so the flow is only rebuilt when an option changes.
  const optsKey = JSON.stringify(state.opts);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const values = useMemo(() => state.opts, [optsKey]);

  const selectFlow = (id) => {
    if (id === state.flowId) return;
    const f = FLOWS.find((x) => x.id === id);
    setState({ flowId: id, opts: defaultsOf(f), step: 0 });
  };
  const pickFromOverview = (id) => {
    selectFlow(id);
    requestAnimationFrame(() => document.getElementById("oauth-flow-title")?.scrollIntoView({ block: "start" }));
  };
  const flowTitles = useMemo(
    () => FLOWS.map((f) => ({ id: f.id, title: plain(localize(f.title, locale)) })),
    [locale]
  );
  const onOption = useCallback((id, v) => setState((s) => ({ ...s, opts: { ...s.opts, [id]: v }, step: 0 })), []);
  const onStep = useCallback((i) => setState((s) => ({ ...s, step: i })), []);

  // Quiz runs per quiz, in memory only: a jump into the lab and back keeps the run.
  const [quizRuns, setQuizRuns] = useState({});

  // Remembered progress, only if the user switched it on (record is null while off). Read
  // after mount, and again when another tab changes it, so switch and due line agree.
  const store = useMemo(() => {
    let storage = null;
    try {
      storage = window.localStorage;
    } catch {
      // Blocked: the switch is shown disabled.
    }
    return createStore(storage);
  }, []);
  // available is null until storage was checked after mount (shown as the normal hint).
  const [progress, setProgress] = useState({ available: null, record: null, saveFailed: false, enableFailed: false });
  useEffect(() => {
    const sync = () =>
      setProgress((p) => ({ ...p, available: store.available(), record: store.read(localDate()), saveFailed: false, enableFailed: false }));
    sync();
    const onStorage = (e) => {
      if (e.key === PROGRESS_KEY || e.key === null) sync();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [store]);
  const toggleProgress = (on) => {
    if (on) {
      const ok = store.enable();
      setProgress((p) => ({ ...p, record: ok ? store.read(localDate()) : null, saveFailed: false, enableFailed: !ok }));
    } else {
      store.disable();
      setProgress((p) => ({ ...p, record: null, saveFailed: false, enableFailed: false }));
    }
  };
  const deleteProgress = () => toggleProgress(false);
  const onRunEnd = (run) => {
    if (!progress.record) return;
    const res = store.saveRun(run, localDate());
    if (res.off) setProgress((p) => ({ ...p, record: null }));
    else setProgress((p) => ({ ...p, record: res.record, saveFailed: !res.ok }));
  };
  const progressProps = { ...progress, onToggle: toggleProgress, onDelete: deleteProgress };
  const due = Object.entries(dueByQuiz(progress.record, localDate(), QUIZ_OBJECTIVES));
  const [returnTo, setReturnTo] = useState(null);
  const runSetter = (id) => (run) => setQuizRuns((r) => ({ ...r, [id]: run }));
  const flowTitle = (id) => flowTitles.find((f) => f.id === id)?.title || id;
  const openInLab = (quizId) => (target) => {
    setReturnTo(quizId);
    if (target.overview) {
      const overview = document.getElementById("oauth-overview");
      if (overview) overview.open = true;
      requestAnimationFrame(() => overview?.scrollIntoView({ block: "start" }));
      return;
    }
    const f = FLOWS.find((x) => x.id === target.flow);
    setState({ flowId: f.id, opts: { ...defaultsOf(f), ...(target.opts || {}) }, step: Math.max(0, target.step - 1) });
    requestAnimationFrame(() => document.getElementById("oauth-flow-title")?.scrollIntoView({ block: "start" }));
  };
  // Lands on the quiz's heading; never on a button (the first one could delete progress).
  const goToQuiz = (id) => {
    if (id !== "cross" && id !== state.flowId) selectFlow(id);
    requestAnimationFrame(() => {
      document.getElementById(`quiz-${id}`)?.scrollIntoView({ block: "start" });
      document.getElementById(`quiz-title-${id}`)?.focus({ preventScroll: true });
    });
  };
  const backToQuiz = () => {
    const id = returnTo;
    setReturnTo(null);
    if (id !== "cross" && id !== state.flowId) selectFlow(id);
    requestAnimationFrame(() => {
      const el = document.getElementById(`quiz-${id}`);
      el?.scrollIntoView({ block: "start" });
      // The current question, lesson or result heading; before a run, the quiz heading.
      const target = el?.querySelector('h3[tabindex="-1"]') || document.getElementById(`quiz-title-${id}`);
      target?.focus({ preventScroll: true });
    });
  };

  return (
    <div className={`${styles.lab} ${wide ? styles.labWide : ""}`} lang={locale}>
      <div className={styles.labTop}>
        <p className={styles.intro}><Rich text={t("intro")} /></p>
        <LanguageSwitch />
      </div>

      <Overview flows={flowTitles} onPick={pickFromOverview} />

      <nav className={styles.flowNav} aria-label={t("flows")}>
        {FLOWS.map((f, i) => {
          const lf = localize({ title: f.title, subtitle: f.subtitle, status: f.status }, locale);
          return (
            <button
              key={f.id}
              type="button"
              className={styles.flowCard}
              aria-pressed={f.id === state.flowId}
              onClick={() => selectFlow(f.id)}
            >
              <span className={styles.flowNo}>{String(i + 1).padStart(2, "0")}</span>
              <span className={styles.flowTitle}>{plain(lf.title)}</span>
              <span className={styles.flowSub}>{plain(lf.subtitle)}</span>
              <span className={styles.flowStatus}>{plain(lf.status)}</span>
            </button>
          );
        })}
      </nav>

      {due.length > 0 && (
        <p className={styles.dueLine}>
          <span>{t("dueLine")}</span>{" "}
          {due.map(([id, n], i) => (
            <React.Fragment key={id}>
              {i > 0 && " · "}
              <button type="button" className={styles.linkButton} onClick={() => goToQuiz(id)}>
                {id === "cross" ? t("quizCrossShort") : flowTitle(id)} ({n})
              </button>
            </React.Fragment>
          ))}
        </p>
      )}

      <GlossaryContext.Provider value={lflow.glossary || {}}>
        <section className={styles.chapter} aria-labelledby="oauth-flow-title">
          <div className={`${styles.chapterHeader} ${styles.chapterHeaderRow}`}>
            <h2 id="oauth-flow-title" className={styles.chapterTitle}>
              {plain(lflow.title)}: {plain(lflow.subtitle)}
            </h2>
            <LayoutSwitch wide={wideChoice} onChange={changeLayout} />
          </div>
          <p className={styles.lead}><Rich text={lflow.tagline} /></p>
          <Intro flow={lflow} />
          {error && <p className={styles.errorText}>{t(error)}</p>}
          {!error && !ctx && <p className={styles.loading}>{t("loadingKeys")}</p>}
          {ctx && (
            <FlowPlayer
              key={flow.id}
              flow={flow}
              ctx={ctx}
              values={values}
              onOption={onOption}
              step={state.step}
              onStep={onStep}
              wide={wide}
            />
          )}
        </section>

        <Quiz
          key={flow.id}
          quizId={flow.id}
          title={t("quizTitle")}
          run={quizRuns[flow.id] || null}
          onRun={runSetter(flow.id)}
          flowTitle={flowTitle}
          onOpenLab={openInLab(flow.id)}
          memory={progressProps}
          onRunEnd={onRunEnd}
        />
      </GlossaryContext.Provider>

      <Quiz
        quizId="cross"
        title={t("quizCrossTitle")}
        lead={t("quizCrossLead")}
        run={quizRuns.cross || null}
        onRun={runSetter("cross")}
        flowTitle={flowTitle}
        onOpenLab={openInLab("cross")}
        memory={progressProps}
        onRunEnd={onRunEnd}
      />

      {returnTo && (
        <button type="button" className={styles.backToQuiz} onClick={backToQuiz}>
          <ArrowDown size={16} aria-hidden="true" /> {t("backToQuiz")}
        </button>
      )}

      <Glossary />

      <div className={styles.sources}>
        <p className={styles.disclaimer}>
          <Info size={16} aria-hidden="true" /> {t("disclaimer", { company: WORLD.company })}
        </p>
        <strong>{t("sources")}</strong>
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

export default function OAuthLab() {
  return (
    <LocaleProvider>
      <Lab />
    </LocaleProvider>
  );
}
