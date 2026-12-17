// Continues the lead scenario: Mia is signed in and the SPA holds tokens. Texts are
// { en, de }; [[id]] or [[id|shown]] marks a glossary term (engine/glossary.js or
// flow.glossary below). See authCodePkce.js for the reference shape.

import { createPkce, randomString } from "../engine/crypto";
import { WORLD, nowSeconds } from "../engine/world";
import { userAccessToken, opaqueRefreshToken, authorizationCode } from "../engine/tokens";
import { urlWithParams, formBody, request, response, json, short, enc } from "../engine/http";

const { spa, api, users, group } = WORLD;
const SCOPES = `${api.appIdUri}/${api.scope} openid profile offline_access`;
const MIN = 60;
const HOUR = 3600;

const fmt = (s) => new Date(s * 1000).toISOString().replace("T", " ").slice(0, 16) + " UTC";
const httpDate = (s) => new Date(s * 1000).toUTCString();

const FOR_API = { en: "for the Expenses API", de: "für die Expenses API" };
const LINE_BREAKS = { en: "Line breaks added for readability.", de: "Zeilenumbrüche zur Lesbarkeit eingefügt." };

const oldAtNotes = (minsAgo) => ({
  iat: { en: "95 minutes ago, when the [[spa|SPA]] last got tokens.", de: "Vor 95 Minuten, als die [[spa|SPA]] zuletzt Tokens bekam." },
  exp: {
    en: `Passed ${minsAgo} minutes ago. From that moment every receiver must refuse this token, however genuine its signature.`,
    de: `Vor ${minsAgo} Minuten verstrichen. Ab diesem Moment muss jeder Empfänger das Token ablehnen, so echt seine Signatur auch ist.`,
  },
  roles: { en: "Still says Approver: a token is a snapshot of the moment it was issued.", de: "Sagt immer noch Approver: Ein Token ist eine Momentaufnahme seines Ausstellungszeitpunkts." },
});
const newAtNotes = (inGroup) => ({
  iat: { en: "Just now: this token comes from the renewal.", de: "Eben jetzt: Dieses Token stammt aus der Erneuerung." },
  exp: { en: "A new random lifetime of 60 to 90 minutes starts now.", de: "Eine neue zufällige Laufzeit von 60 bis 90 Minuten beginnt jetzt." },
  roles: { en: "Worked out again at the renewal, from Mia's group membership today.", de: "Bei der Erneuerung neu berechnet, aus Mias heutiger Gruppenmitgliedschaft." },
  ...(inGroup
    ? {}
    : {
        scp: {
          en: "Still there: the [[spa|SPA]] may still call the [[api|API]] for Mia. What she may do there is a separate question (roles), and that answer has changed: this token has no roles [[claim|claim]] at all.",
          de: "Noch da: Die [[spa|SPA]] darf die [[api|API]] weiterhin für Mia aufrufen. Was Mia dort darf, ist eine andere Frage (roles), und deren Antwort hat sich geändert: Dieses Token hat gar keinen [[claim|Claim]] roles.",
        },
      }),
});

