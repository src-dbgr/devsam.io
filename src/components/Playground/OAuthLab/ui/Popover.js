import React, { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X, Info } from "lucide-react";
import { localize, useLocale, useT } from "../../../../i18n";
import { glossaryEntry } from "../engine/glossary";
import { MESSAGES } from "../i18n";
import styles from "../OAuthLab.module.css";

// Flow-specific glossary terms, provided by the player for the current flow.
export const GlossaryContext = createContext({});

// Lets a popup opened from inside another one keep its parent open: while the
// pointer is in the child, and once the child is pinned by a click.
const ParentPopup = createContext(null);

// Open popups, oldest first. Escape closes only the newest (innermost) one.
const openStack = [];


// A small explanation that opens on hover (and closes again when the pointer
// leaves) or on click (and then stays until closed with ×, Escape or a click
// elsewhere). Keyboard users open it with Enter or Space on the trigger.
export function Popover({ trigger, triggerClassName, ariaLabel, children }) {
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const wrap = useRef(null);
  const btn = useRef(null);
  const panel = useRef(null);
  const timer = useRef(null);
  const id = useId();
  const t = useT(MESSAGES);
  const { locale } = useLocale();
  const parent = useContext(ParentPopup);

  const close = useCallback(() => {
    setOpen(false);
    setPinned(false);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  // The panel lives in document.body (so scrolling boxes cannot clip it) and is
  // placed under the trigger, kept inside the viewport.
  const place = useCallback(() => {
    const el = panel.current;
    const b = btn.current;
    if (!el || !b) return;
    const r = b.getBoundingClientRect();
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const left = Math.max(12, Math.min(r.left, window.innerWidth - w - 12));
    const below = r.bottom + 6;
    const top = below + h > window.innerHeight - 12 && r.top - h - 6 > 12 ? r.top - h - 6 : below;
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
  }, []);

  useLayoutEffect(() => {
    if (open) place();
  }, [open, place]);

  // A pinned popup takes focus, so keyboard and screen reader users land in it;
  // not when it is pinned only because a popup inside it was clicked.
  const pinnedByChild = useRef(false);
  useEffect(() => {
    if (open && pinned && !pinnedByChild.current) panel.current?.focus();
    pinnedByChild.current = false;
  }, [open, pinned]);

  useEffect(() => {
    if (!open) return undefined;
    openStack.push(id);
    return () => {
      const i = openStack.indexOf(id);
      if (i >= 0) openStack.splice(i, 1);
    };
  }, [open, id]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") {
        if (openStack[openStack.length - 1] !== id) return;
        if (pinned) btn.current?.focus();
        close();
      }
    };
    const onDown = (e) => {
      // Clicks inside any popup (also a nested one opened from this one) keep it open.
      if (pinned && !wrap.current?.contains(e.target) && !e.target.closest?.("[data-oauth-pop]")) close();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [open, pinned, close, place, id]);

  const show = () => {
    clearTimeout(timer.current);
    parent?.keep();
    timer.current = setTimeout(() => setOpen(true), 120);
  };
  const keep = useCallback(() => clearTimeout(timer.current), []);
  const pinSelf = useCallback(() => {
    clearTimeout(timer.current);
    pinnedByChild.current = true;
    setOpen(true);
    setPinned(true);
  }, []);
  const family = useMemo(() => ({ keep, pin: pinSelf }), [keep, pinSelf]);
  const hide = () => {
    clearTimeout(timer.current);
    if (!pinned) timer.current = setTimeout(() => setOpen(false), 200);
  };

  return (
    <span className={styles.popWrap} ref={wrap} onPointerEnter={show} onPointerLeave={hide}>
      <button
        ref={btn}
        type="button"
        className={triggerClassName}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label={ariaLabel}
        onClick={() => {
          clearTimeout(timer.current);
          if (pinned) close();
          else {
            setOpen(true);
            setPinned(true);
            parent?.pin();
          }
        }}
      >
        {trigger}
      </button>
      {open &&
        createPortal(
          <span
            id={id}
            ref={panel}
            role="dialog"
            data-oauth-pop=""
            lang={locale}
            tabIndex={-1}
            aria-label={typeof trigger === "string" ? trigger : ariaLabel}
            className={styles.pop}
            onPointerEnter={() => {
              clearTimeout(timer.current);
              parent?.keep();
            }}
            onPointerLeave={hide}
          >
            {pinned && (
              <button type="button" className={styles.popClose} onClick={close} aria-label={t("close")}>
                <X size={14} aria-hidden="true" />
              </button>
            )}
            <ParentPopup.Provider value={family}>{children}</ParentPopup.Provider>
          </span>,
          document.body
        )}
    </span>
  );
}

export function InfoCard({ term, full, text, why }) {
  const t = useT(MESSAGES);
  return (
    <>
      <span className={styles.popTitle}>{term}</span>
      {full && <span className={styles.popFull}>{t("standsFor")} {full}</span>}
      <span className={styles.popText}><Rich text={text} /></span>
      {why && (
        <span className={styles.popWhy}>
          <strong>{t("whyItMatters")}</strong> <Rich text={why} />
        </span>
      )}
    </>
  );
}

function useEntry(id) {
  const extra = useContext(GlossaryContext);
  const { locale } = useLocale();
  const entry = glossaryEntry(id, extra);
  return entry ? localize(entry, locale) : null;
}

// An underlined term with a popup. Unknown ids render as plain text.
export function Term({ id, children }) {
  const entry = useEntry(id);
  if (!entry) return <>{children || id}</>;
  return (
    <Popover trigger={children || entry.term} triggerClassName={styles.term}>
      <InfoCard {...entry} />
    </Popover>
  );
}

// A small (i) button with the popup, for labels such as roles on the map.
export function InfoTip({ id, label }) {
  const entry = useEntry(id);
  const t = useT(MESSAGES);
  if (!entry) return null;
  return (
    <Popover
      trigger={<Info size={13} aria-hidden="true" />}
      triggerClassName={styles.infoTip}
      ariaLabel={t("explain", { term: label || entry.term })}
    >
      <InfoCard {...entry} />
    </Popover>
  );
}

// Renders text with [[id]] or [[id|shown text]] as terms with popups.
// Terms inside a popup open their own popup; the outer one stays open.
const TERM = /\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]/g;

export function Rich({ text }) {
  if (typeof text !== "string") return text ?? null;
  const parts = [];
  let last = 0;
  for (const m of text.matchAll(TERM)) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const [, id, shown] = m;
    parts.push(
      <Term key={m.index} id={id}>{shown}</Term>
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}

// Strips the markup, for aria-labels and other plain-text places.
export const plain = (text) =>
  typeof text === "string" ? text.replace(TERM, (_, id, shown) => shown || id) : text;
