// On-Behalf-Of: continues the reference flow (authCodePkce.js). The Expenses API holds
// Mia's token A and exchanges it at Entra for token B, which is for Microsoft Graph and
// still in Mia's name. Texts are { en, de }; [[id]] marks a glossary term.

import { createSigningKey, signJwt, thumbprintSha1 } from "../engine/crypto";
import { WORLD, OPAQUE, nowSeconds, accessTokenLifetime } from "../engine/world";
import { userAccessToken } from "../engine/tokens";
import { formBody, request, response, json, short, enc } from "../engine/http";

const { spa, api, users } = WORLD;
const GRAPH = "https://graph.microsoft.com";
const GRAPH_SCOPE = `${GRAPH}/User.Read`;
const TOKEN_URL = `${WORLD.authority}/oauth2/v2.0/token`;
const OBO_GRANT = "urn:ietf:params:oauth:grant-type:jwt-bearer";
const ASSERTION_TYPE = "urn:ietf:params:oauth:client-assertion-type:jwt-bearer";

// Mia's ID as Graph sees it: sub is pairwise, so it differs from the one in token A.
const SUB_FOR_GRAPH = "hV4mQ8zL1cX7nB2pK9sT5wR0yF3gJ6dA-eUoN_iQtMb";

// Token B: a delegated access token for Microsoft Graph. Graph accepts only v1.0 tokens,
// so Entra issues this format whatever version the caller's own tokens use: the resource
// decides. Note appid (not azp), upn, and the sts.windows.net issuer.
async function graphAccessToken(key, { user, now, lifetime }) {
  const [given, family] = user.name.split(" ");
  const token = await signJwt(
    { typ: "JWT", alg: "RS256", x5t: key.kid, kid: key.kid },
    {
      aud: GRAPH,
      iss: WORLD.issuerV1,
      iat: now,
      nbf: now,
      exp: now + lifetime,
      acr: "1",
      aio: OPAQUE.aio,
      amr: ["pwd", "mfa"],
      app_displayname: api.name,
      appid: api.clientId,
      appidacr: "2",
      family_name: family,
      given_name: given,
      idtyp: "user",
      name: user.name,
      oid: user.oid,
      rh: OPAQUE.rh,
      scp: "User.Read",
      sub: SUB_FOR_GRAPH,
      tid: WORLD.tenantId,
      unique_name: user.upn,
      upn: user.upn,
      uti: OPAQUE.uti,
      ver: "1.0",
    },
    key
  );
  return { token, expiresIn: lifetime };
}

// Client assertion (RFC 7523): a short JWT the API signs with its certificate's private
// key to prove to Entra who it is. Entra checks it against the registered certificate.
// Microsoft pairs RS256 with the SHA-1 thumbprint x5t (x5t#S256 goes with PS256).
async function clientAssertion(certKey, thumbprint, now) {
  return signJwt(
    { alg: "RS256", typ: "JWT", x5t: thumbprint },
    {
      aud: TOKEN_URL,
      iss: api.clientId,
      sub: api.clientId,
      jti: crypto.randomUUID(),
      iat: now,
      nbf: now,
      exp: now + 600,
    },
    certKey
  );
}

const TOKEN_A_NOTES = {
  aud: { en: "The Expenses API. Graph would reject this token, because it is not addressed to Graph. That is why the [[api|API]] cannot simply pass it on.", de: "Die Expenses API. Graph würde dieses Token ablehnen, weil es nicht an Graph adressiert ist. Darum kann die [[api|API]] es nicht einfach weiterreichen." },
  iss: { en: "The v2.0 issuer, because the Expenses API asked for v2.0 tokens in its registration.", de: "Der v2.0-Aussteller, weil die Expenses API in ihrer Registrierung v2.0-Tokens verlangt hat." },
  azp: { en: "The [[spa|SPA]]: the app Mia signed in to.", de: "Die [[spa|SPA]]: die App, bei der sich Mia angemeldet hat." },
  azpacr: { en: "0: the [[spa|SPA]] could not prove its identity with a secret (it is a public client).", de: "0: Die [[spa|SPA]] konnte sich nicht mit einem Geheimnis ausweisen (sie ist ein Public Client)." },
  scp: { en: "What the [[spa|SPA]] may do in the Expenses API in Mia's name. Nothing about Graph.", de: "Was die [[spa|SPA]] in der Expenses API in Mias Namen darf. Nichts über Graph." },
  oid: { en: "Mia. This stays the same in token B.", de: "Mia. Das bleibt in Token B gleich." },
  ver: { en: "2.0: the Expenses API chose this format for its own tokens.", de: "2.0: Die Expenses API hat dieses Format für ihre eigenen Tokens gewählt." },
};

const TOKEN_B_NOTES = {
  aud: { en: "Microsoft Graph. Only Graph accepts this token; even the Expenses API could not use it against itself.", de: "Microsoft Graph. Nur Graph akzeptiert dieses Token; nicht einmal die Expenses API könnte es bei sich selbst verwenden." },
  iss: { en: "The v1.0 issuer (sts.windows.net). Graph only takes v1.0 tokens: the [[api|API]] a token is for decides its format.", de: "Der v1.0-Aussteller (sts.windows.net). Graph nimmt nur v1.0-Tokens: Die [[api|API]], für die ein Token bestimmt ist, entscheidet über sein Format." },
  appid: { en: "The Expenses API: the app that asks Graph for Mia's data. In token A this place was taken by the [[spa|SPA]] (azp).", de: "Die Expenses API: die App, die Graph nach Mias Daten fragt. In Token A stand hier die [[spa|SPA]] (azp)." },
  appidacr: { en: "2: the Expenses API proved its identity with a certificate when it asked for this token.", de: "2: Die Expenses API hat sich beim Anfordern dieses Tokens mit einem Zertifikat ausgewiesen." },
  app_displayname: { en: "Display name of the app acting for the user.", de: "Anzeigename der App, die für die Person handelt." },
  scp: { en: "Only User.Read: what an admin allowed the Expenses API to do in Graph for a user.", de: "Nur User.Read: was ein Admin der Expenses API in Graph für eine Person erlaubt hat." },
  oid: { en: "Still Mia. The token was exchanged; the person stayed the same.", de: "Immer noch Mia. Das Token wurde getauscht, die Person ist dieselbe geblieben." },
  upn: { en: "Mia's sign-in name, as v1.0 tokens carry it. For display and lookup only, never for access decisions.", de: "Mias Anmeldename, wie ihn v1.0-Tokens tragen. Nur zur Anzeige und zum Nachschlagen, nie für Zugriffsentscheide." },
  unique_name: { en: "Again Mia's sign-in name (v1.0). Display only.", de: "Nochmals Mias Anmeldename (v1.0). Nur zur Anzeige." },
  sub: { en: "Different from token A, because sub is pairwise: this is Mia as Graph sees her.", de: "Anders als in Token A, weil sub paarweise ist: So sieht Graph Mia." },
  acr: { en: "Authentication context class reference. Microsoft only documents the value 0: the user did not meet the requirements of ISO/IEC 29115. Other values, such as 1 here, are not documented.", de: "Authentication Context Class Reference. Microsoft dokumentiert nur den Wert 0: Die Person hat die Anforderungen von ISO/IEC 29115 nicht erfüllt. Andere Werte, wie hier 1, sind nicht dokumentiert." },
  amr: { en: "How Mia signed in at the start: password and [[mfa|MFA]]. Taken over from token A's sign-in.", de: "Wie sich Mia am Anfang angemeldet hat: Passwort und [[mfa|MFA]]. Aus der Anmeldung von Token A übernommen." },
  given_name: { en: "Mia's first name, for display.", de: "Mias Vorname, zur Anzeige." },
  family_name: { en: "Mia's last name, for display.", de: "Mias Nachname, zur Anzeige." },
  idtyp: { en: "user: a token for a person, not for an app acting on its own.", de: "user: ein Token für eine Person, nicht für eine App, die für sich selbst handelt." },
  ver: { en: "1.0: Graph's format.", de: "1.0: das Format von Graph." },
};