const flow = {
  id: "refresh-token",
  title: { en: "Refresh Token Grant and token lifetimes", de: "Refresh Token Grant und Token-Laufzeiten" },
  subtitle: { en: "Staying signed in", de: "Angemeldet bleiben" },
  tagline: {
    en: "The access token expires, and the [[spa|SPA]] gets a new one without bothering the user.",
    de: "Das Access Token läuft ab, und die [[spa|SPA]] holt ein neues, ohne die Benutzerin zu stören.",
  },
  status: { en: "Fundamental", de: "Grundlage" },

  options: [
    {
      id: "change",
      label: { en: "What happened in the meantime", de: "Was in der Zwischenzeit geschah" },
      choices: [
        { value: "none", label: { en: "Nothing: Mia keeps working", de: "Nichts: Mia arbeitet weiter" } },
        { value: "role", label: { en: "Mia was removed from sg-expenses-approvers", de: "Mia wurde aus sg-expenses-approvers entfernt" } },
        { value: "old", label: { en: "Mia signed in more than 24 hours ago", de: "Mia hat sich vor über 24 Stunden angemeldet" } },
      ],
      default: "none",
      help: {
        en: "Removing Mia from the [[group|security group]] takes away the [[app-role|app role]] Expenses.Approver. A [[spa|SPA]]'s [[refresh-token|refresh token]] stops working 24 hours after sign-in.",
        de: "Wird Mia aus der [[group|Sicherheitsgruppe]] entfernt, verliert sie die [[app-role|App-Rolle]] Expenses.Approver. Das [[refresh-token|Refresh Token]] einer [[spa|SPA]] hört 24 Stunden nach der Anmeldung auf zu funktionieren.",
      },
    },
  ],

  parties: () => ["user", "browser", "spa", "entra", "api"],

  intro: {
    names: {
      en: "Refresh Token Grant ([[rfc|RFC]] 6749 §6, grant_type=refresh_token). Microsoft: refresh tokens; in [[msal|MSAL]] acquireTokenSilent.",
      de: "Refresh Token Grant ([[rfc|RFC]] 6749 §6, grant_type=refresh_token). Microsoft: Refresh Tokens; in [[msal|MSAL]] acquireTokenSilent.",
    },
    what: {
      en: "Continues the first flow: Mia is signed in and the [[spa|SPA]] holds tokens. [[access-token|Access tokens]] expire after about an hour, so a stolen one is not useful for long. The [[refresh-token|refresh token]] lets the SPA fetch new ones quietly, without asking Mia to sign in again.",
      de: "Setzt den ersten Ablauf fort: Mia ist angemeldet, und die [[spa|SPA]] hält Tokens. [[access-token|Access Tokens]] laufen nach etwa einer Stunde ab, damit ein gestohlenes nicht lange nützt. Mit dem [[refresh-token|Refresh Token]] holt die SPA still neue, ohne dass sich Mia neu anmelden muss.",
    },
    when: {
      en: "Every app with a signed-in user that runs longer than one access token lifetime. Libraries do the work; knowing how it works helps with expiry errors, sign-out and withdrawing access.",
      de: "Jede App mit angemeldeter Person, die länger läuft als ein Access Token lebt. Bibliotheken erledigen die Arbeit; wer den Ablauf kennt, versteht Ablauffehler, Abmeldung und den Entzug von Zugriff.",
    },
    today: {
      en: "[[msal|MSAL]] renews tokens with acquireTokenSilent, usually shortly before they expire. A hidden [[iframe]] can do this only where the browser allows [[third-party-cookies|third-party cookies]]. Safari and Firefox block them, so MSAL relies on refresh tokens and, where needed, a full-page [[redirect]].",
      de: "[[msal|MSAL]] erneuert Tokens mit acquireTokenSilent, meist kurz bevor sie ablaufen. Ein verstecktes [[iframe]] kann das nur, wo der Browser [[third-party-cookies|Third-Party-Cookies]] erlaubt. Safari und Firefox blockieren sie, darum setzt MSAL auf Refresh Tokens und, wo nötig, auf einen ganzseitigen [[redirect|Redirect]].",
    },
    crypto: {
      en: "Access tokens are [[jwt|JWTs]] signed with [[rs256|RS256]] and checked by the [[api|API]] on its own. Refresh tokens are encrypted by Microsoft: only Entra can read them.",
      de: "Access Tokens sind [[jwt|JWTs]], signiert mit [[rs256|RS256]], und die [[api|API]] prüft sie selbst. Refresh Tokens sind von Microsoft verschlüsselt: Nur Entra kann sie lesen.",
    },
    libraries: {
      en: "[[spa|SPA]]: @azure/msal-browser (acquireTokenSilent). [[api|API]]: the same token check as before; the expiry time is part of every check.",
      de: "[[spa|SPA]]: @azure/msal-browser (acquireTokenSilent). [[api|API]]: dieselbe Token-Prüfung wie bisher; die Ablaufzeit gehört zu jeder Prüfung.",
    },
  },

  setup: [
    [
      { en: "Nothing new", de: "Nichts Neues" },
      {
        en: "The same [[app-registration|app registrations]] as in Authorization Code + [[pkce|PKCE]]. The [[scope]] offline_access is what makes Entra issue a refresh token at all.",
        de: "Dieselben [[app-registration|App-Registrierungen]] wie bei Authorization Code + [[pkce|PKCE]]. Erst der [[scope|Scope]] offline_access bringt Entra dazu, überhaupt ein Refresh Token auszustellen.",
      },
    ],
    [
      { en: "Lifetimes (defaults)", de: "Laufzeiten (Standardwerte)" },
      {
        en: "[[token-lifetime|Access token]]: by default random, 60 to 90 minutes; an admin can set 10 minutes to 1 day with a token lifetime policy, and [[cae|CAE]] tokens live up to 28 hours. [[refresh-token-lifetime|Refresh token]] (not configurable): for a [[spa|SPA]] 24 hours from sign-in, fixed; for other apps 90 days according to Microsoft's table, for some guest sign-ins 12 or 24 hours; every use returns a fresh one, and an expired one fails with [[aadsts|AADSTS700082]].",
        de: "[[token-lifetime|Access Token]]: standardmässig zufällig, 60 bis 90 Minuten; ein Admin kann mit einer Token-Lifetime-Policy 10 Minuten bis 1 Tag festlegen, und [[cae|CAE]]-Tokens leben bis zu 28 Stunden. [[refresh-token-lifetime|Refresh Token]] (nicht einstellbar): für eine [[spa|SPA]] 24 Stunden ab Anmeldung, fix; für andere Apps laut der Tabelle von Microsoft 90 Tage, bei manchen Gast-Anmeldungen 12 oder 24 Stunden; jede Nutzung liefert ein frisches, und ein abgelaufenes scheitert mit [[aadsts|AADSTS700082]].",
      },
    ],
    [
      { en: "Withdrawing access", de: "Zugriff entziehen" },
      {
        en: "An admin can revoke a user's sessions in Entra (\"Revoke sessions\"): that makes all of the user's refresh tokens useless, but not access tokens already issued. A password change revokes less: only refresh tokens of apps without a secret (like this [[spa|SPA]]) that came from a password sign-in; tokens from passwordless sign-ins stay valid. See [[revocation]].",
        de: "Ein Admin kann in Entra die Sitzungen einer Person widerrufen (\"Revoke sessions\"): Das macht alle Refresh Tokens der Person unbrauchbar, nicht aber bereits ausgestellte Access Tokens. Ein Passwortwechsel widerruft weniger: nur Refresh Tokens von Apps ohne Geheimnis (wie dieser [[spa|SPA]]), die aus einer Anmeldung mit Passwort stammen; Tokens aus passwortlosen Anmeldungen bleiben gültig. Siehe [[revocation|Widerruf]].",
      },
    ],
  ],

  phases: [
    {
      id: "expire",
      title: { en: "Token expires", de: "Token läuft ab" },
      checkpoint: {
        have: { en: "The [[spa|SPA]] still holds an access token, but it has expired, and the [[api|API]] has refused it.", de: "Die [[spa|SPA]] hält noch ein Access Token, aber es ist abgelaufen, und die [[api|API]] hat es abgelehnt." },
        secured: [{ en: "A stolen access token is worthless once its expiry time (exp) has passed: with Entra's defaults at most about 90 minutes after it was issued.", de: "Ein gestohlenes Access Token ist wertlos, sobald seine Ablaufzeit (exp) vorbei ist: mit den Standardwerten von Entra höchstens etwa 90 Minuten nach der Ausstellung." }],
        missing: { en: "A valid access token, without making Mia sign in again.", de: "Ein gültiges Access Token, ohne dass sich Mia neu anmelden muss." },
      },
    },
    {
      id: "renew",
      title: { en: "Renew silently", de: "Still erneuern" },
      checkpoint: {
        have: { en: "Entra has looked at the refresh token and decided.", de: "Entra hat das Refresh Token angeschaut und entschieden." },
        secured: [
          { en: "A refresh token only works for the app it was issued to, and only within its lifetime.", de: "Ein Refresh Token funktioniert nur für die App, für die es ausgestellt wurde, und nur innerhalb seiner Laufzeit." },
          { en: "The roles in a new token reflect the user's group membership now, not at sign-in.", de: "Die Rollen in einem neuen Token entsprechen der heutigen Gruppenmitgliedschaft, nicht der bei der Anmeldung." },
        ],
        missing: { en: "The [[api|API]] has not seen the new token yet.", de: "Die [[api|API]] hat das neue Token noch nicht gesehen." },
      },
    },
    {
      id: "signin",
      title: { en: "Sign in again", de: "Neu anmelden" },
      checkpoint: {
        have: { en: "The [[spa|SPA]] holds fresh tokens and a refresh token with a new 24-hour window.", de: "Die [[spa|SPA]] hält frische Tokens und ein Refresh Token mit neuem 24-Stunden-Fenster." },
        secured: [{ en: "After 24 hours a [[spa|SPA]] must go back to Entra, which applies its current rules ([[mfa|MFA]], [[conditional-access|Conditional Access]]) again.", de: "Nach 24 Stunden muss eine [[spa|SPA]] zurück zu Entra, das seine aktuellen Regeln ([[mfa|MFA]], [[conditional-access|Conditional Access]]) erneut anwendet." }],
        missing: { en: "The [[api|API]] has not seen the new token yet.", de: "Die [[api|API]] hat das neue Token noch nicht gesehen." },
      },
    },
    {
      id: "retry",
      title: { en: "Call again", de: "Erneut aufrufen" },
      checkpoint: {
        have: { en: "The [[api|API]] has a valid token and decided on its current roles.", de: "Die [[api|API]] hat ein gültiges Token und hat anhand seiner aktuellen Rollen entschieden." },
        secured: [{ en: "Changes to permissions take effect at the next renewal at the latest.", de: "Änderungen an Berechtigungen wirken spätestens bei der nächsten Erneuerung." }],
        missing: "",
      },
    },
  ],

  checklist: [
    { id: "short", label: { en: "A stolen access token expires soon (by default within about 90 minutes)", de: "Ein gestohlenes Access Token läuft bald ab (standardmässig nach spätestens etwa 90 Minuten)" } },
    { id: "bound", label: { en: "A refresh token only works for its own app", de: "Ein Refresh Token funktioniert nur für seine eigene App" } },
    { id: "silent", label: { en: "New tokens without bothering the user", de: "Neue Tokens, ohne die Person zu stören" } },
    { id: "fresh", label: { en: "Roles are worked out again at every renewal", de: "Rollen werden bei jeder Erneuerung neu berechnet" } },
  ],

  summary: {
    achieved: {
      en: "The [[spa|SPA]] has a valid access token again without disturbing Mia. A stolen access token is worthless after about 90 minutes at most with the default lifetimes, and changes to permissions take effect at the next renewal at the latest, because the new token's roles are worked out again.",
      de: "Die [[spa|SPA]] hat wieder ein gültiges Access Token, ohne Mia zu stören. Ein gestohlenes Access Token ist mit den Standard-Laufzeiten nach spätestens etwa 90 Minuten wertlos, und Änderungen an Berechtigungen wirken spätestens bei der nächsten Erneuerung, weil die Rollen im neuen Token neu berechnet werden.",
    },
    protects: [
      { en: "Long-term misuse of a stolen access token ([[token-lifetime|short lifetime]])", de: "Langer Missbrauch eines gestohlenen Access Tokens ([[token-lifetime|kurze Laufzeit]])" },
      { en: "Outdated permissions (roles worked out again at renewal)", de: "Veraltete Berechtigungen (Rollen bei der Erneuerung neu berechnet)" },
      { en: "Refresh tokens redeemed by another app (tied to the [[client-id|client ID]])", de: "Refresh Tokens, die eine andere App einlöst (an die [[client-id|Client-ID]] gebunden)" },
      { en: "[[spa|SPA]] sessions that never end (fixed 24-hour limit)", de: "[[spa|SPA]]-Sitzungen ohne Ende (feste 24-Stunden-Grenze)" },
    ],
    doesNot: {
      en: "Withdrawing an access token that has already been issued: it stays valid until it expires, even after \"Revoke sessions\". [[cae|Continuous Access Evaluation]] closes that gap for apps and [[api|APIs]] that support it. Entra also does not notice when an old refresh token is used again: it replaces refresh tokens but does not invalidate the old ones (see [[rotation]]).",
      de: "Ein bereits ausgestelltes Access Token zurückziehen: Es bleibt bis zum Ablauf gültig, auch nach \"Revoke sessions\". [[cae|Continuous Access Evaluation]] schliesst diese Lücke für Apps und [[api|APIs]], die es unterstützen. Ausserdem merkt Entra nicht, wenn ein altes Refresh Token erneut benutzt wird: Es ersetzt Refresh Tokens, macht die alten aber nicht ungültig (siehe [[rotation|Rotation]]).",
    },
  },

  glossary: {
    "token-lifetime": {
      term: { en: "Token lifetime", de: "Token-Laufzeit" },
      text: {
        en: "How long a token is accepted; the end is in its exp [[claim|claim]]. By default Entra gives access tokens a random lifetime between 60 and 90 minutes; a token lifetime policy can set 10 minutes to 1 day.",
        de: "Wie lange ein Token akzeptiert wird; das Ende steht im [[claim|Claim]] exp. Standardmässig gibt Entra Access Tokens eine zufällige Laufzeit zwischen 60 und 90 Minuten; eine Token-Lifetime-Policy kann 10 Minuten bis 1 Tag festlegen.",
      },
      why: { en: "Whoever steals an access token can use it only until then.", de: "Wer ein Access Token stiehlt, kann es nur bis dahin benutzen." },
    },
    "refresh-token-lifetime": {
      term: { en: "Refresh token lifetime", de: "Laufzeit des Refresh Tokens" },
      text: {
        en: "At Entra: 24 hours for single-page apps, counted from sign-in and not extended by renewals. For other apps Microsoft's table gives 90 days; some guest sign-ins (direct federation, email one-time passcode) get 12 or 24 hours. Each use returns a new one. Not configurable.",
        de: "Bei Entra: 24 Stunden für Single-Page-Apps, ab der Anmeldung gezählt und durch Erneuerungen nicht verlängert. Für andere Apps nennt die Tabelle von Microsoft 90 Tage; manche Gast-Anmeldungen (direkte Föderation, Einmal-Passcode per E-Mail) bekommen 12 oder 24 Stunden. Jede Nutzung liefert ein neues. Nicht einstellbar.",
      },
      why: { en: "A token stored in the browser is easier to steal, so it lives shorter there.", de: "Ein im Browser gespeichertes Token ist leichter zu stehlen, darum lebt es dort kürzer." },
    },
    "silent-renewal": {
      term: { en: "Silent renewal", de: "Stille Erneuerung" },
      text: {
        en: "The app gets new tokens in the background, without the user noticing. In [[spa|SPAs]] today with the refresh token.",
        de: "Die App holt im Hintergrund neue Tokens, ohne dass die Person es merkt. In [[spa|SPAs]] heute mit dem Refresh Token.",
      },
    },
    rotation: {
      term: { en: "Refresh token rotation", de: "Rotation des Refresh Tokens" },
      text: {
        en: "Each use of a refresh token returns a new one, and the app keeps only the newest. Strict rotation, as [[rfc|RFC]] 9700 describes it, also makes the old one invalid and treats its reuse as theft. Entra replaces, but does not invalidate.",
        de: "Jede Benutzung eines Refresh Tokens liefert ein neues, und die App behält nur das neueste. Strenge Rotation, wie [[rfc|RFC]] 9700 sie beschreibt, macht zusätzlich das alte ungültig und wertet seine Wiederverwendung als Diebstahl. Entra ersetzt, macht aber nicht ungültig.",
      },
    },
    revocation: {
      term: { en: "Revocation", de: "Widerruf" },
      text: {
        en: "Withdrawing access early. \"Revoke sessions\" in Entra makes all of a user's refresh tokens useless; a password change only those of apps without a secret that came from a password sign-in. Access tokens already issued stay valid until they expire.",
        de: "Zugriff vorzeitig entziehen. \"Revoke sessions\" in Entra macht alle Refresh Tokens einer Person unbrauchbar; ein Passwortwechsel nur jene von Apps ohne Geheimnis, die aus einer Anmeldung mit Passwort stammen. Bereits ausgestellte Access Tokens bleiben bis zu ihrem Ablauf gültig.",
      },
      why: { en: "[[api|APIs]] check tokens on their own and never ask Entra, so they cannot hear about a revocation.", de: "[[api|APIs]] prüfen Tokens selbst und fragen Entra nie, darum erfahren sie nichts von einem Widerruf." },
    },
    cae: {
      term: "CAE",
      full: "Continuous Access Evaluation",
      text: {
        en: "An agreement between Entra and supporting [[api|APIs]] (such as Microsoft Graph): Entra tells them about critical events, for example an account disabled or sessions revoked, and they reject the user's tokens at once. In return, such tokens may live up to 28 hours.",
        de: "Eine Abmachung zwischen Entra und [[api|APIs]], die es unterstützen (etwa Microsoft Graph): Entra meldet ihnen kritische Ereignisse, zum Beispiel ein gesperrtes Konto oder widerrufene Sitzungen, und sie lehnen die Tokens der Person sofort ab. Dafür dürfen solche Tokens bis zu 28 Stunden leben.",
      },
    },
    iframe: {
      term: "iframe",
      text: {
        en: "A web page embedded inside another page, possibly invisible. A hidden iframe on login.microsoftonline.com can fetch tokens with Entra's sign-in [[cookie|cookie]], but only where the browser allows third-party cookies.",
        de: "Eine Webseite, die in eine andere eingebettet ist, auch unsichtbar. Ein verstecktes iframe auf login.microsoftonline.com kann mit dem Anmelde-Cookie von Entra Tokens holen, aber nur, wo der Browser Third-Party-Cookies erlaubt.",
      },
    },
    "third-party-cookies": {
      term: { en: "Third-party cookies", de: "Third-Party-Cookies" },
      text: {
        en: "[[cookie|Cookies]] of a site that is embedded in another site, for example Entra's cookie inside an iframe on expenses.example.com. Safari and Firefox block them to stop tracking across sites; Chrome still allowed them by default in December 2026.",
        de: "[[cookie|Cookies]] einer Website, die in eine andere eingebettet ist, etwa das Cookie von Entra in einem iframe auf expenses.example.com. Safari und Firefox blockieren sie, um seitenübergreifendes Tracking zu verhindern; Chrome erlaubte sie im Dezember 2026 standardmässig noch.",
      },
    },
  },

  async build(ctx, o) {
    const change = o.change || "none";
    const old = change === "old";
    const roleChange = change === "role";
    const mia = users.mia;
    const miaNow = roleChange ? { ...mia, inGroup: false } : mia;
    const key = ctx.keys.entra;
    const now = nowSeconds();
    const lastRenewal = now - 95 * MIN;
    const signedInAt = old ? now - 25 * HOUR : lastRenewal;
    const rtDeadline = signedInAt + 24 * HOUR;
    const oldAt = await userAccessToken(key, { user: mia, now: lastRenewal });
    const oldExp = lastRenewal + oldAt.expiresIn;
    const lifeMins = Math.round(oldAt.expiresIn / MIN);
    const minsAgo = Math.round((now - oldExp) / MIN);
    const newAt = await userAccessToken(key, { user: miaNow, now });
    const oldRt = opaqueRefreshToken();
    const newRt = opaqueRefreshToken();
    const tokenUrl = `/${WORLD.tenantId}/oauth2/v2.0/token`;

    const oldAtToken = (highlight) => ({
      label: { en: "Access token #1 (expired)", de: "Access Token #1 (abgelaufen)" },
      kind: "jwt",
      value: oldAt.token,
      audience: FOR_API,
      notes: oldAtNotes(minsAgo),
      highlight,
    });
    const newAtToken = (highlight) => ({
      label: { en: "Access token #2", de: "Access Token #2" },
      kind: "jwt",
      value: newAt.token,
      audience: FOR_API,
      notes: newAtNotes(miaNow.inGroup),
      highlight,
    });
    const newRtToken = (note) => ({ label: { en: "Refresh token #2", de: "Refresh Token #2" }, kind: "opaque", value: newRt, note });

    const steps = [];
    const add = (s) => steps.push(s);

    add({
      phase: "expire",
      from: "spa",
      to: "spa",
      kind: "internal",
      label: old ? { en: "fast-forward: +25 hours", de: "vorspulen: +25 Stunden" } : { en: "fast-forward: +95 minutes", de: "vorspulen: +95 Minuten" },
      holds: {
        spa: [{ en: "ID token", de: "ID-Token" }, { en: "access token #1 (expired)", de: "Access Token #1 (abgelaufen)" }, { en: "refresh token #1", de: "Refresh Token #1" }],
        entra: [{ en: "session: Mia", de: "Sitzung: Mia" }, ...(roleChange ? [{ en: "Mia left the group", de: "Mia nicht mehr in der Gruppe" }] : [])],
      },
      title: old
        ? { en: "Fast-forward: Mia signed in yesterday morning and has kept the expenses app ([[spa|SPA]]) open since.", de: "Vorspulen: Mia hat sich gestern Morgen angemeldet und die Spesen-App ([[spa|SPA]]) seither offen gelassen." }
        : { en: "Fast-forward 95 minutes: Mia comes back from a long meeting and clicks Reports.", de: "95 Minuten vorspulen: Mia kommt aus einer langen Sitzung zurück und klickt auf Spesenberichte." },
      detail: {
        en: `${old ? "Since then the SPA has quietly renewed its tokens about every hour, the last time 95 minutes ago. " : ""}The access token the [[spa|SPA]] holds was issued 95 minutes ago with a lifetime of ${lifeMins} minutes. Entra picks a random [[token-lifetime|lifetime]] between 60 and 90 minutes, so after 95 minutes every access token has expired.${roleChange ? ` Meanwhile an admin removed Mia from the [[group|group]] ${group.name}. The token the SPA holds still says she is an approver: a token is a snapshot of the moment it was issued.` : ""}`,
        de: `${old ? "Seither hat die SPA ihre Tokens etwa stündlich still erneuert, zuletzt vor 95 Minuten. " : ""}Das Access Token der [[spa|SPA]] wurde vor 95 Minuten mit einer Laufzeit von ${lifeMins} Minuten ausgestellt. Entra wählt eine zufällige [[token-lifetime|Laufzeit]] zwischen 60 und 90 Minuten; nach 95 Minuten ist also jedes Access Token abgelaufen.${roleChange ? ` In der Zwischenzeit hat ein Admin Mia aus der [[group|Gruppe]] ${group.name} entfernt. Das Token der SPA sagt immer noch, sie sei Approver: Ein Token ist eine Momentaufnahme seines Ausstellungszeitpunkts.` : ""}`,
      },
      wire: json({
        now: fmt(now),
        signed_in_at: fmt(signedInAt),
        access_token_1: { issued: fmt(lastRenewal), exp: fmt(oldExp), state: `expired ${minsAgo} min ago` },
        refresh_token_1: { valid_until: fmt(rtDeadline), rule: "SPA: 24 h from sign-in" },
      }),
      wireNote: {
        en: "The [[spa|SPA]]'s token store ([[msal|MSAL]] keeps it in [[session-storage|sessionStorage]] by default). The times come from your computer's clock.",
        de: "Der Token-Speicher der [[spa|SPA]] ([[msal|MSAL]] legt ihn standardmässig im [[session-storage|sessionStorage]] ab). Die Zeiten kommen von der Uhr deines Computers.",
      },
      fields: [
        { name: "now", text: { en: "The time after fast-forwarding.", de: "Die Zeit nach dem Vorspulen." } },
        { name: "signed_in_at", text: { en: "When Mia last signed in at Entra with the sign-in page (or [[sso|SSO]]).", de: "Wann sich Mia zuletzt über die Anmeldeseite (oder [[sso|SSO]]) bei Entra angemeldet hat." } },
        { name: "access_token_1.exp", text: { en: "The end of the access token's lifetime. It lies in the past.", de: "Das Ende der Laufzeit des Access Tokens. Es liegt in der Vergangenheit." } },
        { name: "refresh_token_1.valid_until", text: { en: "Until when Entra will accept the refresh token: 24 hours after sign-in, for a [[spa|SPA]].", de: "Bis wann Entra das Refresh Token annimmt: bei einer [[spa|SPA]] 24 Stunden nach der Anmeldung." } },
      ],
      tokens: [oldAtToken(roleChange ? ["iat", "exp", "roles"] : ["iat", "exp"])],
      achieved: { en: "The access token's time is up. The refresh token still offers a way back.", de: "Die Zeit des Access Tokens ist um. Das Refresh Token bietet noch einen Weg zurück." },
      terms: ["token-lifetime", "msal"],
    });
    add({
      phase: "expire",
      from: "spa",
      to: "api",
      kind: "request",
      channel: "back",
      label: { en: "GET /reports + expired token", de: "GET /reports + abgelaufenes Token" },
      carries: "access_token #1",
      title: { en: "The [[spa|SPA]] calls the [[api|API]] with the token it has.", de: "Die [[spa|SPA]] ruft die [[api|API]] mit dem Token auf, das sie hat." },
      detail: {
        en: "[[msal|MSAL]] normally renews a token shortly before it expires, so this call is rare. But a laptop waking from sleep does exactly this, and it shows what the [[api|API]] does with an expired token.",
        de: "[[msal|MSAL]] erneuert ein Token normalerweise kurz vor dem Ablauf, darum ist dieser Aufruf selten. Ein Laptop, der aus dem Ruhezustand erwacht, macht aber genau das, und es zeigt, was die [[api|API]] mit einem abgelaufenen Token tut.",
      },
      wire: request({ url: "/reports", host: "api.expenses.example.com", headers: { Authorization: `Bearer ${short(oldAt.token, 40)}`, Origin: spa.origin } }),
      fields: [
        { name: "Authorization: Bearer …", text: { en: "The access token, sent as a [[bearer|bearer token]]: whoever shows it gets in, if it is valid.", de: "Das Access Token, als [[bearer|Bearer Token]] geschickt: Wer es vorzeigt, kommt hinein, falls es gültig ist." } },
      ],
      achieved: { en: "The [[api|API]] receives a genuine token that has run out.", de: "Die [[api|API]] erhält ein echtes Token, dessen Zeit abgelaufen ist." },
    });
    add({
      phase: "expire",
      from: "api",
      to: "spa",
      kind: "response",
      channel: "back",
      label: "401 invalid_token",
      title: { en: "The [[api|API]] answers 401: the signature is fine, but the expiry time has passed.", de: "Die [[api|API]] antwortet mit 401: Die Signatur stimmt, aber die Ablaufzeit ist vorbei." },
      detail: {
        en: "The [[api|API]] checks the expiry time (exp) in every [[validation|token check]], allowing a few minutes at most for clocks that run slightly apart. It does not ask Entra: it would refuse the token even if Entra were down. The answer [[http-401-403|401]] says \"I don't know who you are\" (no valid token), and the header tells the [[spa|SPA]] why, so it knows a new token will help.",
        de: "Die [[api|API]] prüft die Ablaufzeit (exp) bei jeder [[validation|Token-Prüfung]] und lässt höchstens ein paar Minuten Spielraum für Uhren, die leicht abweichen. Sie fragt Entra nicht: Sie würde das Token auch ablehnen, wenn Entra ausgefallen wäre. Die Antwort [[http-401-403|401]] heisst \"Ich weiss nicht, wer du bist\" (kein gültiges Token), und der Header sagt der [[spa|SPA]] den Grund, damit sie weiss, dass ein neues Token hilft.",
      },
      wire: response({
        status: "401 Unauthorized",
        headers: { "WWW-Authenticate": `Bearer error="invalid_token", error_description="The token expired at '${httpDate(oldExp)}'"` },
      }),
      fields: [
        { name: "401 Unauthorized", text: { en: "No valid token. See [[http-401-403|401 vs. 403]].", de: "Kein gültiges Token. Siehe [[http-401-403|401 vs. 403]]." } },
        { name: "WWW-Authenticate", text: { en: "The standard header that tells a client how to authenticate and what went wrong.", de: "Der Standard-Header, der einem Client sagt, wie er sich ausweisen soll und was schiefging." } },
        { name: "error=\"invalid_token\"", text: { en: "The token is expired, damaged or not meant for this [[api|API]]. A new token may help.", de: "Das Token ist abgelaufen, beschädigt oder nicht für diese [[api|API]]. Ein neues Token kann helfen." } },
        { name: "error_description", text: { en: "A readable reason for developers: here the moment it expired.", de: "Ein lesbarer Grund für Entwickler: hier der Zeitpunkt des Ablaufs." } },
      ],
      reaction: { en: "[[msal|MSAL]] sees that the token has expired and asks Entra for a new one.", de: "[[msal|MSAL]] sieht, dass das Token abgelaufen ist, und fragt Entra nach einem neuen." },
      tokens: [oldAtToken(["exp"])],
      achieved: { en: "The expired token is refused. A thief holding it would be refused just the same.", de: "Das abgelaufene Token wird abgelehnt. Ein Dieb, der es hätte, würde genauso abgewiesen." },
      terms: ["http-401-403", "validation"],
      secures: ["short"],
      outcome: "error",
    });
    add({
      phase: "renew",
      from: "spa",
      to: "entra",
      kind: "request",
      channel: "back",
      label: { en: "POST /token: refresh_token", de: "POST /token: refresh_token" },
      holds: { entra: [{ en: "refresh token #1", de: "Refresh Token #1" }] },
      carries: "refresh_token #1",
      title: { en: "The [[spa|SPA]] sends the refresh token to Entra's [[token-endpoint|token endpoint]] and asks for new tokens.", de: "Die [[spa|SPA]] schickt das Refresh Token an den Token-Endpunkt von Entra und bittet um neue Tokens." },
      detail: {
        en: "[[msal|MSAL]]'s acquireTokenSilent does this on its own. It is a direct request from the browser to Entra (allowed by [[cors|CORS]]), with no client secret, because a [[spa|SPA]] cannot keep one. Entra accepts a SPA's refresh token only in exactly this kind of browser request. Renewing in a hidden [[iframe]] with Entra's sign-in [[cookie|cookie]] works only where [[third-party-cookies|third-party cookies]] are allowed; Safari and Firefox block them. The refresh token works in every browser.",
        de: "Das erledigt acquireTokenSilent von [[msal|MSAL]] selbständig. Es ist eine direkte Anfrage vom Browser an Entra (erlaubt durch [[cors|CORS]]), ohne Client Secret, weil eine [[spa|SPA]] keines bewahren kann. Entra nimmt das Refresh Token einer SPA nur in genau so einer Browser-Anfrage an. Erneuern in einem versteckten [[iframe]] mit dem Anmelde-Cookie von Entra klappt nur, wo [[third-party-cookies|Third-Party-Cookies]] erlaubt sind; Safari und Firefox blockieren sie. Das Refresh Token funktioniert in jedem Browser.",
      },
      wire: request({
        method: "POST",
        url: tokenUrl,
        host: "login.microsoftonline.com",
        headers: { "Content-Type": "application/x-www-form-urlencoded", Origin: spa.origin },
        body: formBody({
          client_id: spa.clientId,
          grant_type: "refresh_token",
          refresh_token: short(oldRt, 40),
          scope: enc(SCOPES),
        }),
      }),
      wireNote: LINE_BREAKS,
      fields: [
        { name: "client_id", text: { en: "The [[spa|SPA]]'s [[client-id|client ID]]. Must be the app the refresh token was issued to.", de: "Die [[client-id|Client-ID]] der [[spa|SPA]]. Muss die App sein, für die das Refresh Token ausgestellt wurde." } },
        { name: "grant_type=refresh_token", text: { en: "\"I am redeeming a refresh token.\"", de: "\"Ich löse ein Refresh Token ein.\"" } },
        { name: "refresh_token", text: { en: "Refresh token #1, as Entra sent it. The [[spa|SPA]] cannot read it.", de: "Refresh Token #1, so wie Entra es geschickt hat. Die [[spa|SPA]] kann es nicht lesen." } },
        { name: "scope", text: { en: "The same permissions as at sign-in. A refresh token can only get permissions the app has consent for; at Entra that includes other [[api|APIs]] the app was granted, which is how [[msal|MSAL]] silently gets a Graph token with it.", de: "Dieselben Berechtigungen wie bei der Anmeldung. Ein Refresh Token holt nur Berechtigungen, für die die App eine Einwilligung hat; bei Entra gehören auch andere [[api|APIs]] dazu, die der App erlaubt wurden. So holt [[msal|MSAL]] damit still ein Graph-Token." } },
        { name: "Origin", text: { en: "Set by the browser. It shows Entra that the request comes from the [[spa|SPA]]'s page in a browser.", de: "Vom Browser gesetzt. Es zeigt Entra, dass die Anfrage von der Seite der [[spa|SPA]] in einem Browser kommt." } },
      ],
      tokens: [{ label: { en: "Refresh token #1", de: "Refresh Token #1" }, kind: "opaque", value: oldRt, note: { en: "Encrypted by Microsoft and unreadable for the [[spa|SPA]]: never try to parse it. Only Entra knows what is inside.", de: "Von Microsoft verschlüsselt und für die [[spa|SPA]] unlesbar: nie auszuwerten versuchen. Nur Entra weiss, was drinsteht." } }],
      achieved: { en: "Entra receives the refresh token from the [[spa|SPA]], the app it was issued to.", de: "Entra erhält das Refresh Token von der [[spa|SPA]], für die es ausgestellt wurde." },
      terms: ["silent-renewal", "cors", "iframe", "third-party-cookies"],
    });
    add({
      phase: "renew",
      from: "entra",
      to: "entra",
      kind: "internal",
      label: old
        ? { en: "older than 24 h: refuse", de: "älter als 24 h: ablehnen" }
        : { en: "check refresh token, recompute roles", de: "Refresh Token prüfen, Rollen neu berechnen" },
      title: old
        ? { en: "Entra decrypts the refresh token and finds that the sign-in behind it is 25 hours old.", de: "Entra entschlüsselt das Refresh Token und stellt fest, dass die Anmeldung dahinter 25 Stunden alt ist." }
        : { en: "Entra decrypts the refresh token, checks it and works out Mia's [[claim|claims]] afresh.", de: "Entra entschlüsselt das Refresh Token, prüft es und stellt Mias [[claim|Claims]] neu zusammen." },
      detail: old
        ? {
            en: "A [[spa|SPA]]'s refresh token lives 24 hours, counted from sign-in. Every renewal hands out a new refresh token, but it keeps that same deadline. For other apps Microsoft gives 90 days. Neither can be changed. See [[refresh-token-lifetime|refresh token lifetime]].",
            de: "Das Refresh Token einer [[spa|SPA]] lebt 24 Stunden, ab der Anmeldung gezählt. Jede Erneuerung gibt ein neues Refresh Token aus, aber mit derselben Frist. Bei anderen Apps gibt Microsoft 90 Tage. Beides lässt sich nicht ändern. Siehe [[refresh-token-lifetime|Laufzeit des Refresh Tokens]].",
          }
        : {
            en: `Entra checks that the refresh token belongs to this client ID, has not expired and has not been revoked (for example by "Revoke sessions", or by a password change if Mia signed in with her password). Then it builds the new access token from the directory as it is today, not from a copy of the old token.${roleChange ? ` Mia is no longer in ${group.name}, so ${api.userRole} drops out of roles.` : ` Mia is still in ${group.name}, so roles keeps ${api.userRole}.`}`,
            de: `Entra prüft, ob das Refresh Token zu dieser Client-ID gehört, nicht abgelaufen und nicht widerrufen ist (etwa durch "Revoke sessions" oder, wenn sich Mia mit Passwort angemeldet hat, durch einen Passwortwechsel). Dann baut es das neue Access Token aus dem heutigen Stand des Verzeichnisses, nicht aus einer Kopie des alten Tokens.${roleChange ? ` Mia ist nicht mehr in ${group.name}, darum fällt ${api.userRole} aus roles weg.` : ` Mia ist noch in ${group.name}, darum bleibt ${api.userRole} in roles.`}`,
          },
      wire: json(
        old
          ? { client_id: "matches", signed_in_at: fmt(signedInAt), valid_until: fmt(rtDeadline), result: "expired: invalid_grant" }
          : { client_id: "matches", valid_until: fmt(rtDeadline), revoked: false, [`member_of_${group.name}`]: miaNow.inGroup, roles: miaNow.inGroup ? [api.userRole] : [] }
      ),
      wireNote: {
        en: "What Entra checks, shown as data. The real refresh token is encrypted; its content is Entra's business.",
        de: "Was Entra prüft, als Daten dargestellt. Das echte Refresh Token ist verschlüsselt; sein Inhalt ist Sache von Entra.",
      },
      fields: old
        ? [
            { name: "valid_until", text: { en: "24 hours after sign-in. That moment has passed.", de: "24 Stunden nach der Anmeldung. Dieser Moment ist vorbei." } },
            { name: "result", text: { en: "invalid_grant: the standard OAuth error for a code or refresh token that can no longer be used.", de: "invalid_grant: der Standardfehler von OAuth für einen Code oder ein Refresh Token, das nicht mehr verwendbar ist." } },
          ]
        : [
            { name: "client_id", text: { en: "The refresh token was issued to the [[spa|SPA]], and the SPA is asking. Another app could not redeem it.", de: "Das Refresh Token wurde für die [[spa|SPA]] ausgestellt, und die SPA fragt. Eine andere App könnte es nicht einlösen." } },
            { name: "revoked", text: { en: "Nobody has withdrawn Mia's sessions. See [[revocation]].", de: "Niemand hat Mias Sitzungen widerrufen. Siehe [[revocation|Widerruf]]." } },
            { name: "roles", text: { en: "Worked out now from the group membership, for the new access token.", de: "Jetzt aus der Gruppenmitgliedschaft berechnet, für das neue Access Token." } },
          ],
      holds: old ? undefined : { entra: [{ en: `roles: ${miaNow.inGroup ? api.userRole : "none"}`, de: `roles: ${miaNow.inGroup ? api.userRole : "keine"}` }] },
      achieved: old
        ? { en: "Entra will not renew: the 24 hours are up.", de: "Entra erneuert nicht: Die 24 Stunden sind um." }
        : { en: "Entra trusts the refresh token and knows Mia's current roles.", de: "Entra vertraut dem Refresh Token und kennt Mias aktuelle Rollen." },
      terms: ["refresh-token-lifetime", ...(old ? [] : ["revocation"])],
      secures: ["bound"],
      outcome: old ? "error" : undefined,
    });

    if (old) {
      const pkce = await createPkce();
      const state = randomString(16);
      const nonce = randomString(16);
      const code = authorizationCode();
      add({
        phase: "renew",
        from: "entra",
        to: "spa",
        kind: "response",
        channel: "back",
        label: "400 invalid_grant",
        title: { en: "Entra refuses: the [[spa|SPA]] must send Mia to sign in again.", de: "Entra lehnt ab: Die [[spa|SPA]] muss Mia zur erneuten Anmeldung schicken." },
        detail: {
          en: "[[aadsts|AADSTS700084]] ([[spa|SPA]] refresh token older than 24 hours). This is expected, not a fault: every 24 hours a SPA has to go through the sign-in flow again. [[msal|MSAL]] recognises the error and switches to an interactive request. Interactive does not have to mean that Mia types anything.",
          de: "[[aadsts|AADSTS700084]] ([[spa|SPA]]-Refresh-Token älter als 24 Stunden). Das ist so vorgesehen, kein Fehler: Alle 24 Stunden muss eine SPA den Anmeldeablauf erneut durchlaufen. [[msal|MSAL]] erkennt den Fehler und wechselt zu einer interaktiven Anfrage. Interaktiv heisst nicht unbedingt, dass Mia etwas eintippen muss.",
        },
        wire: response({
          status: "400 Bad Request",
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": spa.origin },
          body: json({
            error: "invalid_grant",
            error_description: "AADSTS700084: The refresh token was issued to a single page app (SPA), and therefore has a fixed, limited lifetime of 1.00:00:00, which cannot be extended. It is now expired and a new sign in request must be sent by the SPA to the sign in page.",
          }),
        }),
        fields: [
          { name: "error=invalid_grant", text: { en: "The refresh token can no longer be used.", de: "Das Refresh Token ist nicht mehr verwendbar." } },
          { name: "error_description", text: { en: "Entra's reason, with its numbered [[aadsts|AADSTS]] code. 1.00:00:00 means one day.", de: "Der Grund von Entra, mit seinem nummerierten [[aadsts|AADSTS]]-Code. 1.00:00:00 heisst ein Tag." } },
        ],
        achieved: { en: "The [[spa|SPA]] knows that silent renewal is over for this sign-in.", de: "Die [[spa|SPA]] weiss, dass die stille Erneuerung für diese Anmeldung vorbei ist." },
        terms: ["aadsts"],
        outcome: "error",
      });
      add({
        phase: "signin",
        from: "spa",
        to: "entra",
        via: "browser",
        kind: "request",
        channel: "front",
        label: { en: "redirect to /authorize", de: "Redirect zu /authorize" },
        holds: { spa: ["code_verifier"], entra: ["code_challenge"], browser: [{ en: "[[url|URL]] with challenge", de: "[[url|URL]] mit Challenge" }] },
        carries: "client_id, scope, code_challenge",
        title: { en: "The [[spa|SPA]] sends the whole page to Entra, as in the first flow, with a new [[pkce|PKCE]] pair.", de: "Die [[spa|SPA]] schickt die ganze Seite zu Entra, wie im ersten Ablauf, mit einem neuen [[pkce|PKCE]]-Paar." },
        detail: {
          en: "A full-page [[redirect]], not an iframe: the page is now on login.microsoftonline.com itself, so the browser sends Entra's own sign-in [[cookie|cookie]] along. The [[spa|SPA]] has saved where Mia was, so she comes back to the same place.",
          de: "Ein ganzseitiger [[redirect|Redirect]], kein iframe: Die Seite ist jetzt selbst auf login.microsoftonline.com, darum schickt der Browser das eigene Anmelde-Cookie von Entra mit. Die [[spa|SPA]] hat sich gemerkt, wo Mia war, sie kommt also an dieselbe Stelle zurück.",
        },
        wire: request({
          url: urlWithParams(`/${WORLD.tenantId}/oauth2/v2.0/authorize`, {
            client_id: spa.clientId,
            response_type: "code",
            redirect_uri: enc(spa.redirectUri),
            scope: enc(SCOPES),
            response_mode: "fragment",
            state,
            nonce,
            code_challenge: pkce.challenge,
            code_challenge_method: "S256",
            login_hint: enc(mia.upn),
          }),
          host: "login.microsoftonline.com",
        }),
        wireNote: { en: "Line breaks added for readability. %40 is [[url|URL]] encoding for @.", de: "Zeilenumbrüche zur Lesbarkeit eingefügt. %40 ist die [[url|URL]]-Codierung für @." },
        fields: [
          { name: "client_id, redirect_uri, scope", text: { en: "The same as at Mia's first sign-in.", de: "Dieselben wie bei Mias erster Anmeldung." } },
          { name: "state, nonce", text: { en: "New random values, so the [[spa|SPA]] recognises the answer to this request.", de: "Neue Zufallswerte, damit die [[spa|SPA]] die Antwort auf diese Anfrage erkennt." } },
          { name: "code_challenge", text: { en: "Fingerprint ([[hash]]) of a new secret. See [[pkce|PKCE]].", de: "Fingerabdruck ([[hash|Hash]]) eines neuen Geheimnisses. Siehe [[pkce|PKCE]]." } },
          { name: "login_hint", text: { en: "Tells Entra which account to use, so it does not ask Mia to pick one.", de: "Sagt Entra, welches Konto gemeint ist, damit es Mia nicht wählen lässt." } },
        ],
        achieved: { en: "Entra is asked for a fresh sign-in for Mia.", de: "Entra wird um eine frische Anmeldung für Mia gebeten." },
        terms: ["redirect", "pkce"],
      });
      add({
        phase: "signin",
        from: "entra",
        to: "entra",
        kind: "internal",
        label: { en: "SSO session found: no prompt", de: "SSO-Sitzung gefunden: keine Abfrage" },
        title: { en: "Entra finds Mia's sign-in session and needs nothing from her.", de: "Entra findet Mias Anmeldesitzung und braucht nichts von ihr." },
        detail: {
          en: "Mia's session at Entra outlives the [[spa|SPA]]'s refresh token: with \"Stay signed in\", or as long as the browser stays open. That is [[sso|single sign-on]]. Entra applies its current rules again; if they now demand [[mfa|MFA]], or the session has ended, Mia sees the sign-in page and proves who she is.",
          de: "Mias Sitzung bei Entra lebt länger als das Refresh Token der [[spa|SPA]]: mit \"Angemeldet bleiben\" oder solange der Browser offen bleibt. Das ist [[sso|Single Sign-on]]. Entra wendet seine aktuellen Regeln erneut an; verlangen sie jetzt [[mfa|MFA]] oder ist die Sitzung abgelaufen, sieht Mia die Anmeldeseite und weist sich aus.",
        },
        achieved: { en: "Mia is signed in again, usually without noticing.", de: "Mia ist wieder angemeldet, meist ohne es zu merken." },
        terms: ["sso"],
      });
      add({
        phase: "signin",
        from: "entra",
        to: "spa",
        via: "browser",
        kind: "response",
        channel: "front",
        label: { en: "redirect with code", de: "Redirect mit Code" },
        holds: { spa: ["code"], browser: [{ en: "[[url|URL]] with code", de: "[[url|URL]] mit Code" }] },
        carries: "code, state",
        title: { en: "Entra sends the browser back to the [[spa|SPA]] with a one-time code.", de: "Entra schickt den Browser mit einem Einmal-Code zur [[spa|SPA]] zurück." },
        detail: {
          en: "Exactly as in the first flow: the [[authorization-code|code]] lives about a minute, works once and is useless without the [[pkce|PKCE]] secret. The [[spa|SPA]] checks that state is the value it sent.",
          de: "Genau wie im ersten Ablauf: Der [[authorization-code|Code]] lebt etwa eine Minute, funktioniert einmal und ist ohne das [[pkce|PKCE]]-Geheimnis wertlos. Die [[spa|SPA]] prüft, ob state der Wert ist, den sie geschickt hat.",
        },
        wire: response({ status: "302 Found", headers: { Location: `${spa.redirectUri}#code=${short(code, 40)}&state=${state}` } }),
        fields: [
          { name: "302 Found + Location", text: { en: "A [[redirect]]: \"browser, load this address next\".", de: "Ein [[redirect|Redirect]]: \"Browser, lade als Nächstes diese Adresse\"." } },
          { name: "#code=…", text: { en: "The one-time code, after the # so it never reaches a server log.", de: "Der Einmal-Code, nach dem #, damit er nie in einem Server-Log landet." } },
          { name: "state", text: { en: "Must match the value the [[spa|SPA]] sent with the redirect to Entra.", de: "Muss zum Wert passen, den die [[spa|SPA]] beim Redirect zu Entra mitgeschickt hat." } },
        ],
        tokens: [{ label: { en: "Authorization code", de: "Authorization Code" }, kind: "opaque", value: code, note: { en: "Unreadable for the [[spa|SPA]]. Valid for about a minute, once.", de: "Für die [[spa|SPA]] unlesbar. Etwa eine Minute gültig, einmal." } }],
        achieved: { en: "The [[spa|SPA]] holds a fresh code.", de: "Die [[spa|SPA]] hält einen frischen Code." },
        terms: ["authorization-code"],
      });
      add({
        phase: "signin",
        from: "spa",
        to: "entra",
        kind: "request",
        channel: "back",
        label: { en: "POST /token: code + verifier", de: "POST /token: Code + Verifier" },
        carries: "code + code_verifier",
        title: { en: "The [[spa|SPA]] redeems the code together with its secret.", de: "Die [[spa|SPA]] löst den Code zusammen mit ihrem Geheimnis ein." },
        detail: {
          en: "The same request as in the first flow. Entra checks that the secret matches the [[hash|fingerprint]] it received, then issues tokens.",
          de: "Dieselbe Anfrage wie im ersten Ablauf. Entra prüft, ob das Geheimnis zum erhaltenen [[hash|Fingerabdruck]] passt, und stellt dann Tokens aus.",
        },
        wire: request({
          method: "POST",
          url: tokenUrl,
          host: "login.microsoftonline.com",
          headers: { "Content-Type": "application/x-www-form-urlencoded", Origin: spa.origin },
          body: formBody({
            client_id: spa.clientId,
            grant_type: "authorization_code",
            code: short(code, 40),
            redirect_uri: enc(spa.redirectUri),
            code_verifier: pkce.verifier,
            scope: enc(SCOPES),
          }),
        }),
        wireNote: LINE_BREAKS,
        fields: [
          { name: "grant_type=authorization_code", text: { en: "\"I am redeeming an authorization code.\"", de: "\"Ich löse einen Authorization Code ein.\"" } },
          { name: "code_verifier", text: { en: "The secret behind the fingerprint. Entra [[hash|hashes]] it and compares.", de: "Das Geheimnis hinter dem Fingerabdruck. Entra [[hash|hasht]] es und vergleicht." } },
        ],
        achieved: { en: "Entra can check that the [[spa|SPA]] redeeming the code is the one that started this sign-in.", de: "Entra kann prüfen, ob die [[spa|SPA]], die den Code einlöst, diese Anmeldung gestartet hat." },
        terms: ["token-endpoint"],
      });
      add({
        phase: "signin",
        from: "entra",
        to: "spa",
        kind: "response",
        channel: "back",
        label: { en: "200: new tokens", de: "200: neue Tokens" },
        holds: { spa: [{ en: "access token #2", de: "Access Token #2" }, { en: "refresh token #2 (new 24 h)", de: "Refresh Token #2 (neue 24 h)" }] },
        carries: "access_token, refresh_token, id_token",
        title: { en: "Entra issues fresh tokens, and the refresh token starts a new 24-hour window.", de: "Entra stellt frische Tokens aus, und das Refresh Token beginnt ein neues 24-Stunden-Fenster." },
        detail: {
          en: "The new sign-in restarts the clock. The roles in the access token are worked out now, from the directory as it is today.",
          de: "Die neue Anmeldung startet die Uhr neu. Die Rollen im Access Token werden jetzt berechnet, aus dem heutigen Stand des Verzeichnisses.",
        },
        wire: response({
          status: "200 OK",
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": spa.origin },
          body: json({
            token_type: "Bearer",
            scope: `${api.appIdUri}/${api.scope} openid profile`,
            expires_in: newAt.expiresIn,
            ext_expires_in: newAt.expiresIn,
            access_token: short(newAt.token, 32),
            refresh_token: short(newRt, 32),
            id_token: "eyJ0eXAiOiJKV1QiLCJhbGci…",
          }),
        }),
        wireNote: { en: "Tokens shortened here; open them in full below.", de: "Tokens hier gekürzt; unten vollständig." },
        fields: [
          { name: "expires_in", text: { en: "Seconds until the new access token expires: between 3600 and 5400.", de: "Sekunden, bis das neue Access Token abläuft: zwischen 3600 und 5400." } },
          { name: "refresh_token", text: { en: "A new refresh token, valid for 24 hours from this sign-in.", de: "Ein neues Refresh Token, 24 Stunden ab dieser Anmeldung gültig." } },
          { name: "id_token", text: { en: "A fresh ID token for the [[spa|SPA]], because [[msal|MSAL]] always asks for openid.", de: "Ein frisches ID-Token für die [[spa|SPA]], weil [[msal|MSAL]] immer openid verlangt." } },
        ],
        tokens: [newAtToken(["iat", "exp"]), newRtToken({ en: "Unreadable for the [[spa|SPA]]. A new 24-hour window starts with this sign-in.", de: "Für die [[spa|SPA]] unlesbar. Mit dieser Anmeldung beginnt ein neues 24-Stunden-Fenster." })],
        achieved: { en: "The [[spa|SPA]] has valid tokens again, and Mia most likely noticed nothing.", de: "Die [[spa|SPA]] hat wieder gültige Tokens, und Mia hat sehr wahrscheinlich nichts gemerkt." },
        secures: ["silent", "fresh"],
      });
    } else {
      add({
        phase: "renew",
        from: "entra",
        to: "spa",
        kind: "response",
        channel: "back",
        label: { en: "200: new access + refresh token", de: "200: neues Access + Refresh Token" },
        holds: { spa: [{ en: "access token #2", de: "Access Token #2" }, { en: "refresh token #2", de: "Refresh Token #2" }] },
        carries: "access_token, refresh_token",
        title: { en: "Entra returns a new access token and a new refresh token.", de: "Entra gibt ein neues Access Token und ein neues Refresh Token zurück." },
        detail: {
          en: `The [[spa|SPA]] replaces refresh token #1 with #2 and deletes the old one. To be precise: Entra does not invalidate #1. It keeps working until it expires or the sessions are revoked. [[rfc|RFC]] 9700, the OAuth security guide, describes strict [[rotation]], where using an old refresh token again counts as theft and stops the whole chain; Entra does not do that. The new refresh token keeps the old deadline: 24 hours after sign-in, at ${fmt(rtDeadline)}.${roleChange ? " The new access token has no roles claim: Mia is no longer an approver." : ""}`,
          de: `Die [[spa|SPA]] ersetzt Refresh Token #1 durch #2 und löscht das alte. Genau genommen macht Entra #1 nicht ungültig. Es funktioniert weiter, bis es abläuft oder die Sitzungen widerrufen werden. [[rfc|RFC]] 9700, der Sicherheitsleitfaden für OAuth, beschreibt strenge [[rotation|Rotation]], bei der die erneute Benutzung eines alten Refresh Tokens als Diebstahl gilt und die ganze Kette stoppt; Entra macht das nicht. Das neue Refresh Token behält die alte Frist: 24 Stunden nach der Anmeldung, um ${fmt(rtDeadline)}.${roleChange ? " Das neue Access Token hat keinen Claim roles: Mia ist kein Approver mehr." : ""}`,
        },
        wire: response({
          status: "200 OK",
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": spa.origin },
          body: json({
            token_type: "Bearer",
            scope: `${api.appIdUri}/${api.scope} openid profile`,
            expires_in: newAt.expiresIn,
            ext_expires_in: newAt.expiresIn,
            access_token: short(newAt.token, 32),
            refresh_token: short(newRt, 32),
            id_token: "eyJ0eXAiOiJKV1QiLCJhbGci…",
          }),
        }),
        wireNote: { en: "Tokens shortened here; open them in full below.", de: "Tokens hier gekürzt; unten vollständig." },
        fields: [
          { name: "expires_in", text: { en: "Seconds until the new access token expires: a new random value between 3600 and 5400.", de: "Sekunden, bis das neue Access Token abläuft: ein neuer Zufallswert zwischen 3600 und 5400." } },
          { name: "access_token", text: { en: "Access token #2, for the [[api|API]].", de: "Access Token #2, für die [[api|API]]." } },
          { name: "refresh_token", text: { en: "Refresh token #2. The [[spa|SPA]] keeps only this one from now on.", de: "Refresh Token #2. Die [[spa|SPA]] behält ab jetzt nur noch dieses." } },
          { name: "id_token", text: { en: "A fresh ID token for the [[spa|SPA]], because [[msal|MSAL]] always asks for openid.", de: "Ein frisches ID-Token für die [[spa|SPA]], weil [[msal|MSAL]] immer openid verlangt." } },
        ],
        tokens: [
          newAtToken(roleChange ? ["iat", "exp", "scp"] : ["iat", "exp", "roles"]),
          newRtToken({
            en: "Unreadable for the [[spa|SPA]]. Replaces refresh token #1, which the SPA deletes; Entra does not invalidate #1.",
            de: "Für die [[spa|SPA]] unlesbar. Ersetzt Refresh Token #1, das die SPA löscht; Entra macht #1 nicht ungültig.",
          }),
        ],
        achieved: { en: "The [[spa|SPA]] has a valid access token again, without disturbing Mia.", de: "Die [[spa|SPA]] hat wieder ein gültiges Access Token, ohne Mia zu stören." },
        terms: ["rotation"],
        secures: ["silent", "fresh"],
      });
    }

    add({
      phase: "retry",
      from: "spa",
      to: "api",
      kind: "request",
      channel: "back",
      label: { en: "GET /reports + new token", de: "GET /reports + neues Token" },
      holds: { api: [{ en: "access token #2", de: "Access Token #2" }] },
      carries: "access_token #2",
      title: { en: "The [[spa|SPA]] repeats the call with the new token.", de: "Die [[spa|SPA]] wiederholt den Aufruf mit dem neuen Token." },
      detail: {
        en: "[[msal|MSAL]] hands the new token to the code of the [[spa|SPA]], and the SPA repeats the request that failed. Mia only noticed a short delay.",
        de: "[[msal|MSAL]] gibt das neue Token an den Code der [[spa|SPA]], und die SPA wiederholt die gescheiterte Anfrage. Mia hat höchstens eine kurze Verzögerung bemerkt.",
      },
      wire: request({ url: "/reports", host: "api.expenses.example.com", headers: { Authorization: `Bearer ${short(newAt.token, 40)}`, Origin: spa.origin } }),
      achieved: { en: "The [[api|API]] receives a fresh token.", de: "Die [[api|API]] erhält ein frisches Token." },
    });
    add({
      phase: "retry",
      from: "api",
      to: "api",
      kind: "internal",
      label: miaNow.inGroup
        ? { en: "valid, roles has Approver: allow", de: "gültig, roles enthält Approver: erlauben" }
        : { en: "valid, but no roles: deny", de: "gültig, aber keine roles: ablehnen" },
      holds: { api: [{ en: "caller: Mia", de: "Aufruferin: Mia" }] },
      title: miaNow.inGroup
        ? { en: "The [[api|API]] checks the new token and finds the approver role.", de: "Die [[api|API]] prüft das neue Token und findet die Approver-Rolle." }
        : { en: "The token is valid, but it no longer carries the approver role.", de: "Das Token ist gültig, trägt aber die Approver-Rolle nicht mehr." },
      detail: {
        en: `The same checks as always: [[signature]], issuer, audience, expiry time, [[scope|scope]], then roles. The [[api|API]] checks with Entra's public keys on its own; it never asks Entra whether a token was withdrawn. That is why access tokens live so briefly: revoking Mia's sessions would stop the refresh token at once, but an access token already issued stays valid until it expires (see [[revocation]]). APIs that support [[cae|CAE]] hear about such events and can refuse tokens at once.${roleChange ? " Here the change has arrived: the old token would still have been accepted until it expired; the renewed one is not." : ""}`,
        de: `Dieselben Prüfungen wie immer: [[signature|Signatur]], Aussteller, Empfänger, Ablaufzeit, [[scope|Scope]], dann roles. Die [[api|API]] prüft selbst mit den öffentlichen Schlüsseln von Entra; sie fragt Entra nie, ob ein Token zurückgezogen wurde. Darum leben Access Tokens so kurz: Ein Widerruf von Mias Sitzungen würde das Refresh Token sofort stoppen, ein bereits ausgestelltes Access Token bleibt aber bis zu seinem Ablauf gültig (siehe [[revocation|Widerruf]]). APIs, die [[cae|CAE]] unterstützen, erfahren von solchen Ereignissen und können Tokens sofort ablehnen.${roleChange ? " Hier ist die Änderung angekommen: Das alte Token wäre bis zu seinem Ablauf noch akzeptiert worden; das erneuerte nicht." : ""}`,
      },
      tokens: [newAtToken(miaNow.inGroup ? ["exp", "roles"] : ["exp", "scp", "oid"])],
      achieved: miaNow.inGroup
        ? { en: "Mia is allowed, on a token that is only seconds old.", de: "Mia ist berechtigt, mit einem Token, das erst Sekunden alt ist." }
        : { en: "Removing Mia from the group took effect at the renewal.", de: "Mias Entfernung aus der Gruppe hat bei der Erneuerung gewirkt." },
      terms: ["revocation", "cae"],
      outcome: miaNow.inGroup ? "success" : "error",
    });
    add({
      phase: "retry",
      from: "api",
      to: "spa",
      kind: "response",
      channel: "back",
      label: miaNow.inGroup ? "200 OK" : "403 Forbidden",
      title: miaNow.inGroup
        ? { en: "The [[api|API]] returns Mia's reports.", de: "Die [[api|API]] liefert Mias Spesenberichte." }
        : { en: "The [[api|API]] answers 403 Forbidden.", de: "Die [[api|API]] antwortet mit 403 Forbidden." },
      detail: miaNow.inGroup
        ? {
            en: "This repeats about every hour, quietly, until the refresh token runs out or the sessions are revoked.",
            de: "Das wiederholt sich etwa jede Stunde, still, bis das Refresh Token ausläuft oder die Sitzungen widerrufen werden.",
          }
        : {
            en: "[[http-401-403|403]] means \"I know who you are, and you may not\". Mia is still signed in, but she may no longer approve. The change took effect at the first renewal after it, not the moment the admin made it.",
            de: "[[http-401-403|403]] heisst \"Ich weiss, wer du bist, und du darfst nicht\". Mia ist noch angemeldet, darf aber nicht mehr genehmigen. Die Änderung wirkte bei der ersten Erneuerung danach, nicht im Moment, als der Admin sie machte.",
          },
      wire: miaNow.inGroup
        ? response({ status: "200 OK", headers: { "Content-Type": "application/json" }, body: json([{ id: 4711, title: "Conference travel", amount: 1280, status: "pending" }]) })
        : response({ status: "403 Forbidden", headers: { "Content-Type": "application/json" }, body: json({ error: "forbidden", message: `Role ${api.userRole} required.` }) }),
      achieved: miaNow.inGroup
        ? { en: "Mia sees her data and never had to sign in again.", de: "Mia sieht ihre Daten und musste sich nie neu anmelden." }
        : { en: "Mia's lost permission is enforced.", de: "Mias entzogene Berechtigung wird durchgesetzt." },
      terms: miaNow.inGroup ? undefined : ["http-401-403"],
      outcome: miaNow.inGroup ? "success" : "error",
      end: true,
    });
    return steps;
  },
};

export default flow;
