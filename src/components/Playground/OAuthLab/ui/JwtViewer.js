import React, { useState } from "react";
import { CircleCheck, CircleX } from "lucide-react";
import { localize, useLocale, useT } from "../../../../i18n";
import { decodeJwt, verifyJwt, tamper } from "../engine/crypto";
import { claimInfo, TIME_CLAIMS } from "../engine/claims";
import { MESSAGES } from "../i18n";
import { Popover, Rich, plain } from "./Popover";
import styles from "../OAuthLab.module.css";

const fmtTime = (s) => new Date(s * 1000).toISOString().replace("T", " ").slice(0, 19);

function ClaimLine({ name, value, notes, isHeader, highlighted }) {
  const { locale } = useLocale();
  const t = useT(MESSAGES);
  const info = localize(claimInfo(name, notes, isHeader), locale);
  const shown = JSON.stringify(value);
  const key = `"${name}"`;
  return (
    <li className={`${styles.claim} ${highlighted ? styles.claimHighlight : ""}`}>
      <span className={styles.claimLine}>
        {info ? (
          <Popover trigger={key} triggerClassName={styles.claimKey}>
            <span className={styles.popTitle}>
              <code>{name}</code>
              {info.full && <> · {plain(info.full)}</>}
            </span>
            {info.text && <span className={styles.popText}><Rich text={info.text} /></span>}
            {info.note && (
              <span className={styles.popWhy}>
                <strong>{t("inThisToken")}</strong> <Rich text={info.note} />
              </span>
            )}
          </Popover>
        ) : (
          <span className={styles.claimKeyPlain}>{key}</span>
        )}
        <span className={styles.claimColon}>:</span>
        <span className={styles.claimValue}>{shown}</span>
        {TIME_CLAIMS.has(name) && typeof value === "number" && (
          <span className={styles.claimTime}>{t("readable", { time: fmtTime(value) })}</span>
        )}
      </span>
    </li>
  );
}

function JsonBlock({ title, obj, notes, isHeader, highlight = [], colorClass }) {
  return (
    <div className={styles.jsonBlock}>
      <span className={`${styles.jsonTitle} ${colorClass}`}>{title}</span>
      <ul className={styles.claims}>
        {Object.entries(obj).map(([k, v]) => (
          <ClaimLine key={k} name={k} value={v} notes={notes} isHeader={isHeader} highlighted={highlight.includes(k)} />
        ))}
      </ul>
    </div>
  );
}

export function SignatureCheck({ token, publicKey, issuer = "Entra ID" }) {
  const t = useT(MESSAGES);
  const [result, setResult] = useState(null);
  const run = async (tampered) => {
    const ok = await verifyJwt(tampered ? tamper(token) : token, publicKey);
    setResult({ ok, tampered });
  };
  return (
    <div className={styles.sigCheck}>
      <p className={styles.widgetExplain}><Rich text={t("sigExplain")} /></p>
      <div className={styles.sigButtons}>
        <button type="button" className={styles.pill} onClick={() => run(false)}>
          {t("verifyWith", { issuer: plain(issuer) })}
        </button>
        <button type="button" className={styles.pill} onClick={() => run(true)}>
          {t("tamperVerify")}
        </button>
      </div>
      {result && (
        <p className={`${styles.sigResult} ${result.ok ? styles.ok : styles.bad}`} role="status">
          {result.ok ? <CircleCheck size={18} aria-hidden="true" /> : <CircleX size={18} aria-hidden="true" />}
          {result.ok ? t("sigValid") : result.tampered ? t("sigTampered") : t("sigInvalid")}
        </p>
      )}
    </div>
  );
}

// verifyNote: the signature check is shown greyed out with this reason, for tokens that
// are not meant to be validated by anyone but their audience (Microsoft Graph tokens).
// hideEncoded starts with the encoded form collapsed, for comparing decoded claims.
export default function JwtViewer({ label, audience, value, notes = {}, highlight = [], publicKey, issuer, verifyNote, hideEncoded }) {
  const t = useT(MESSAGES);
  const [showRaw, setShowRaw] = useState(!hideEncoded);
  const { parts, header, payload } = decodeJwt(value);
  const offId = `${String(label).replace(/\W+/g, "-")}-verify-off`;
  return (
    <div className={styles.token}>
      <div className={styles.tokenHead}>
        <span className={styles.tokenLabel}>{plain(label)}</span>
        {audience && <span className={styles.badge}>{plain(audience)}</span>}
        <span className={styles.tokenMeta}>{t("jwtMeta", { n: value.length })}</span>
        <button type="button" className={styles.linkButton} onClick={() => setShowRaw((v) => !v)} aria-expanded={showRaw}>
          {showRaw ? t("hideEncoded") : t("showEncoded")}
        </button>
      </div>
      {showRaw && (
        <p className={styles.raw}>
          <span className={styles.partHeader}>{parts[0]}</span>.<span className={styles.partPayload}>{parts[1]}</span>.
          <span className={styles.partSig}>{parts[2]}</span>
        </p>
      )}
      <p className={styles.legend}>
        <span className={styles.partHeader}>{t("header")}</span> · <span className={styles.partPayload}>{t("payload")}</span> ·{" "}
        <span className={styles.partSig}>{t("signature")}</span>: <Rich text={t("legend").replace("base64url", "[[base64url]]")} />
      </p>
      <div className={styles.decoded}>
        <JsonBlock title={t("header")} obj={header} isHeader colorClass={styles.partHeader} />
        <JsonBlock title={t("payload")} obj={payload} notes={notes} highlight={highlight} colorClass={styles.partPayload} />
      </div>
      {verifyNote ? (
        <div className={styles.sigCheck}>
          <button type="button" className={styles.pill} disabled aria-describedby={offId}>
            {t("verifySignature")}
          </button>
          <p id={offId} className={`${styles.legend} ${styles.sigOff}`}><Rich text={verifyNote} /></p>
        </div>
      ) : (
        publicKey && <SignatureCheck token={value} publicKey={publicKey} issuer={issuer} />
      )}
    </div>
  );
}

export function OpaqueValue({ label, value, note }) {
  const t = useT(MESSAGES);
  return (
    <div className={styles.token}>
      <div className={styles.tokenHead}>
        <span className={styles.tokenLabel}>{plain(label)}</span>
        <span className={styles.tokenMeta}>{t("opaqueMeta", { n: value.length })}</span>
      </div>
      <p className={styles.raw}>{value}</p>
      {note && <p className={styles.legend}><Rich text={note} /></p>}
    </div>
  );
}