const ASSERTION_NOTES = {
  aud: { en: "Entra's token [[endpoint|endpoint]]. The assertion is only valid there, so it cannot be used anywhere else.", de: "Der Token-Endpunkt von Entra. Die Assertion gilt nur dort und lässt sich nirgends sonst verwenden." },
  iss: { en: "The Expenses API's client ID: the [[api|API]] vouches for itself.", de: "Die Client-ID der Expenses API: Die [[api|API]] bürgt für sich selbst." },
  sub: { en: "Also the [[api|API]]'s client ID: the API is speaking about itself.", de: "Ebenfalls die Client-ID der [[api|API]]: Die API spricht über sich selbst." },
  jti: { en: "A unique ID for this assertion. A server may remember it to notice if the same assertion is used again.", de: "Eine eindeutige ID für diese Assertion. Ein Server darf sie sich merken, um zu erkennen, wenn dieselbe Assertion nochmals verwendet wird." },
  exp: { en: "Ten minutes after issue. Kept short by convention ([[msal|MSAL]] uses ten minutes), so a leaked assertion soon becomes useless; Entra itself does not enforce a maximum.", de: "Zehn Minuten nach Ausstellung. Nach Konvention kurz gehalten ([[msal|MSAL]] verwendet zehn Minuten), damit eine abgeflossene Assertion bald wertlos ist; Entra selbst erzwingt kein Maximum." },
};

const GRAPH_VERIFY_NOTE = {
  en: "Greyed out on purpose. Microsoft says tokens for Graph are meant for Graph alone: their format may change, and nobody else should validate them. The Expenses API just passes token B on; only Graph checks it.",
  de: "Absichtlich ausgegraut. Laut Microsoft sind Tokens für Graph nur für Graph bestimmt: Ihr Format kann sich ändern, und niemand sonst soll sie prüfen. Die Expenses API reicht Token B nur weiter; prüfen tut es allein Graph.",
};

const ERRORS = {
  consent: {
    label: { en: "no consent: stop", de: "kein Consent: Stopp" },
    title: { en: "Entra finds that nobody has agreed that the Expenses API may read user profiles in Graph.", de: "Entra stellt fest, dass niemand zugestimmt hat, dass die Expenses API in Graph Profile lesen darf." },
    reply: {
      error: "invalid_grant",
      error_description: `AADSTS65001: The user or administrator has not consented to use the application with ID '${api.clientId}' named '${api.name}'. Send an interactive authorization request for this user and resource.`,
      error_codes: [65001],
      suberror: "consent_required",
    },
    detail: {
      en: "In this variant the admin skipped the [[consent]] step in the setup. Mia cannot agree here herself: she never talks to the Expenses API directly, only the [[spa|SPA]] does. So Entra issues nothing.",
      de: "In dieser Variante hat der Admin den [[consent|Consent]]-Schritt im Setup ausgelassen. Mia kann hier nicht selbst zustimmen: Sie spricht nie direkt mit der Expenses API, nur die [[spa|SPA]] tut das. Also stellt Entra nichts aus.",
    },
    fix: {
      en: "The fix: an admin grants [[consent|consent]] for User.Read to the Expenses API once, for the whole company. (Alternatively Mia is asked at her next sign-in to the [[spa|SPA]], if the SPA is registered as a known client of the [[api|API]].)",
      de: "Die Lösung: Ein Admin erteilt der Expenses API einmal den [[consent|Consent]] für User.Read, für die ganze Firma. (Alternativ wird Mia bei ihrer nächsten Anmeldung in der [[spa|SPA]] gefragt, wenn die SPA als bekannter Client der [[api|API]] eingetragen ist.)",
    },
    // Token A is fine; the API's own grant for Graph is missing. So no scope hint for
    // the SPA: asking Entra for Graph scopes itself would not fix the API's grant.
    status: "403 Forbidden",
    wwwAuth: `Bearer error="insufficient_scope", error_description="The Expenses API lacks consent for Graph User.Read"`,
  },
  ca: {
    label: { en: "MFA required: stop", de: "MFA verlangt: Stopp" },
    title: { en: "A Conditional Access rule for Graph demands [[mfa|MFA]], and this time Mia signed in with her password only.", de: "Eine Conditional-Access-Regel für Graph verlangt [[mfa|MFA]], und diesmal hat sich Mia nur mit dem Passwort angemeldet." },
    reply: {
      error: "interaction_required",
      error_description: "AADSTS50076: Due to a configuration change made by your administrator, or because you moved to a new location, you must use multi-factor authentication to access 'https://graph.microsoft.com'.",
      error_codes: [50076],
      suberror: "basic_action",
      claims: '{"access_token":{"polids":{"essential":true,"values":["7d1c9e2a-3b4f-4a6d-8e5c-0f2b9a7d6c41"]}}}',
    },
    detail: {
      en: "In this variant the Expenses app itself does not require [[mfa|MFA]], so Mia used only her password. The [[conditional-access|Conditional Access]] rule applies to Graph, not to the Expenses API, so it only shows up now. The [[api|API]] cannot do MFA for Mia: only Mia can, in her browser.",
      de: "In dieser Variante verlangt die Expenses-App selbst kein [[mfa|MFA]], also hat Mia nur ihr Passwort verwendet. Die [[conditional-access|Conditional-Access]]-Regel gilt für Graph, nicht für die Expenses API, darum zeigt sie sich erst jetzt. Die [[api|API]] kann MFA nicht für Mia erledigen: Das kann nur Mia selbst, in ihrem Browser.",
    },
    fix: {
      en: "[[msal|MSAL]] in the [[spa|SPA]] sends Mia back to Entra with this challenge. She confirms with her second factor, the SPA gets a new token A, and the profile request is tried again.",
      de: "[[msal|MSAL]] in der [[spa|SPA]] schickt Mia mit dieser Challenge zurück zu Entra. Sie bestätigt mit ihrem zweiten Faktor, die SPA erhält ein neues Token A, und die Profil-Anfrage wird wiederholt.",
    },
    status: "401 Unauthorized",
  },
};

