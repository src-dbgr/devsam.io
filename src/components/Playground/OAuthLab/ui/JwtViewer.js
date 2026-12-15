import React, { useState } from "react";
import { CircleCheck, CircleX } from "lucide-react";
import { decodeJwt, verifyJwt, tamper } from "../engine/crypto";
import { explainClaim, TIME_CLAIMS } from "../engine/claims";
import styles from "../OAuthLab.module.css";

const fmtTime = (s) => new Date(s * 1000).toISOString().replace("T", " ").slice(0, 19) + " UTC";

function ClaimLine({ name, value, notes, isHeader, highlighted }) {
  const [open, setOpen] = useState(false);
  const text = explainClaim(name, notes, isHeader);
  const shown = JSON.stringify(value);
  return (
    <li className={`${styles.claim} ${highlighted ? styles.claimHighlight : ""}`}>
      <div className={styles.claimLine}>
        {text ? (
          <button
            type="button"
            className={styles.claimKey}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            &quot;{name}&quot;
          </button>
        ) : (
          <span className={styles.claimKeyPlain}>&quot;{name}&quot;</span>
        )}
        <span className={styles.claimColon}>:</span>
        <span className={styles.claimValue}>{shown}</span>
        {TIME_CLAIMS.has(name) && typeof value === "number" && (
          <span className={styles.claimTime}>{fmtTime(value)}</span>
        )}
      </div>
      {open && text && <p className={styles.claimText}>{text}</p>}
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
  const [result, setResult] = useState(null);
  const run = async (tampered) => {
    const t = tampered ? tamper(token) : token;
    const ok = await verifyJwt(t, publicKey);
    setResult({ ok, tampered });
  };
  return (
    <div className={styles.sigCheck}>
      <div className={styles.sigButtons}>
        <button type="button" className={styles.pill} onClick={() => run(false)}>
          Verify signature with {issuer}&apos;s public key
        </button>
        <button type="button" className={styles.pill} onClick={() => run(true)}>
          Change one character, then verify
        </button>
      </div>
      {result && (
        <p className={`${styles.sigResult} ${result.ok ? styles.ok : styles.bad}`} role="status">
          {result.ok ? <CircleCheck size={18} aria-hidden="true" /> : <CircleX size={18} aria-hidden="true" />}
          {result.ok
            ? "Valid: this token was signed with the private key behind the published key, and nothing was changed."
            : result.tampered
              ? "Invalid: one changed character in the payload breaks the signature. Nobody can alter a claim without the issuer's private key."
              : "Invalid signature."}
        </p>
      )}
    </div>
  );
}

// verifyNote: the signature check is shown greyed out with this reason, for tokens that
// are not meant to be validated by anyone but their audience (Microsoft Graph tokens).
// hideEncoded starts with the encoded form collapsed, for comparing decoded claims.
export default function JwtViewer({ label, audience, value, notes = {}, highlight = [], publicKey, issuer, verifyNote, hideEncoded }) {
  const [showRaw, setShowRaw] = useState(!hideEncoded);
  const { parts, header, payload } = decodeJwt(value);
  return (
    <div className={styles.token}>
      <div className={styles.tokenHead}>
        <span className={styles.tokenLabel}>{label}</span>
        {audience && <span className={styles.badge}>{audience}</span>}
        <span className={styles.tokenMeta}>JWT · {value.length} characters</span>
        <button type="button" className={styles.linkButton} onClick={() => setShowRaw((v) => !v)} aria-expanded={showRaw}>
          {showRaw ? "Hide encoded" : "Show encoded"}
        </button>
      </div>
      {showRaw && (
        <p className={styles.raw}>
          <span className={styles.partHeader}>{parts[0]}</span>.<span className={styles.partPayload}>{parts[1]}</span>.
          <span className={styles.partSig}>{parts[2]}</span>
        </p>
      )}
      <p className={styles.legend}>
        <span className={styles.partHeader}>Header</span> · <span className={styles.partPayload}>Payload</span> ·{" "}
        <span className={styles.partSig}>Signature</span>: three base64url parts, separated by dots. Anyone can decode the
        first two; click a claim to see what it means.
      </p>
      <div className={styles.decoded}>
        <JsonBlock title="Header" obj={header} isHeader colorClass={styles.partHeader} />
        <JsonBlock title="Payload" obj={payload} notes={notes} highlight={highlight} colorClass={styles.partPayload} />
      </div>
      {verifyNote ? (
        <div className={styles.sigCheck}>
          <button type="button" className={styles.pill} disabled aria-describedby={`${label.replace(/\W+/g, "-")}-verify-off`}>
            Verify signature
          </button>
          <p id={`${label.replace(/\W+/g, "-")}-verify-off`} className={`${styles.legend} ${styles.sigOff}`}>{verifyNote}</p>
        </div>
      ) : (
        publicKey && <SignatureCheck token={value} publicKey={publicKey} issuer={issuer} />
      )}
    </div>
  );
}

export function OpaqueValue({ label, value, note }) {
  return (
    <div className={styles.token}>
      <div className={styles.tokenHead}>
        <span className={styles.tokenLabel}>{label}</span>
        <span className={styles.tokenMeta}>opaque · {value.length} characters</span>
      </div>
      <p className={styles.raw}>{value}</p>
      {note && <p className={styles.legend}>{note}</p>}
    </div>
  );
}
