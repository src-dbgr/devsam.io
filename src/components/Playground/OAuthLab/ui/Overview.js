import React, { useMemo } from "react";
import { ArrowRight, Ban } from "lucide-react";
import { localize, useLocale } from "../../../../i18n";
import { OVERVIEW } from "../overview";
import { PartyIcon } from "./icons";
import { Rich, Term } from "./Popover";
import styles from "../OAuthLab.module.css";

// The "Start here" chapter. flows: [{ id, title }] (localized), onPick(id) opens a flow.
export default function Overview({ flows, onPick }) {
  const { locale } = useLocale();
  const o = useMemo(() => localize(OVERVIEW, locale), [locale]);
  const titleOf = (id) => flows.find((f) => f.id === id)?.title || id;

  return (
    <details className={`${styles.chapter} ${styles.overviewChapter}`} open>
      <summary className={styles.overviewSummary}>
        <h2 className={styles.overviewTitle}>
          <span className={styles.flowNo}>00</span> {o.title}
        </h2>
      </summary>
      <p className={styles.lead}><Rich text={o.lead} /></p>

      <div className={styles.overviewGrid}>
        <section>
          <h3 className={styles.overviewH}>{o.rolesTitle}</h3>
          <ul className={styles.roleList}>
            {o.roles.map((r) => (
              <li key={r.term}>
                <span className={styles.roleIcon}><PartyIcon name={r.icon} size={18} strokeWidth={1.6} aria-hidden="true" /></span>
                <span>
                  <Term id={r.term}>{r.name}</Term>
                  <span className={styles.roleText}>{r.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h3 className={styles.overviewH}>{o.protocolsTitle}</h3>
          <p><Rich text={o.protocols} /></p>
          <h3 className={styles.overviewH}>{o.tokensTitle}</h3>
          <ul className={styles.tokenKinds}>
            {o.tokens.map((t) => (
              <li key={t.term}>
                <Term id={t.term}>{t.name}</Term>: {t.text}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <h3 className={styles.overviewH}>{o.guideTitle}</h3>
      <table className={styles.guide}>
        <thead>
          <tr>
            <th scope="col">{o.guideHead[0]}</th>
            <th scope="col">{o.guideHead[1]}</th>
          </tr>
        </thead>
        <tbody>
          {o.guide.map((g) => (
            <tr key={g.flow}>
              <td>{g.situation}</td>
              <td>
                <button type="button" className={styles.guideLink} onClick={() => onPick(g.flow)}>
                  {titleOf(g.flow)} <ArrowRight size={14} aria-hidden="true" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3 className={styles.overviewH}>{o.deprecatedTitle}</h3>
      <ul className={styles.deprecated}>
        {o.deprecated.map((d) => (
          <li key={d.name}>
            <Ban size={16} aria-hidden="true" />
            <span>
              <strong>{d.name}.</strong> <Rich text={d.text} />
            </span>
          </li>
        ))}
      </ul>
      <p className={styles.note}>{o.deprecatedSource}</p>
    </details>
  );
}