const flow = {
  id: "on-behalf-of",
  title: "On-Behalf-Of",
  subtitle: { en: "Expenses API calls Graph as Mia", de: "Die Expenses API ruft Graph als Mia auf" },
  tagline: {
    en: "An [[api|API]] that received a user's token gets a token for a further API, for the same user, without asking her again.",
    de: "Eine [[api|API]], die das Token einer Person erhalten hat, holt ein Token für eine weitere API, für dieselbe Person, ohne sie erneut zu fragen.",
  },
  status: { en: "Special case", de: "Spezialfall" },

  options: [
    {
      id: "result",
      label: { en: "What Entra finds at the exchange", de: "Was Entra beim Tausch feststellt" },
      choices: [
        { value: "ok", label: { en: "All in place", de: "Alles in Ordnung" } },
        { value: "consent", label: { en: "Consent missing", de: "Consent fehlt" } },
        { value: "ca", label: { en: "MFA required for Graph", de: "MFA für Graph verlangt" } },
      ],
      default: "ok",
      help: {
        en: "Two reasons why Entra refuses the exchange: nobody gave [[consent]] for the [[api|API]]'s Graph permission, or a [[conditional-access|Conditional Access]] rule for Graph demands [[mfa|MFA]].",
        de: "Zwei Gründe, warum Entra den Tausch ablehnt: Niemand hat der Graph-Berechtigung der [[api|API]] [[consent|zugestimmt]], oder eine [[conditional-access|Conditional-Access]]-Regel für Graph verlangt [[mfa|MFA]].",
      },
    },
  ],

  parties: () => ["user", "browser", "spa", "api", "entra", "graph"],

  // The Expenses API in the middle: it talks to the SPA, to Entra and to Graph.
  layout: {
    user: { x: 115, y: 95 },
    browser: { frame: { x: 20, y: 185, w: 330, h: 350 } },
    spa: { x: 185, y: 380 },
    api: { x: 565, y: 300 },
    entra: { x: 870, y: 105 },
    graph: { x: 870, y: 470 },
  },

  intro: {
    what: {
      en: "\"On behalf of\" means: one app acts for a person towards another system, as if with a power of attorney. Here the Expenses API needs Mia's photo from [[microsoft-graph|Microsoft Graph]]. Mia's token is a key card for the Expenses API only, so the [[api|API]] cannot use it at Graph. Instead it goes to Entra, shows Mia's card and its own ID, and gets a new card for Graph: in Mia's name, limited to what Mia and the admin allowed. Mia is not asked again.",
      de: "\"On behalf of\" heisst \"im Namen von\": Eine App handelt für eine Person gegenüber einem anderen System, wie mit einer Vollmacht. Hier braucht die Expenses API Mias Foto aus [[microsoft-graph|Microsoft Graph]]. Mias Token ist eine Zutrittskarte nur für die Expenses API, also kann die [[api|API]] es bei Graph nicht verwenden. Stattdessen geht sie zu Entra, zeigt Mias Karte und ihren eigenen Ausweis und erhält eine neue Karte für Graph: in Mias Namen, beschränkt auf das, was Mia und der Admin erlaubt haben. Mia wird nicht nochmals gefragt.",
    },
    when: {
      en: "An [[api|API]] that must call Graph or another API as the signed-in person, so that this person's own permissions apply there. Only for [[confidential-client|confidential clients]]: the API needs a certificate or secret to prove who it is.",
      de: "Eine [[api|API]], die Graph oder eine andere API als die angemeldete Person aufrufen muss, damit dort deren eigene Berechtigungen gelten. Nur für [[confidential-client|Confidential Clients]]: Die API braucht ein Zertifikat oder Secret, um sich auszuweisen.",
    },
    today: {
      en: "[[backend|Backends]] that read the user's profile, mail, calendar or files from Graph; [[api|APIs]] that call other internal APIs with the user's identity. Related to the standard Token Exchange ([[rfc|RFC]] 8693), but Microsoft's own variant with its own parameters.",
      de: "[[backend|Backends]], die Profil, Mails, Kalender oder Dateien der Person aus Graph lesen; [[api|APIs]], die mit der Identität der Person weitere interne APIs aufrufen. Verwandt mit dem Standard Token Exchange ([[rfc|RFC]] 8693), aber eine eigene Variante von Microsoft mit eigenen Parametern.",
    },
    crypto: {
      en: "Token A and token B are [[jwt|JWTs]] signed by Entra with [[rs256|RS256]]. The [[api|API]] proves its identity with a [[client-assertion|client assertion]]: a JWT signed with the private key of its [[certificate]] ([[rfc|RFC]] 7523).",
      de: "Token A und Token B sind [[jwt|JWTs]], von Entra mit [[rs256|RS256]] signiert. Die [[api|API]] weist sich mit einer [[client-assertion|Client Assertion]] aus: einem JWT, signiert mit dem privaten Schlüssel ihres [[certificate|Zertifikats]] ([[rfc|RFC]] 7523).",
    },
    libraries: {
      en: "Microsoft.Identity.Web (.NET, EnableTokenAcquisitionToCallDownstreamApi), @azure/msal-node (acquireTokenOnBehalfOf), [[msal|MSAL4J]] and MSAL Python.",
      de: "Microsoft.Identity.Web (.NET, EnableTokenAcquisitionToCallDownstreamApi), @azure/msal-node (acquireTokenOnBehalfOf), [[msal|MSAL4J]] und MSAL Python.",
    },
  },

  setup: [
    [
      { en: "Expenses API: certificate", de: "Expenses API: Zertifikat" },
      { en: "A [[certificate]] (its public key) uploaded to the [[api|API]]'s [[app-registration|app registration]]. The private key stays with the API, ideally in a key vault. A client secret would also work, but it is a shared password.", de: "Ein [[certificate|Zertifikat]] (sein öffentlicher Schlüssel), in die [[app-registration|App-Registrierung]] der [[api|API]] hochgeladen. Der private Schlüssel bleibt bei der API, am besten in einem Key Vault. Ein Client Secret ginge auch, ist aber ein geteiltes Passwort." },
    ],
    [
      { en: "Expenses API: Graph permission", de: "Expenses API: Graph-Berechtigung" },
      { en: "[[delegated-permission|Delegated permission]] User.Read on Microsoft Graph, with admin [[consent]] granted for Example Corp.", de: "[[delegated-permission|Delegierte Berechtigung]] User.Read für Microsoft Graph, mit Admin-[[consent|Consent]] für Example Corp." },
    ],
    [
      { en: "From the first flow", de: "Aus dem ersten Flow" },
      { en: "Mia signed in to the [[spa|SPA]], which holds token A for the Expenses API.", de: "Mia hat sich in der [[spa|SPA]] angemeldet, die Token A für die Expenses API hält." },
    ],
  ],

  phases: [
    {
      id: "call",
      title: { en: "Receive Mia's token", de: "Mias Token erhalten" },
      checkpoint: {
        have: { en: "The Expenses API holds Mia's token A and has checked it.", de: "Die Expenses API hält Mias Token A und hat es geprüft." },
        secured: [{ en: "Token A is genuine and meant for the Expenses API, and for nobody else ([[audience|aud]]).", de: "Token A ist echt und für die Expenses API bestimmt, für niemanden sonst ([[audience|aud]])." }],
        missing: { en: "Token A is useless at Graph. The [[api|API]] needs a token addressed to Graph.", de: "Bei Graph nützt Token A nichts. Die [[api|API]] braucht ein Token, das an Graph adressiert ist." },
      },
    },
    {
      id: "exchange",
      title: { en: "Exchange the token", de: "Token tauschen" },
      checkpoint: {
        have: { en: "The [[api|API]] holds token B for Graph, still in Mia's name.", de: "Die [[api|API]] hält Token B für Graph, weiterhin in Mias Namen." },
        secured: [
          { en: "Only the real Expenses API could exchange the token: it had to prove its identity.", de: "Nur die echte Expenses API konnte das Token tauschen: Sie musste sich ausweisen." },
          { en: "Token B allows no more than Mia's sign-in and the admin's [[consent|consent]] both allow.", de: "Token B erlaubt nicht mehr, als Mias Anmeldung und der [[consent|Consent]] des Admins beide erlauben." },
        ],
        missing: { en: "Graph has not seen anything yet.", de: "Graph hat noch nichts gesehen." },
      },
    },
    {
      // Same title as "exchange", for runs where Entra refuses (options consent, ca).
      id: "refused",
      title: { en: "Exchange the token", de: "Token tauschen" },
      checkpoint: {
        have: { en: "No token for Graph exists. The [[spa|SPA]] has been told what is missing.", de: "Es gibt kein Token für Graph. Die [[spa|SPA]] weiss, was fehlt." },
        secured: [{ en: "A valid token A alone is not enough: without [[consent|consent]], or the extra proof a rule demands, Entra issues nothing for Graph.", de: "Ein gültiges Token A allein genügt nicht: Ohne [[consent|Consent]] oder den zusätzlichen Nachweis, den eine Regel verlangt, stellt Entra nichts für Graph aus." }],
        missing: "",
      },
    },
    {
      id: "graph",
      title: { en: "Call Graph", de: "Graph aufrufen" },
      checkpoint: {
        have: { en: "Graph has returned Mia's photo, and the [[spa|SPA]] shows it.", de: "Graph hat Mias Foto herausgegeben, und die [[spa|SPA]] zeigt es an." },
        secured: [{ en: "Graph knows that Mia is behind the request and which app asks in her name.", de: "Graph weiss, dass Mia hinter der Anfrage steht und welche App in ihrem Namen fragt." }],
        missing: "",
      },
    },
  ],

  checklist: [
    { id: "aud", label: { en: "Each API only gets tokens meant for it", de: "Jede API bekommt nur Tokens, die für sie bestimmt sind" } },
    { id: "client", label: { en: "The API proved its own identity to Entra", de: "Die API hat sich bei Entra selbst ausgewiesen" } },
    { id: "limit", label: { en: "The API can do no more than Mia and the admin allowed", de: "Die API kann nicht mehr, als Mia und der Admin erlaubt haben" } },
    { id: "both", label: { en: "Graph sees Mia and the app acting for her", de: "Graph sieht Mia und die App, die für sie handelt" } },
  ],

  summary: {
    achieved: {
      en: "The Expenses API called Graph as Mia without asking her again. Each [[api|API]] got a token addressed to itself; Graph knows that Mia is behind the request and that the Expenses API asks in her name.",
      de: "Die Expenses API hat Graph als Mia aufgerufen, ohne sie erneut zu fragen. Jede [[api|API]] hat ein Token erhalten, das an sie adressiert ist; Graph weiss, dass Mia hinter der Anfrage steht und dass die Expenses API in ihrem Namen fragt.",
    },
    protects: [
      { en: "Tokens used at the wrong [[api|API]] ([[audience|aud]]: token A only works at the Expenses API, token B only at Graph)", de: "Tokens bei der falschen [[api|API]] ([[audience|aud]]: Token A gilt nur bei der Expenses API, Token B nur bei Graph)" },
      { en: "Strangers exchanging a stolen token A (the exchange needs the [[api|API]]'s [[certificate]])", de: "Fremde, die ein gestohlenes Token A tauschen (der Tausch braucht das [[certificate|Zertifikat]] der [[api|API]])" },
      { en: "An [[api|API]] getting more than intended (token B holds only what Mia's sign-in and the admin's [[consent|consent]] both allow)", de: "Eine [[api|API]], die mehr bekommt als vorgesehen (Token B enthält nur, was Mias Anmeldung und der [[consent|Consent]] des Admins beide erlauben)" },
    ],
    doesNot: {
      en: "Within those permissions the [[api|API]] can ask Graph for Mia's data without her knowing, as long as it holds a valid token A. Give the API only the [[scope|scopes]] it really needs.",
      de: "Im Rahmen dieser Berechtigungen kann die [[api|API]] Graph ohne Mias Wissen nach ihren Daten fragen, solange sie ein gültiges Token A hat. Gib der API nur die [[scope|Scopes]], die sie wirklich braucht.",
    },
  },

  glossary: {
    "on-behalf-of": {
      term: "On-Behalf-Of (OBO)",
      text: {
        en: "\"In the name of\". An [[api|API]] that received a person's token trades it at Entra for a token for another API, for the same person. Like a power of attorney: the API acts for Mia, but only within what she and the admin allowed.",
        de: "\"Im Namen von\". Eine [[api|API]], die das Token einer Person erhalten hat, tauscht es bei Entra gegen ein Token für eine andere API, für dieselbe Person. Wie eine Vollmacht: Die API handelt für Mia, aber nur im Rahmen dessen, was sie und der Admin erlaubt haben.",
      },
      why: {
        en: "The person is not asked again, and each [[api|API]] still only sees tokens addressed to itself.",
        de: "Die Person wird nicht nochmals gefragt, und jede [[api|API]] sieht trotzdem nur Tokens, die an sie adressiert sind.",
      },
    },
    "client-assertion": {
      term: { en: "Client assertion", de: "Client Assertion" },
      text: {
        en: "A short [[jwt|JWT]] that an app signs with the private key of its certificate, instead of sending a client secret. Entra checks the signature against the certificate registered for the app.",
        de: "Ein kurzes [[jwt|JWT]], das eine App mit dem privaten Schlüssel ihres Zertifikats signiert, statt ein Client Secret zu schicken. Entra prüft die Signatur gegen das Zertifikat, das für die App hinterlegt ist.",
      },
      why: {
        en: "The private key never leaves the app, so there is no password that could leak on the way.",
        de: "Der private Schlüssel verlässt die App nie, es gibt also kein Passwort, das unterwegs abfliessen könnte.",
      },
    },
    certificate: {
      term: { en: "Certificate", de: "Zertifikat" },
      text: {
        en: "A public key with a name attached. The app keeps the matching private key; Entra stores only the certificate and can thus check the app's signatures.",
        de: "Ein öffentlicher Schlüssel mit einem Namen dazu. Die App behält den passenden privaten Schlüssel; Entra speichert nur das Zertifikat und kann damit die Signaturen der App prüfen.",
      },
    },
    "delegated-permission": {
      term: { en: "Delegated permission", de: "Delegierte Berechtigung" },
      text: {
        en: "A permission an app uses in a person's name, such as Graph User.Read (read the signed-in person's profile). The app can never do more than the person herself may do.",
        de: "Eine Berechtigung, die eine App im Namen einer Person nutzt, etwa Graph User.Read (das Profil der angemeldeten Person lesen). Die App kann nie mehr, als die Person selbst darf.",
      },
    },
    "token-version": {
      term: { en: "v1.0 and v2.0 tokens", de: "v1.0- und v2.0-Tokens" },
      text: {
        en: "Two formats of Entra access tokens, with different issuers and [[claim|claim]] names (appid instead of azp, upn). The [[api|API]] a token is for decides which format it gets; Graph uses v1.0.",
        de: "Zwei Formate von Entra-Access-Tokens, mit unterschiedlichen Ausstellern und [[claim|Claim]]-Namen (appid statt azp, upn). Die [[api|API]], für die ein Token bestimmt ist, entscheidet über das Format; Graph verwendet v1.0.",
      },
    },
    "claims-challenge": {
      term: { en: "Claims challenge", de: "Claims Challenge" },
      text: {
        en: "An answer that says which extra proof is missing, for example [[mfa|MFA]]. The app passes it to Entra at the next sign-in, and the person provides that proof.",
        de: "Eine Antwort, die sagt, welcher zusätzliche Nachweis fehlt, etwa [[mfa|MFA]]. Die App gibt sie bei der nächsten Anmeldung an Entra weiter, und die Person erbringt diesen Nachweis.",
      },
    },
  },

  async build(ctx, o) {
    const user = users.mia;
    const result = ERRORS[o.result] ? o.result : "ok";
    const err = ERRORS[result];
    const now = nowSeconds();
    const key = ctx.keys.entra;
    const certKey = await createSigningKey();
    const thumbprint = await thumbprintSha1(certKey);
    const a = await userAccessToken(key, { user, now: now - 300 });
    const b = await graphAccessToken(key, { user, now, lifetime: accessTokenLifetime() });
    const assertion = await clientAssertion(certKey, thumbprint, now);
    const name = user.name.split(" ")[0];
    const exchangePhase = err ? "refused" : "exchange";

    const tokenA = { label: "Token A", kind: "jwt", value: a.token, audience: { en: "for the Expenses API", de: "für die Expenses API" }, notes: TOKEN_A_NOTES };
    const tokenB = { label: "Token B", kind: "jwt", value: b.token, audience: { en: "for Microsoft Graph", de: "für Microsoft Graph" }, notes: TOKEN_B_NOTES, verifyNote: GRAPH_VERIFY_NOTE };
    const assertionToken = {
      label: { en: "Client assertion", de: "Client Assertion" },
      kind: "jwt",
      value: assertion,
      audience: { en: "for Entra's token endpoint", de: "für den Token-Endpunkt von Entra" },
      notes: ASSERTION_NOTES,
      key: certKey,
      issuer: { en: "the Expenses API", de: "der Expenses API" },
    };

    const steps = [];
    const add = (s) => steps.push(s);

    add({
      phase: "call",
      from: "spa",
      to: "api",
      kind: "request",
      channel: "back",
      label: { en: "GET /profile + token A", de: "GET /profile + Token A" },
      holds: { spa: ["Token A"], api: ["Token A"] },
      carries: "Token A",
      title: { en: "The [[spa|SPA]] asks the Expenses API for Mia's profile and sends Mia's access token along.", de: "Die [[spa|SPA]] fragt die Expenses API nach Mias Profil und schickt Mias Access Token mit." },
      detail: {
        en: "This is where the first flow ended: Mia is signed in, and the [[spa|SPA]] holds token A, an [[access-token|access token]] for the Expenses API. The profile page should show Mia's photo. That photo is not stored in the Expenses API but in [[microsoft-graph|Microsoft Graph]].",
        de: "Hier hat der erste Flow aufgehört: Mia ist angemeldet, und die [[spa|SPA]] hält Token A, ein [[access-token|Access Token]] für die Expenses API. Die Profilseite soll Mias Foto zeigen. Dieses Foto liegt nicht in der Expenses API, sondern in [[microsoft-graph|Microsoft Graph]].",
      },
      wire: request({ url: "/profile", host: "api.expenses.example.com", headers: { Authorization: `Bearer ${short(a.token, 40)}`, Origin: spa.origin } }),
      fields: [
        { name: "Authorization: Bearer …", text: { en: "Token A, sent as a [[bearer|bearer token]]: whoever holds it may use it.", de: "Token A, als [[bearer|Bearer Token]] geschickt: Wer es hat, darf es benutzen." } },
      ],
      achieved: { en: "The [[api|API]] has Mia's token.", de: "Die [[api|API]] hat Mias Token." },
      terms: ["microsoft-graph", "resource-server"],
      tokens: [tokenA],
    });
    add({
      phase: "call",
      from: "api",
      to: "api",
      kind: "internal",
      label: { en: "check A; needs Graph", de: "A prüfen; braucht Graph" },
      holds: { api: [{ en: `caller: ${name}`, de: `Aufrufer: ${name}` }] },
      title: { en: "The [[api|API]] checks token A and sees that it cannot simply pass it on to Graph.", de: "Die [[api|API]] prüft Token A und merkt, dass sie es nicht einfach an Graph weiterreichen kann." },
      detail: {
        en: "Token A is fine for the Expenses API: genuine, not expired, and its [[audience]] (aud) is the [[api|API]] itself. But that is exactly the problem: Graph checks that a token is addressed to Graph, and would reject this one with [[http-401-403|401]]. That is on purpose. If APIs accepted each other's tokens, any API Mia ever used could use her token anywhere. So the API asks Entra for an exchange: \"This is the token Mia gave me. Give me one for Graph, for the same Mia.\" That exchange is called [[on-behalf-of|On-Behalf-Of]].",
        de: "Für die Expenses API ist Token A in Ordnung: echt, nicht abgelaufen, und sein [[audience|Empfänger]] (aud) ist die [[api|API]] selbst. Genau das ist aber das Problem: Graph prüft, ob ein Token an Graph adressiert ist, und würde dieses mit [[http-401-403|401]] ablehnen. Das ist Absicht. Würden APIs die Tokens der anderen annehmen, könnte jede API, die Mia je benutzt hat, ihr Token überall einsetzen. Also bittet die API Entra um einen Tausch: \"Hier ist das Token, das Mia mir gegeben hat. Gib mir eines für Graph, für dieselbe Mia.\" Dieser Tausch heisst [[on-behalf-of|On-Behalf-Of]].",
      },
      tokens: [{ ...tokenA, highlight: ["aud", "scp"] }],
      achieved: { en: "The [[api|API]] knows the caller is Mia, and that it needs a token addressed to Graph.", de: "Die [[api|API]] weiss, dass Mia anfragt, und dass sie ein Token braucht, das an Graph adressiert ist." },
      terms: ["audience", "on-behalf-of"],
      secures: ["aud"],
    });
    add({
      phase: exchangePhase,
      from: "api",
      to: "entra",
      kind: "request",
      channel: "back",
      label: { en: "POST /token: exchange A", de: "POST /token: A tauschen" },
      holds: { entra: ["Token A"] },
      carries: { en: "token A + client assertion", de: "Token A + Client Assertion" },
      title: { en: "The [[api|API]] hands token A to Entra, proves who it is, and asks for a token for Graph.", de: "Die [[api|API]] gibt Token A an Entra, weist sich aus und verlangt ein Token für Graph." },
      detail: {
        en: "Three things travel together to Entra's [[token-endpoint|token endpoint]]: Mia's token A, what the [[api|API]] wants to do in Graph, and proof of the API's own identity. That proof is a [[client-assertion|client assertion]], signed with the API's [[certificate]]. So someone who merely stole token A cannot exchange it: they lack the API's private key.",
        de: "Drei Dinge reisen zusammen zum [[token-endpoint|Token-Endpunkt]] von Entra: Mias Token A, was die [[api|API]] in Graph tun will, und der Nachweis, wer die API selbst ist. Dieser Nachweis ist eine [[client-assertion|Client Assertion]], signiert mit dem [[certificate|Zertifikat]] der API. Wer nur Token A gestohlen hat, kann es also nicht tauschen: Ihm fehlt der private Schlüssel der API.",
      },
      wire: request({
        method: "POST",
        url: `/${WORLD.tenantId}/oauth2/v2.0/token`,
        host: "login.microsoftonline.com",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formBody({
          grant_type: enc(OBO_GRANT),
          client_id: api.clientId,
          client_assertion_type: enc(ASSERTION_TYPE),
          client_assertion: short(assertion, 40),
          assertion: short(a.token, 40),
          scope: enc(GRAPH_SCOPE),
          requested_token_use: "on_behalf_of",
        }),
      }),
      wireNote: { en: "Line breaks added for readability; tokens shortened, both are open below. %3A and %2F are [[url|URL]] encoding for : and /.", de: "Zeilenumbrüche zur Lesbarkeit eingefügt; Tokens gekürzt, beide sind unten offen. %3A und %2F sind die [[url|URL]]-Codierung für : und /." },
      fields: [
        { name: "grant_type", text: { en: "urn:…:jwt-bearer: \"I am handing in a [[jwt|JWT]] and want a token for it.\" The JWT here is token A.", de: "urn:…:jwt-bearer: \"Ich gebe ein [[jwt|JWT]] ab und will dafür ein Token.\" Das JWT ist hier Token A." } },
        { name: "client_id", text: { en: "Who is asking: the Expenses API's [[client-id|client ID]]. It must equal the aud of token A, so only the [[api|API]] the token was meant for can exchange it.", de: "Wer fragt: die [[client-id|Client-ID]] der Expenses API. Sie muss dem aud von Token A entsprechen, damit nur die [[api|API]] tauschen kann, für die das Token bestimmt war." } },
        { name: "client_assertion_type", text: { en: "Says that the [[api|API]] proves its identity with a signed [[jwt|JWT]] instead of a password.", de: "Sagt, dass sich die [[api|API]] mit einem signierten [[jwt|JWT]] ausweist statt mit einem Passwort." } },
        { name: "client_assertion", text: { en: "That signed [[jwt|JWT]]: the [[api|API]]'s [[client-assertion|client assertion]].", de: "Dieses signierte [[jwt|JWT]]: die [[client-assertion|Client Assertion]] der [[api|API]]." } },
        { name: "assertion", text: { en: "Token A itself: proof that Mia is signed in and called the [[api|API]].", de: "Token A selbst: der Nachweis, dass Mia angemeldet ist und die [[api|API]] aufgerufen hat." } },
        { name: "scope", text: { en: "What the [[api|API]] wants in Graph: User.Read, reading the signed-in person's profile. See [[scope]].", de: "Was die [[api|API]] in Graph will: User.Read, das Profil der angemeldeten Person lesen. Siehe [[scope|Scope]]." } },
        { name: "requested_token_use=on_behalf_of", text: { en: "The heart of it: \"I want a token for the person in token A, not one for myself.\"", de: "Der Kern: \"Ich will ein Token für die Person in Token A, nicht eines für mich selbst.\"" } },
      ],
      achieved: { en: "The [[api|API]] has asked Entra for the exchange and identified itself.", de: "Die [[api|API]] hat Entra um den Tausch gebeten und sich dabei ausgewiesen." },
      terms: ["client-assertion", "certificate", "delegated-permission", "confidential-client", "token-endpoint"],
      tokens: [tokenA, assertionToken],
    });
    add({
      phase: exchangePhase,
      from: "entra",
      to: "entra",
      kind: "internal",
      label: err ? err.label : { en: "check A, [[api|API]], [[consent|consent]]", de: "A, [[api|API]], [[consent|Consent]] prüfen" },
      title: err ? err.title : { en: "Entra checks token A, who the [[api|API]] is, and what the API may do in Graph.", de: "Entra prüft Token A, wer die [[api|API]] ist und was die API in Graph darf." },
      detail: {
        en: `Entra goes through a list. Is token A genuine, not expired, and addressed to the [[api|API]] that asks? Only then may this API exchange it. Is the client assertion signed with the certificate registered for the API? Does the API have the [[delegated-permission|delegated permission]] User.Read for Graph, and has someone given [[consent]] to it? Do the [[conditional-access|Conditional Access]] rules for Graph allow this sign-in? (On-Behalf-Of only works with a person's token, never with a token an app got for itself.) ${err ? err.detail.en : "Everything is in place."}`,
        de: `Entra geht eine Liste durch. Ist Token A echt, nicht abgelaufen und an die [[api|API]] adressiert, die fragt? Nur dann darf diese API es tauschen. Ist die Client Assertion mit dem Zertifikat signiert, das für die API hinterlegt ist? Hat die API die [[delegated-permission|delegierte Berechtigung]] User.Read für Graph, und hat jemand ihr [[consent|zugestimmt]]? Erlauben die [[conditional-access|Conditional-Access]]-Regeln für Graph diese Anmeldung? (On-Behalf-Of geht nur mit dem Token einer Person, nie mit einem Token, das eine App für sich selbst geholt hat.) ${err ? err.detail.de : "Alles ist in Ordnung."}`,
      },
      reaction: err
        ? { en: "Entra refuses the exchange.", de: "Entra lehnt den Tausch ab." }
        : { en: "Entra issues a new token for Graph, in Mia's name.", de: "Entra stellt ein neues Token für Graph aus, in Mias Namen." },
      achieved: err
        ? { en: "The exchange is refused before any token for Graph exists.", de: "Der Tausch ist abgelehnt, bevor ein Token für Graph existiert." }
        : { en: "Entra knows the request comes from the real Expenses API, for Mia, within what was allowed.", de: "Entra weiss, dass die Anfrage von der echten Expenses API kommt, für Mia, im erlaubten Rahmen." },
      terms: result === "ca" ? ["consent", "conditional-access", "mfa"] : ["consent"],
      // Entra checks the client assertion before consent and rules.
      secures: err ? ["client"] : ["client", "limit"],
      outcome: err ? "error" : undefined,
    });

    if (err) {
      const isCa = result === "ca";
      add({
        phase: "refused",
        from: "entra",
        to: "api",
        kind: "response",
        channel: "back",
        label: `400 ${err.reply.error}`,
        title: isCa
          ? { en: "Entra answers interaction_required (the person must act) and says what is missing.", de: "Entra antwortet interaction_required (die Person muss etwas tun) und sagt, was fehlt." }
          : { en: "Entra answers invalid_grant: [[consent|consent]] is missing.", de: "Entra antwortet invalid_grant: Der [[consent|Consent]] fehlt." },
        detail: isCa
          ? {
              en: "[[aadsts|AADSTS50076]] ([[mfa|MFA]] required) explains the reason. The claims value is a [[claims-challenge|claims challenge]]: it says what Mia's next sign-in must deliver. The [[api|API]] cannot deliver it, only Mia can, in her browser. So the API has to pass it on to the [[spa|SPA]].",
              de: "[[aadsts|AADSTS50076]] ([[mfa|MFA]] verlangt) nennt den Grund. Der Wert claims ist eine [[claims-challenge|Claims Challenge]]: Er sagt, was Mias nächste Anmeldung liefern muss. Die [[api|API]] kann das nicht liefern, nur Mia selbst, in ihrem Browser. Also muss die API es an die [[spa|SPA]] weitergeben.",
            }
          : {
              en: "[[aadsts|AADSTS65001]] ([[consent|consent]] missing) explains the reason. The [[api|API]] cannot show a consent page itself: it has no browser and nobody sitting in front of it.",
              de: "[[aadsts|AADSTS65001]] ([[consent|Consent]] fehlt) nennt den Grund. Die [[api|API]] kann selbst keine Zustimmungsseite zeigen: Sie hat keinen Browser, und niemand sitzt davor.",
            },
        wire: response({ status: "400 Bad Request", headers: { "Content-Type": "application/json" }, body: json(err.reply) }),
        fields: isCa
          ? [
              { name: "error=interaction_required", text: { en: "Only the person can fix this, by signing in again.", de: "Nur die Person kann das beheben, indem sie sich erneut anmeldet." } },
              { name: "claims", text: { en: "The [[claims-challenge|claims challenge]]: which rule wants more proof (polids = IDs of the policies that demand it).", de: "Die [[claims-challenge|Claims Challenge]]: welche Regel mehr Nachweis will (polids = IDs der Regeln, die ihn verlangen)." } },
            ]
          : [
              { name: "error=invalid_grant", text: { en: "The exchange is not allowed as asked.", de: "Der Tausch ist so nicht erlaubt." } },
              { name: "suberror=consent_required", text: { en: "Why: nobody has given [[consent|consent]] yet.", de: "Warum: Es hat noch niemand zugestimmt." } },
            ],
        achieved: { en: "The [[api|API]] knows why the exchange failed.", de: "Die [[api|API]] weiss, warum der Tausch gescheitert ist." },
        terms: isCa ? ["aadsts", "claims-challenge"] : ["aadsts"],
        outcome: "error",
      });
      const challenge = isCa ? btoa(err.reply.claims) : null;
      add({
        phase: "refused",
        from: "api",
        to: "spa",
        kind: "response",
        channel: "back",
        label: `${err.status.slice(0, 3)} + WWW-Authenticate`,
        title: isCa
          ? { en: "The [[api|API]] passes the challenge to the [[spa|SPA]], because only the SPA can bring Mia back to Entra.", de: "Die [[api|API]] gibt die Challenge an die [[spa|SPA]] weiter, weil nur die SPA Mia zurück zu Entra bringen kann." }
          : { en: "The [[api|API]] tells the [[spa|SPA]] that a permission is missing. Mia sees an error instead of her photo.", de: "Die [[api|API]] meldet der [[spa|SPA]], dass eine Berechtigung fehlt. Mia sieht eine Fehlermeldung statt ihres Fotos." },
        detail: isCa
          ? {
              en: `The [[api|API]] answers [[http-401-403|401]] with a WWW-Authenticate header that carries the challenge, as Microsoft's libraries expect it. ${err.fix.en}`,
              de: `Die [[api|API]] antwortet mit [[http-401-403|401]] und einem WWW-Authenticate-Header, der die Challenge trägt, so wie es die Bibliotheken von Microsoft erwarten. ${err.fix.de}`,
            }
          : {
              en: `The [[api|API]] answers [[http-401-403|403]]: Mia is known, but the API is not allowed to do this for her. ${err.fix.en}`,
              de: `Die [[api|API]] antwortet mit [[http-401-403|403]]: Mia ist bekannt, aber die API darf das nicht für sie tun. ${err.fix.de}`,
            },
        wire: response({
          status: err.status,
          headers: {
            "WWW-Authenticate": challenge
              ? `Bearer realm="", authorization_uri="${WORLD.authority}/oauth2/v2.0/authorize", error="insufficient_claims", claims="${challenge}"`
              : err.wwwAuth,
          },
        }),
        fields: isCa
          ? [
              { name: "error=insufficient_claims", text: { en: "\"Your token lacks something; sign in again with this challenge.\"", de: "\"Deinem Token fehlt etwas; melde dich mit dieser Challenge erneut an.\"" } },
              { name: "claims", text: { en: "Entra's [[claim|claims]] challenge, [[base64url|Base64]]-encoded. [[msal|MSAL]] hands it to Entra unchanged.", de: "Die [[claim|Claims]] Challenge von Entra, [[base64url|Base64]]-codiert. [[msal|MSAL]] gibt sie unverändert an Entra weiter." } },
            ]
          : [
              { name: "error=insufficient_scope", text: { en: "A permission is missing for this request. Here it is the [[api|API]]'s own permission for Graph, not one in token A.", de: "Für diese Anfrage fehlt eine Berechtigung. Hier ist es die eigene Graph-Berechtigung der [[api|API]], nicht eine in Token A." } },
            ],
        achieved: isCa
          ? { en: "The [[spa|SPA]] knows Mia must sign in again with [[mfa|MFA]] before the profile works.", de: "Die [[spa|SPA]] weiss, dass sich Mia erneut mit [[mfa|MFA]] anmelden muss, bevor das Profil funktioniert." }
          : { en: "The [[spa|SPA]] knows [[consent|consent]] is missing. Nothing reached Graph.", de: "Die [[spa|SPA]] weiss, dass der [[consent|Consent]] fehlt. Nichts hat Graph erreicht." },
        terms: ["http-401-403"],
        outcome: "error",
        end: true,
      });
      return steps;
    }

    add({
      phase: "exchange",
      from: "entra",
      to: "api",
      kind: "response",
      channel: "back",
      label: { en: "200: token B", de: "200: Token B" },
      holds: { api: [{ en: "Token B (for Graph)", de: "Token B (für Graph)" }] },
      carries: "Token B",
      title: { en: "Entra returns token B: addressed to Graph, still in Mia's name.", de: "Entra gibt Token B zurück: an Graph adressiert, weiterhin in Mias Namen." },
      detail: {
        en: "Nothing goes back to Mia or the [[spa|SPA]]. The [[api|API]] may keep token B until it expires, filed under Mia, so the next request needs no new exchange.",
        de: "Nichts geht an Mia oder die [[spa|SPA]] zurück. Die [[api|API]] darf Token B bis zum Ablauf aufbewahren, unter Mia abgelegt, damit die nächste Anfrage keinen neuen Tausch braucht.",
      },
      wire: response({
        status: "200 OK",
        headers: { "Content-Type": "application/json" },
        body: json({ token_type: "Bearer", scope: "User.Read", expires_in: b.expiresIn, ext_expires_in: b.expiresIn, access_token: short(b.token, 32) }),
      }),
      wireNote: { en: "Token shortened here; it is open below.", de: "Token hier gekürzt; unten ist es offen." },
      fields: [
        { name: "scope=User.Read", text: { en: "What token B allows in Graph.", de: "Was Token B in Graph erlaubt." } },
        { name: "expires_in", text: { en: "Seconds until token B expires.", de: "Sekunden, bis Token B abläuft." } },
      ],
      achieved: { en: "The [[api|API]] holds a token for Graph in Mia's name.", de: "Die [[api|API]] hält ein Token für Graph in Mias Namen." },
      tokens: [tokenB],
    });
    add({
      phase: "exchange",
      from: "api",
      to: "api",
      kind: "internal",
      label: { en: "compare A and B", de: "A und B vergleichen" },
      title: { en: "Token A and token B side by side: same person, different recipient, different app, fewer permissions.", de: "Token A und Token B nebeneinander: dieselbe Person, anderer Empfänger, andere App, weniger Rechte." },
      detail: {
        en: "The highlighted [[claim|claims]] differ. aud: each token only works at its own [[api|API]]. azp / appid: in A the [[spa|SPA]] asked, in B the Expenses API asks. scp: B carries only what was allowed for Graph. oid stays the same: it is still Mia. B even comes in another format (v1.0), because Graph decides the format of its tokens, not whoever asks for them.",
        de: "Die hervorgehobenen [[claim|Claims]] unterscheiden sich. aud: Jedes Token gilt nur bei seiner [[api|API]]. azp / appid: In A hat die [[spa|SPA]] gefragt, in B fragt die Expenses API. scp: B enthält nur, was für Graph erlaubt wurde. oid bleibt gleich: Es ist immer noch Mia. B kommt sogar in einem anderen Format (v1.0), weil Graph das Format seiner Tokens bestimmt, nicht wer danach fragt.",
      },
      wire: {
        en: [
          ["aud: who it is for", "Expenses API", "Microsoft Graph"],
          ["iss: who issued it", "…/v2.0", "https://sts.windows.net/…/"],
          ["the app that asks", "azp = SPA", "appid = Expenses API"],
          ["how the app proved itself", "azpacr 0 (not at all)", "appidacr 2 (certificate)"],
          ["scp: what it may do", api.scope, "User.Read"],
          ["oid: the person", `${short(user.oid, 8)} (Mia)`, `${short(user.oid, 8)} (Mia, unchanged)`],
          ["ver: format", "2.0", "1.0"],
        ]
          .map(([claim, inA, inB]) => `${claim}\n  A  ${inA}\n  B  ${inB}`)
          .join("\n\n"),
        de: [
          ["aud: für wen", "Expenses API", "Microsoft Graph"],
          ["iss: wer ausgestellt hat", "…/v2.0", "https://sts.windows.net/…/"],
          ["die fragende App", "azp = SPA", "appid = Expenses API"],
          ["wie sich die App auswies", "azpacr 0 (gar nicht)", "appidacr 2 (Zertifikat)"],
          ["scp: was sie darf", api.scope, "User.Read"],
          ["oid: die Person", `${short(user.oid, 8)} (Mia)`, `${short(user.oid, 8)} (Mia, unverändert)`],
          ["ver: Format", "2.0", "1.0"],
        ]
          .map(([claim, inA, inB]) => `${claim}\n  A  ${inA}\n  B  ${inB}`)
          .join("\n\n"),
      },
      wireNote: { en: "A = token A, B = token B. Both are open below; click any [[claim|claim]] to see what it means.", de: "A = Token A, B = Token B. Beide sind unten offen; ein Klick auf einen [[claim|Claim]] erklärt ihn." },
      compareTokens: true,
      tokens: [
        { ...tokenA, highlight: ["aud", "iss", "azp", "azpacr", "scp", "ver", "oid"] },
        { ...tokenB, highlight: ["aud", "iss", "appid", "appidacr", "scp", "ver", "oid"] },
      ],
      achieved: { en: "You can see what the exchange changed, and what it kept: Mia.", de: "Man sieht, was der Tausch verändert hat und was er behalten hat: Mia." },
      terms: ["token-version", "claim"],
    });
    add({
      phase: "graph",
      from: "api",
      to: "graph",
      kind: "request",
      channel: "back",
      label: "GET /v1.0/me/photo/$value",
      holds: { graph: ["Token B"] },
      carries: "Token B",
      title: { en: "The [[api|API]] calls Microsoft Graph with token B and asks for Mia's photo.", de: "Die [[api|API]] ruft Microsoft Graph mit Token B auf und verlangt Mias Foto." },
      detail: {
        en: "/me means \"the person in the token\", so the [[api|API]] cannot ask for anybody else's photo here. The API does not check token B itself: it is meant for Graph, not for the API.",
        de: "/me heisst \"die Person im Token\", die [[api|API]] kann hier also nicht nach dem Foto von jemand anderem fragen. Token B prüft die API nicht selbst: Es ist für Graph bestimmt, nicht für die API.",
      },
      wire: request({ url: "/v1.0/me/photo/$value", host: "graph.microsoft.com", headers: { Authorization: `Bearer ${short(b.token, 40)}` } }),
      fields: [
        { name: "/v1.0/me/photo/$value", text: { en: "The photo of the signed-in person (me), as image data ($value).", de: "Das Foto der angemeldeten Person (me), als Bilddaten ($value)." } },
        { name: "Authorization: Bearer …", text: { en: "Token B. Token A would be refused here.", de: "Token B. Token A würde hier abgelehnt." } },
      ],
      reaction: {
        en: "Graph checks the signature, the issuer, that aud is Graph, the expiry, and that scp contains User.Read. It finds the person by oid and sees from appid which app asks in her name.",
        de: "Graph prüft die Signatur, den Aussteller, ob aud Graph ist, den Ablauf und ob scp User.Read enthält. Die Person findet Graph über oid, und an appid sieht es, welche App in ihrem Namen fragt.",
      },
      achieved: { en: "Graph has a request from the Expenses API on behalf of Mia.", de: "Graph hat eine Anfrage der Expenses API im Namen von Mia." },
      tokens: [{ ...tokenB, highlight: ["aud", "scp", "oid", "appid"] }],
      secures: ["both"],
    });
    add({
      phase: "graph",
      from: "graph",
      to: "api",
      kind: "response",
      channel: "back",
      label: { en: "200: photo", de: "200: Foto" },
      holds: { api: [{ en: `${name}'s photo`, de: `Foto von ${name}` }] },
      carries: "image/jpeg",
      title: { en: "Graph returns Mia's photo.", de: "Graph gibt Mias Foto heraus." },
      detail: {
        en: "Graph only went by what token B says: who the person is, which app asks, and that User.Read was allowed.",
        de: "Graph hat sich nur an das gehalten, was in Token B steht: wer die Person ist, welche App fragt und dass User.Read erlaubt wurde.",
      },
      wire: response({ status: "200 OK", headers: { "Content-Type": "image/jpeg", "Content-Length": "18734" }, body: "<binary JPEG data>" }),
      achieved: { en: "Graph has handed Mia's photo to the Expenses API.", de: "Graph hat Mias Foto an die Expenses API herausgegeben." },
      outcome: "success",
    });
    add({
      phase: "graph",
      from: "api",
      to: "spa",
      kind: "response",
      channel: "back",
      label: { en: "200: profile", de: "200: Profil" },
      holds: { spa: [{ en: `${name}'s profile`, de: `Profil von ${name}` }] },
      carries: { en: "name + photo", de: "Name + Foto" },
      title: { en: "The Expenses API answers the [[spa|SPA]], which shows Mia's profile with her photo.", de: "Die Expenses API antwortet der [[spa|SPA]], die Mias Profil mit Foto anzeigt." },
      detail: {
        en: "The [[spa|SPA]] never saw token B and never talked to Graph. From its point of view, it asked one [[api|API]] and got one answer.",
        de: "Die [[spa|SPA]] hat Token B nie gesehen und nie mit Graph gesprochen. Aus ihrer Sicht hat sie eine [[api|API]] gefragt und eine Antwort erhalten.",
      },
      wire: response({
        status: "200 OK",
        headers: { "Content-Type": "application/json" },
        body: json({ name: user.name, email: user.upn, photo: "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ…" }),
      }),
      achieved: { en: "The [[spa|SPA]] shows Mia's photo.", de: "Die [[spa|SPA]] zeigt Mias Foto an." },
      outcome: "success",
      end: true,
    });
    return steps;
  },
};

export default flow;
