// Backend for Frontend. Texts are { en, de }; [[id]] or [[id|shown]] marks a glossary term
// (engine/glossary.js or GLOSSARY below). Same sign-in as flow 1, but a server-side BFF
// holds the tokens and the browser only gets a session cookie.

import { createPkce, createSigningKey, randomString, signJwt, thumbprintSha256 } from "../engine/crypto";
import { WORLD, nowSeconds } from "../engine/world";
import { idToken, userAccessToken, opaqueRefreshToken, authorizationCode } from "../engine/tokens";
import { urlWithParams, formBody, request, response, json, short, enc } from "../engine/http";

const { api, users } = WORLD;

// The web backend of Example Expenses. It has its own app registration (platform "Web"),
// so its client ID, and the pairwise sub it sees, differ from the SPA's in flow 1.
const BFF = {
  name: "Example Expenses (BFF)",
  clientId: "b7d2f4a8-6c1e-4f3b-9a5d-2e8c0f6b1d47",
  origin: "https://expenses.example.com",
  redirectUri: "https://expenses.example.com/auth/callback",
  sub: {
    mia: "pX4mT9vK2cQ7wL0zR5bN8yH3dJ6sF1gA-eUoMiYtVq_",
    leo: "Hy6qW1nC8vZ3kR7mT0xL5bD2pJ9sF4gA-eUoNiQtBv_",
  },
};
const SCOPES = `${api.appIdUri}/${api.scope} openid profile offline_access`;
const TOKEN_ENDPOINT = `${WORLD.authority}/oauth2/v2.0/token`;

const ID_TOKEN_NOTES = {
  aud: { en: "The [[bff|BFF]]'s client ID. The ID token is for the [[backend|backend]] that signed Mia in; the browser never sees it.", de: "Die Client-ID des [[bff|BFF]]. Das ID-Token ist für das [[backend|Backend]] bestimmt, bei dem sich Mia angemeldet hat; der Browser sieht es nie." },
  sub: { en: "Mia's ID as seen by the [[bff|BFF]] only (pairwise). It differs from the sub the [[spa|SPA]] got in flow 1, because the BFF is a different app registration.", de: "Mias ID, wie nur das [[bff|BFF]] sie sieht (paarweise). Sie unterscheidet sich vom sub, den die [[spa|SPA]] in Ablauf 1 bekam, weil das BFF eine eigene App-Registrierung ist." },
};
const ACCESS_TOKEN_NOTES = {
  aud: { en: "The Expenses API's client ID, as in flow 1.", de: "Die Client-ID der Expenses API, wie in Ablauf 1." },
  azp: { en: "The [[bff|BFF]]'s client ID: the app that asked for the token on Mia's behalf.", de: "Die Client-ID des [[bff|BFF]]: die App, die das Token in Mias Namen angefordert hat." },
  azpacr: { en: "2: the [[bff|BFF]] proved who it is with a certificate. In flow 1 this was 0, because the [[spa|SPA]] could not prove anything. An [[api|API]] can demand 1 or 2 if it only wants callers that prove who they are.", de: "2: Das [[bff|BFF]] hat sich mit einem Zertifikat ausgewiesen. In Ablauf 1 stand hier 0, weil die [[spa|SPA]] nichts beweisen konnte. Eine [[api|API]] kann 1 oder 2 verlangen, wenn sie nur Aufrufer will, die sich ausweisen." },
  roles: { en: "Present because Mia is in the group sg-expenses-approvers, assigned to the app role Expenses.Approver.", de: "Vorhanden, weil Mia in der Gruppe sg-expenses-approvers ist, die der App-Rolle Expenses.Approver zugewiesen ist." },
  scp: { en: "The delegated permission: the [[bff|BFF]] may call the [[api|API]] as Mia.", de: "Die delegierte Berechtigung: Das [[bff|BFF]] darf die [[api|API]] als Mia aufrufen." },
};
const ASSERTION_NOTES = {
  iss: { en: "The [[bff|BFF]]'s client ID: the BFF issued this assertion itself.", de: "Die Client-ID des [[bff|BFF]]: Das BFF hat diese Assertion selbst ausgestellt." },
  sub: { en: "Again the [[bff|BFF]]'s client ID: the assertion is about the BFF, not about a person.", de: "Wieder die Client-ID des [[bff|BFF]]: Die Assertion handelt vom BFF, nicht von einer Person." },
  aud: { en: "Entra's [[token-endpoint|token endpoint]]. The assertion is only valid there and cannot be used anywhere else.", de: "Der Token-Endpunkt von Entra. Die Assertion gilt nur dort und lässt sich nirgends sonst verwenden." },
  exp: { en: "Expires after ten minutes. Kept short by convention (Microsoft recommends 5 to 10 minutes); Entra does not enforce a maximum.", de: "Läuft nach zehn Minuten ab. Kurz gehalten nach Konvention (Microsoft empfiehlt 5 bis 10 Minuten); Entra erzwingt kein Maximum." },
  jti: { en: "A fresh random ID for every assertion. It must be unique; a server may remember it to notice an assertion sent twice.", de: "Eine neue Zufalls-ID für jede Assertion. Sie muss eindeutig sein; ein Server darf sie sich merken, um eine doppelt geschickte Assertion zu erkennen." },
};

// Terms only this flow needs (shared terms such as cookie live in engine/glossary.js). Shared terms (bff, xss, csrf, cors, …) live in engine/glossary.js.
const GLOSSARY = {
  session: {
    term: "Session",
    text: { en: "The [[bff|BFF]]'s memory of a signed-in browser: a random ID in the [[cookie|cookie]] points to an entry on the server, and that entry holds Mia's tokens.", de: "Das Gedächtnis des [[bff|BFF]] für einen angemeldeten Browser: Eine zufällige ID im [[cookie|Cookie]] zeigt auf einen Eintrag auf dem Server, und dieser Eintrag hält Mias Tokens." },
  },
  httponly: {
    term: "HttpOnly",
    text: { en: "A [[cookie|cookie]] setting: the browser sends the cookie with requests, but JavaScript on the page cannot read it.", de: "Eine [[cookie|Cookie]]-Einstellung: Der Browser schickt das Cookie bei Anfragen mit, aber JavaScript auf der Seite kann es nicht lesen." },
    why: { en: "Malicious script ([[xss|XSS]]) cannot copy the [[cookie|cookie]] and take it elsewhere.", de: "Bösartiges Script ([[xss|XSS]]) kann das [[cookie|Cookie]] nicht kopieren und mitnehmen." },
  },
  samesite: {
    term: "SameSite",
    text: { en: "A [[cookie|cookie]] setting: the browser leaves the cookie off requests that another website starts. Strict: never from another website. Lax: only when the user follows a normal link.", de: "Eine [[cookie|Cookie]]-Einstellung: Der Browser lässt das Cookie bei Anfragen weg, die eine andere Website auslöst. Strict: nie von einer anderen Website. Lax: nur, wenn man einem normalen Link folgt." },
    why: { en: "Protects against [[csrf|CSRF]]: another site cannot act with Mia's session.", de: "Schützt vor [[csrf|CSRF]]: Eine fremde Website kann nicht mit Mias Session handeln." },
  },
  "host-prefix": {
    term: "__Host-",
    text: { en: "A name prefix for [[cookie|cookies]]. The browser accepts such a cookie only if it is Secure, has Path=/ and no Domain, so it belongs to exactly this one host and no subdomain can overwrite it.", de: "Ein Namenspräfix für [[cookie|Cookies]]. Der Browser nimmt ein solches Cookie nur an, wenn es Secure ist, Path=/ hat und keine Domain, so gehört es genau diesem einen Host, und keine Subdomain kann es überschreiben." },
  },
  certificate: {
    term: { en: "Certificate", de: "Zertifikat" },
    text: { en: "A public key with a name attached. The [[bff|BFF]] keeps the matching private key; Entra knows only the certificate, so it can check signatures but never create them.", de: "Ein öffentlicher Schlüssel mit angehängtem Namen. Das [[bff|BFF]] behält den passenden privaten Schlüssel; Entra kennt nur das Zertifikat, kann also Signaturen prüfen, aber nie erzeugen." },
  },
  "client-secret": {
    term: { en: "Client secret", de: "Client Secret" },
    text: { en: "A password for an app. It is sent with every token request and can be copied from wherever it is stored.", de: "Ein Passwort für eine App. Es reist bei jeder Token-Anfrage mit und kann kopiert werden, wo immer es gespeichert ist." },
  },
  "client-assertion": {
    term: { en: "Client assertion", de: "Client Assertion" },
    text: { en: "A short-lived [[jwt|JWT]] an app signs with the private key of its certificate, to prove at the [[token-endpoint|token endpoint]] who it is. The key itself is never sent.", de: "Ein kurzlebiges [[jwt|JWT]], das eine App mit dem privaten Schlüssel ihres Zertifikats signiert, um sich am Token-Endpunkt auszuweisen. Der Schlüssel selbst reist nie mit." },
    why: { en: "Safer than a client secret: there is no password on the wire that could be copied.", de: "Sicherer als ein Client Secret: Auf der Leitung ist kein Passwort, das man kopieren könnte." },
  },
  csp: {
    term: "CSP",
    full: "Content Security Policy",
    text: { en: "A rule set a website sends to the browser: which sources scripts may come from. It makes injected script much harder to run.", de: "Ein Regelwerk, das eine Website dem Browser mitgibt: aus welchen Quellen Scripts kommen dürfen. Es macht eingeschleustes Script viel schwerer ausführbar." },
  },
};

const REPORTS = json([{ id: 4711, title: "Conference travel", amount: 1280, status: "pending" }]);

const flow = {
  id: "bff",
  title: "Backend for Frontend (BFF)",
  subtitle: { en: "Tokens stay on the server", de: "Tokens bleiben auf dem Server" },
  tagline: { en: "The same sign-in as flow 1, but the tokens never reach the browser: it only gets a session [[cookie|cookie]].", de: "Dieselbe Anmeldung wie in Ablauf 1, aber die Tokens erreichen den Browser nie: Er bekommt nur ein Session-Cookie." },
  status: { en: "Recommended", de: "Empfohlen" },

  parties: () => ["user", "browser", "bff", "entra", "api"],

  // The BFF runs on a server, so it sits outside the browser frame.
  layout: {
    user: { x: 100, y: 310 },
    browser: { frame: { x: 215, y: 130, w: 215, h: 380 } },
    bff: { x: 650, y: 350 },
    entra: { x: 860, y: 115 },
    api: { x: 860, y: 445 },
  },

  intro: {
    names: {
      en: "An architecture pattern, not a grant: [[rfc|RFC]] 10017 (OAuth 2.0 for Browser-Based Applications). Underneath it is the Authorization Code Flow with [[pkce|PKCE]], run by a [[confidential-client|confidential client]]. Microsoft: \"web app that signs in users\".",
      de: "Ein Architekturmuster, kein Grant: [[rfc|RFC]] 10017 (OAuth 2.0 for Browser-Based Applications). Darunter läuft der Authorization Code Flow mit [[pkce|PKCE]], ausgeführt von einem [[confidential-client|Confidential Client]]. Microsoft: \"web app that signs in users\".",
    },
    what: {
      en: "A small server that belongs to the expenses app, the [[bff|Backend for Frontend]], runs the sign-in, keeps the tokens and calls the [[api|API]]. The browser only gets a [[cookie]] that JavaScript cannot read, so a malicious script in the page ([[xss|XSS]]) finds no token to steal.",
      de: "Ein kleiner Server, der zur Spesen-App gehört, das [[bff|Backend for Frontend]], führt die Anmeldung durch, behält die Tokens und ruft die [[api|API]] auf. Der Browser bekommt nur ein [[cookie|Cookie]], das JavaScript nicht lesen kann. Ein bösartiges Script in der Seite ([[xss|XSS]]) findet so kein Token zum Stehlen.",
    },
    when: {
      en: "Browser apps that handle sensitive data. [[rfc|RFC]] 10017 (OAuth 2.0 for Browser-Based Applications, August 2026) recommends it first, ahead of a [[backend|backend]] that only fetches tokens for the browser and ahead of a pure browser app as in flow 1.",
      de: "Browser-Apps mit sensiblen Daten. [[rfc|RFC]] 10017 (OAuth 2.0 for Browser-Based Applications, August 2026) empfiehlt es an erster Stelle, vor einem [[backend|Backend]], das nur Tokens für den Browser holt, und vor einer reinen Browser-App wie in Ablauf 1.",
    },
    today: {
      en: "Web apps with their own server (ASP.NET Core, Spring Boot, Node.js) that sign users in with a [[cookie|cookie]] session, and dedicated [[bff|BFF]] components in front of single-page apps.",
      de: "Web-Apps mit eigenem Server (ASP.NET Core, Spring Boot, Node.js), die Benutzer mit einer [[cookie|Cookie]]-Session anmelden, und eigene [[bff|BFF]]-Komponenten vor Single-Page-Apps.",
    },
    crypto: {
      en: "As in flow 1: [[pkce|PKCE]] with [[sha256|SHA-256]], tokens signed with [[rs256|RS256]]. New: the [[bff|BFF]] proves who it is with a [[client-assertion|client assertion]], a [[jwt|JWT]] signed with [[ps256|PS256]] and the private key of its [[certificate]]. The [[cookie|cookie]] holds only a random session ID.",
      de: "Wie in Ablauf 1: [[pkce|PKCE]] mit [[sha256|SHA-256]], Tokens mit [[rs256|RS256]] signiert. Neu: Das [[bff|BFF]] weist sich mit einer [[client-assertion|Client Assertion]] aus, einem [[jwt|JWT]], signiert mit [[ps256|PS256]] und dem privaten Schlüssel seines [[certificate|Zertifikats]]. Das [[cookie|Cookie]] enthält nur eine zufällige Session-ID.",
    },
    libraries: {
      en: "@azure/msal-node (Node.js), Microsoft.Identity.Web (.NET), Spring Security OAuth2 Client (Java), Duende [[bff|BFF]] (.NET), openid-client (Node.js).",
      de: "@azure/msal-node (Node.js), Microsoft.Identity.Web (.NET), Spring Security OAuth2 Client (Java), Duende [[bff|BFF]] (.NET), openid-client (Node.js).",
    },
  },

  compare: {
    title: { en: "What changes compared with flow 1", de: "Was sich gegenüber Ablauf 1 ändert" },
    items: [
      { en: "A new party: the [[bff|BFF]], a server that belongs to the expenses app. In Entra it is registered with the platform \"Web\" instead of \"Single-page application\", as a [[confidential-client|confidential client]].", de: "Eine neue Partei: das [[bff|BFF]], ein Server, der zur Spesen-App gehört. In Entra ist es mit der Plattform \"Web\" statt \"Single-page application\" registriert, als [[confidential-client|Confidential Client]]." },
      { en: "The [[bff|BFF]] creates [[pkce|PKCE]], [[state]] and [[nonce]]. The browser only follows [[redirect|redirects]].", de: "Das [[bff|BFF]] erzeugt [[pkce|PKCE]], [[state]] und [[nonce]]. Der Browser folgt nur noch [[redirect|Redirects]]." },
      { en: "The [[bff|BFF]] redeems the code server to server, with [[pkce|PKCE]] and with proof of its own identity (a [[certificate]]).", de: "Das [[bff|BFF]] löst den Code von Server zu Server ein, mit [[pkce|PKCE]] und mit einem Nachweis seiner eigenen Identität (einem [[certificate|Zertifikat]])." },
      { en: "New step: the [[bff|BFF]] sets an [[httponly|HttpOnly]] [[session]] [[cookie|cookie]]. The tokens stay in the BFF's memory on the server.", de: "Neuer Schritt: Das [[bff|BFF]] setzt ein [[httponly|HttpOnly]]-[[session|Session]]-Cookie. Die Tokens bleiben im Speicher des BFF auf dem Server." },
      { en: "The browser calls the [[bff|BFF]] with the [[cookie|cookie]]; the BFF calls the [[api|API]] with the [[bearer|bearer token]].", de: "Der Browser ruft das [[bff|BFF]] mit dem [[cookie|Cookie]] auf; das BFF ruft die [[api|API]] mit dem [[bearer|Bearer Token]] auf." },
      { en: "The [[bff|BFF]] renews tokens itself. As a confidential client it gets [[refresh-token|refresh tokens]] without the fixed 24-hour end of a [[spa|SPA]]; they expire only after 90 days without use.", de: "Das [[bff|BFF]] erneuert Tokens selbst. Als Confidential Client bekommt es [[refresh-token|Refresh Tokens]] ohne das feste 24-Stunden-Ende einer [[spa|SPA]]; sie verfallen erst nach 90 Tagen ohne Nutzung." },
    ],
  },

  setup: [
    ["Expenses API", { en: "As in flow 1: [[scope]] Expenses.ReadWrite, [[app-role|app role]] Expenses.Approver, v2.0 tokens.", de: "Wie in Ablauf 1: [[scope|Scope]] Expenses.ReadWrite, [[app-role|App-Rolle]] Expenses.Approver, v2.0-Tokens." }],
    [BFF.name, {
      en: `[[app-registration|App registration]], platform "Web", [[redirect-uri|redirect URI]] ${BFF.redirectUri}, permission Expenses.ReadWrite with admin [[consent]]. A [[certificate]] is uploaded: Entra stores only its public key. The private key stays on the server, ideally in a key vault (a protected store for keys).`,
      de: `[[app-registration|App-Registrierung]], Plattform "Web", [[redirect-uri|Redirect-URI]] ${BFF.redirectUri}, Berechtigung Expenses.ReadWrite mit Admin-[[consent|Consent]]. Ein [[certificate|Zertifikat]] ist hochgeladen: Entra speichert nur dessen öffentlichen Schlüssel. Der private Schlüssel bleibt auf dem Server, am besten in einem Key Vault (einem geschützten Speicher für Schlüssel).`,
    }],
    ["sg-expenses-approvers", { en: "As in flow 1: [[group|security group]] assigned to the app role Expenses.Approver. Mia is a member.", de: "Wie in Ablauf 1: [[group|Sicherheitsgruppe]], der App-Rolle Expenses.Approver zugewiesen. Mia ist Mitglied." }],
  ],

  phases: [
    {
      id: "signin",
      title: { en: "Sign in", de: "Anmelden" },
      checkpoint: {
        have: { en: "Entra knows who is at the keyboard. The [[bff|BFF]] holds the [[pkce|PKCE]] secret; the browser holds nothing of value.", de: "Entra weiss, wer an der Tastatur sitzt. Das [[bff|BFF]] hält das [[pkce|PKCE]]-Geheimnis; der Browser hält nichts von Wert." },
        secured: [{ en: "The expenses app never saw the password: Mia typed it at Entra.", de: "Die Spesen-App hat das Passwort nie gesehen: Mia hat es bei Entra eingegeben." }],
        missing: { en: "The [[bff|BFF]] needs proof of the sign-in and a token for the [[api|API]].", de: "Das [[bff|BFF]] braucht einen Nachweis der Anmeldung und ein Token für die [[api|API]]." },
      },
    },
    {
      id: "tokens",
      title: { en: "Get tokens", de: "Tokens holen" },
      checkpoint: {
        have: { en: "The [[bff|BFF]] holds the ID, access and refresh token. The browser has only seen the one-time code.", de: "Das [[bff|BFF]] hält ID-, Access- und Refresh Token. Der Browser hat nur den Einmal-Code gesehen." },
        secured: [
          { en: "An intercepted code is useless: redeeming it needs the [[pkce|PKCE]] secret and the [[bff|BFF]]'s private key.", de: "Ein abgefangener Code ist wertlos: Zum Einlösen braucht es das [[pkce|PKCE]]-Geheimnis und den privaten Schlüssel des [[bff|BFF]]." },
          { en: "Entra knows the tokens went to the real [[bff|BFF]] ([[client-assertion|client assertion]]).", de: "Entra weiss, dass die Tokens an das echte [[bff|BFF]] gingen ([[client-assertion|Client Assertion]])." },
          { en: "The ID token comes from this sign-in ([[nonce]]) and is signed by Entra.", de: "Das ID-Token stammt aus dieser Anmeldung ([[nonce]]) und ist von Entra signiert." },
        ],
        missing: { en: "The browser has no way yet to show that it belongs to Mia's sign-in.", de: "Der Browser kann noch nicht zeigen, dass er zu Mias Anmeldung gehört." },
      },
    },
    {
      id: "session",
      title: { en: "Start the session", de: "Session starten" },
      checkpoint: {
        have: { en: "The browser holds a session [[cookie|cookie]]; the [[bff|BFF]] holds the tokens, filed under that session.", de: "Der Browser hält ein Session-Cookie; das [[bff|BFF]] hält die Tokens, abgelegt unter dieser Session." },
        secured: [
          { en: "No token reached the browser, so a script in the page has none to steal.", de: "Kein Token hat den Browser erreicht, ein Script in der Seite kann also keines stehlen." },
          { en: "JavaScript cannot read the [[cookie|cookie]] ([[httponly|HttpOnly]]), it travels only over [[http|HTTPS]] (Secure), and other websites cannot use it for requests in the background or for forms ([[samesite|SameSite]]).", de: "JavaScript kann das [[cookie|Cookie]] nicht lesen ([[httponly|HttpOnly]]), es reist nur über [[http|HTTPS]] (Secure), und fremde Websites können es nicht für Anfragen im Hintergrund oder Formulare nutzen ([[samesite|SameSite]])." },
        ],
        missing: { en: "The [[api|API]] has not been called yet.", de: "Die [[api|API]] wurde noch nicht aufgerufen." },
      },
    },
    {
      id: "call",
      title: { en: "Call the [[api|API]]", de: "[[api|API]] aufrufen" },
      checkpoint: {
        have: { en: "Mia sees her reports. The [[api|API]] checked a token; the browser only showed a [[cookie|cookie]].", de: "Mia sieht ihre Spesen. Die [[api|API]] hat ein Token geprüft; der Browser hat nur ein [[cookie|Cookie]] vorgezeigt." },
        secured: [{ en: "The [[api|API]] accepts only genuine tokens meant for it, and only approvers get in.", de: "Die [[api|API]] akzeptiert nur echte Tokens, die für sie bestimmt sind, und nur Approver kommen hinein." }],
        missing: "",
      },
    },
  ],

  checklist: [
    { id: "pw", label: { en: "The expenses app never sees the password", de: "Die Spesen-App sieht das Passwort nie" } },
    { id: "authn", label: { en: "Entra has verified who the user is", de: "Entra hat geprüft, wer die Person ist" } },
    { id: "state", label: { en: "The response belongs to the BFF's own request", de: "Die Antwort gehört zur eigenen Anfrage des BFF" } },
    { id: "pkce", label: { en: "A stolen code is useless", de: "Ein gestohlener Code ist wertlos" } },
    { id: "client", label: { en: "Entra knows the tokens go to the real BFF", de: "Entra weiss, dass die Tokens an das echte BFF gehen" } },
    { id: "idtoken", label: { en: "The BFF knows who signed in", de: "Das BFF weiss, wer sich angemeldet hat" } },
    { id: "notoken", label: { en: "No token ever reaches the browser", de: "Kein Token erreicht je den Browser" } },
    { id: "cookie", label: { en: "Scripts cannot read the cookie, other websites cannot use it", de: "Scripts können das Cookie nicht lesen, fremde Websites es nicht nutzen" } },
    { id: "valid", label: { en: "The API only accepts genuine tokens meant for it", de: "Die API akzeptiert nur echte Tokens, die für sie bestimmt sind" } },
    { id: "role", label: { en: "Only approvers get access", de: "Nur Approver erhalten Zugriff" } },
  ],

  summary: {
    achieved: { en: "The same sign-in and identity as in flow 1, but no token in the browser. The [[bff|BFF]] holds the tokens; the browser holds a [[cookie|cookie]] it cannot even read.", de: "Dieselbe Anmeldung und Identität wie in Ablauf 1, aber kein Token im Browser. Das [[bff|BFF]] hält die Tokens; der Browser hält ein [[cookie|Cookie]], das er nicht einmal lesen kann." },
    protects: [
      { en: "Token theft through [[xss|XSS]]: there is no token in the browser to steal", de: "Token-Diebstahl über [[xss|XSS]]: Im Browser gibt es kein Token zu stehlen" },
      { en: "Scripts reading the [[cookie|cookie]], other websites making requests with it ([[httponly|HttpOnly]], Secure, [[samesite|SameSite]] and the X-CSRF header)", de: "Scripts, die das [[cookie|Cookie]] lesen, fremde Websites, die damit Anfragen stellen ([[httponly|HttpOnly]], Secure, [[samesite|SameSite]] und der Header X-CSRF)" },
      { en: "Stolen authorization codes ([[pkce|PKCE]] and the [[bff|BFF]]'s own proof of identity)", de: "Gestohlene Authorization Codes ([[pkce|PKCE]] und der eigene Identitätsnachweis des [[bff|BFF]])" },
      { en: "Tokens issued to an impostor app ([[client-assertion|client assertion]] with a [[certificate]])", de: "Tokens für eine falsche App ([[client-assertion|Client Assertion]] mit einem [[certificate|Zertifikat]])" },
      { en: "Forged sign-in responses, [[csrf|CSRF]] ([[state]]); replayed ID tokens ([[nonce]])", de: "Gefälschte Anmeldeantworten, [[csrf|CSRF]] ([[state]]); wiederverwendete ID-Tokens ([[nonce]])" },
      { en: "Forged, altered or misdirected tokens ([[signature]], [[audience|aud]])", de: "Gefälschte, veränderte oder fehlgeleitete Tokens ([[signature|Signatur]], [[audience|aud]])" },
    ],
    doesNot: {
      en: "Script injected into the open tab ([[xss|XSS]]) can still send requests through the [[bff|BFF]] while the session lasts, because the browser adds the [[cookie|cookie]]. It cannot take a token away, but it can act as Mia while she has the page open. Preventing XSS (for example with a [[csp|CSP]] and careful escaping) stays necessary.",
      de: "Script, das in den offenen Tab eingeschleust wird ([[xss|XSS]]), kann weiterhin Anfragen über das [[bff|BFF]] schicken, solange die Session läuft, weil der Browser das [[cookie|Cookie]] mitschickt. Es kann kein Token mitnehmen, aber als Mia handeln, solange sie die Seite offen hat. XSS zu verhindern (etwa mit einer [[csp|CSP]] und sauberem Escaping) bleibt nötig.",
    },
  },

  glossary: GLOSSARY,

  async build(ctx) {
    const user = users.mia;
    const name = user.name.split(" ")[0];
    const now = nowSeconds();
    const pkce = await createPkce();
    const state = randomString(16);
    const nonce = randomString(16);
    const code = authorizationCode();
    const sessionId = randomString(32);
    const key = ctx.keys.entra;

    // The BFF's certificate. Only the key pair is real; the thumbprint stands in for the
    // SHA-256 hash of the certificate, which Entra knows from the upload.
    const certKey = await createSigningKey("PS256");
    // PS256 with the SHA-256 thumbprint x5t#S256, as Microsoft documents client assertions.
    // Signed without kid: Entra finds the certificate through x5t#S256.
    const assertion = await signJwt(
      { alg: "PS256", typ: "JWT", "x5t#S256": await thumbprintSha256(certKey) },
      {
        aud: TOKEN_ENDPOINT,
        iss: BFF.clientId,
        sub: BFF.clientId,
        jti: crypto.randomUUID(),
        iat: now,
        nbf: now,
        exp: now + 600,
      },
      { ...certKey, kid: undefined }
    );

    const id = await idToken(key, { user: { ...user, subForSpa: BFF.sub[user.key] }, clientId: BFF.clientId, nonce, now });
    const at = await userAccessToken(key, { user, azp: BFF.clientId, azpacr: "2", now });
    const rt = opaqueRefreshToken();
    const tokenPath = `/${WORLD.tenantId}/oauth2/v2.0/token`;

    const ID_LABEL = { en: "ID token", de: "ID-Token" };
    const FOR_BFF = { en: "for the [[bff|BFF]]", de: "für das [[bff|BFF]]" };
    const FOR_API = { en: "for the Expenses API", de: "für die Expenses API" };
    const assertionToken = {
      label: "Client assertion",
      kind: "jwt",
      value: assertion,
      audience: { en: "for Entra's token endpoint", de: "für den Token-Endpunkt von Entra" },
      notes: ASSERTION_NOTES,
      key: certKey,
      issuer: { en: "the [[bff|BFF]] certificate", de: "dem [[bff|BFF]]-Zertifikat" },
    };

    const steps = [];
    const add = (s) => steps.push(s);

    add({
      phase: "signin",
      from: "user",
      to: "browser",
      kind: "user",
      label: { en: "opens expenses.example.com", de: "öffnet expenses.example.com" },
      title: { en: `${name} types the expenses app's address into the browser.`, de: `${name} tippt die Adresse der Spesen-App in den Browser.` },
      detail: {
        en: "The same start as in flow 1. What differs is behind the address: not just files for the browser, but a server that belongs to the expenses app.",
        de: "Derselbe Start wie in Ablauf 1. Anders ist, was hinter der Adresse steckt: nicht nur Dateien für den Browser, sondern ein Server, der zur Spesen-App gehört.",
      },
      achieved: { en: "Starting point: someone wants to use the expenses app, and nobody knows who yet.", de: "Ausgangslage: Jemand will die Spesen-App nutzen, und noch weiss niemand, wer." },
      terms: ["resource-owner", "user-agent"],
    });
    add({
      phase: "signin",
      from: "browser",
      to: "bff",
      kind: "request",
      channel: "back",
      label: { en: "GET / (no cookie)", de: "GET / (ohne Cookie)" },
      title: { en: "The browser asks the expenses app's own [[backend|backend]], the [[bff|BFF]], for the page.", de: "Der Browser fragt das eigene [[backend|Backend]] der Spesen-App, das [[bff|BFF]], nach der Seite." },
      detail: {
        en: "The [[bff|BFF]] serves the expenses app's page and answers its [[api|API]] calls under the same address. The request carries no [[session]] [[cookie]], so the BFF knows that nobody is signed in in this browser.",
        de: "Das [[bff|BFF]] liefert die Seite der Spesen-App aus und beantwortet deren [[api|API]]-Aufrufe unter derselben Adresse. Die Anfrage trägt kein [[session|Session]]-[[cookie|Cookie]], also weiss das BFF, dass in diesem Browser niemand angemeldet ist.",
      },
      wire: request({ url: "/", host: "expenses.example.com", headers: { Accept: "text/html" } }),
      reaction: { en: "The [[bff|BFF]] finds no session and starts the sign-in itself.", de: "Das [[bff|BFF]] findet keine Session und startet die Anmeldung selbst." },
      achieved: { en: "The [[bff|BFF]] knows it has to sign someone in.", de: "Das [[bff|BFF]] weiss, dass es jemanden anmelden muss." },
      terms: ["bff", "confidential-client", "cookie"],
    });
    add({
      phase: "signin",
      from: "bff",
      to: "bff",
      kind: "internal",
      label: { en: "create PKCE, state, nonce", de: "PKCE, state, nonce erzeugen" },
      holds: { bff: ["code_verifier", "state", "nonce"] },
      title: { en: "The [[bff|BFF]], not the browser, invents the [[pkce|PKCE]] secret and two random values.", de: "Das [[bff|BFF]], nicht der Browser, erfindet das [[pkce|PKCE]]-Geheimnis und zwei Zufallswerte." },
      detail: {
        en: "Exactly what the [[spa|SPA]] did in flow 1, but on the server. The [[code-verifier|code_verifier]] is a secret made up for this one sign-in; only its [[hash]], the [[code-challenge|code_challenge]], goes out now. The [[bff|BFF]] files verifier and nonce under the value of [[state]], to find them again when the browser comes back.",
        de: "Genau das, was die [[spa|SPA]] in Ablauf 1 tat, aber auf dem Server. Der [[code-verifier|code_verifier]] ist ein Geheimnis für genau diese Anmeldung; hinaus geht jetzt nur sein [[hash|Hash]], die [[code-challenge|code_challenge]]. Das [[bff|BFF]] legt Verifier und nonce unter dem Wert von [[state]] ab, um sie wiederzufinden, wenn der Browser zurückkommt.",
      },
      widget: "pkce",
      pkce,
      pkceHolder: { en: "the [[bff|BFF]]", de: "dem [[bff|BFF]]" },
      wire: json({ code_verifier: pkce.verifier, code_challenge: pkce.challenge, code_challenge_method: "S256", state, nonce }),
      wireNote: { en: "Kept in the [[bff|BFF]]'s store on the server. Generated in your browser just now.", de: "Im Speicher des [[bff|BFF]] auf dem Server abgelegt. Eben in deinem Browser erzeugt." },
      fields: [
        { name: "code_verifier", text: { en: "The secret: 43 random characters. Stays on the server until the [[bff|BFF]] redeems the code; the browser never sees it.", de: "Das Geheimnis: 43 zufällige Zeichen. Bleibt auf dem Server, bis das [[bff|BFF]] den Code einlöst; der Browser sieht es nie." } },
        { name: "code_challenge", text: { en: "[[sha256|SHA-256]] [[hash|fingerprint]] of the verifier, written as [[base64url]]. Goes to Entra openly.", de: "[[sha256|SHA-256]]-Fingerabdruck des Verifiers, als [[base64url]] geschrieben. Geht offen an Entra." } },
        { name: "code_challenge_method", text: { en: "How the [[hash|fingerprint]] was made: S256 = [[sha256|SHA-256]].", de: "Wie der [[hash|Fingerabdruck]] entstand: S256 = [[sha256|SHA-256]]." } },
        { name: "state", text: { en: "Random value Entra sends back unchanged. The [[bff|BFF]] also uses it as the key under which it stored the verifier.", de: "Zufallswert, den Entra unverändert zurückschickt. Das [[bff|BFF]] nutzt ihn zudem als Schlüssel, unter dem es den Verifier abgelegt hat." } },
        { name: "nonce", text: { en: "Random value Entra writes into the ID token, so an old ID token cannot be slipped in.", de: "Zufallswert, den Entra ins ID-Token schreibt, damit kein altes ID-Token untergeschoben werden kann." } },
      ],
      achieved: { en: "The [[bff|BFF]] holds a secret that never touches the browser. Entra will only see its [[hash|fingerprint]] until the code is redeemed.", de: "Das [[bff|BFF]] hält ein Geheimnis, das den Browser nie berührt. Entra sieht bis zum Einlösen des Codes nur den [[hash|Fingerabdruck]]." },
      terms: ["pkce", "hash", "state", "nonce"],
    });
    add({
      phase: "signin",
      from: "bff",
      to: "entra",
      via: "browser",
      kind: "request",
      channel: "front",
      label: { en: "redirect to /authorize", de: "Redirect zu /authorize" },
      holds: { entra: ["code_challenge"], browser: [{ en: "[[url|URL]] with challenge", de: "[[url|URL]] mit Challenge" }] },
      carries: "client_id, scope, code_challenge",
      title: { en: "The [[bff|BFF]] answers with a redirect that sends the browser to Entra ID.", de: "Das [[bff|BFF]] antwortet mit einem Redirect, der den Browser zu Entra ID schickt." },
      detail: {
        en: "The browser only follows the [[redirect]] ([[front-channel|front channel]]). The [[url|URL]] names the [[bff|BFF]]'s [[client-id|client ID]] and its return address on the server. Nothing in it is secret: the challenge is only a [[hash|fingerprint]].",
        de: "Der Browser folgt nur dem [[redirect|Redirect]] ([[front-channel|Front Channel]]). Die [[url|URL]] nennt die [[client-id|Client-ID]] des [[bff|BFF]] und seine Rücksprungadresse auf dem Server. Nichts darin ist geheim: Die Challenge ist nur ein [[hash|Fingerabdruck]].",
      },
      wire: response({
        status: "302 Found",
        headers: {
          Location: urlWithParams(`${WORLD.authority}/oauth2/v2.0/authorize`, {
            client_id: BFF.clientId,
            response_type: "code",
            redirect_uri: enc(BFF.redirectUri),
            scope: enc(SCOPES),
            response_mode: "query",
            state,
            nonce,
            code_challenge: pkce.challenge,
            code_challenge_method: "S256",
          }),
        },
      }),
      wireNote: { en: "Line breaks added for readability. %3A, %2F and %20 are [[url|URL]] encoding for :, / and space.", de: "Zeilenumbrüche zur Lesbarkeit eingefügt. %3A, %2F und %20 sind die [[url|URL]]-Codierung für :, / und Leerzeichen." },
      fields: [
        { name: "302 Found + Location", text: { en: "A [[redirect]]: \"browser, load this address next\". This time it comes from the [[bff|BFF]], not from JavaScript in the page.", de: "Ein [[redirect|Redirect]]: \"Browser, lade als Nächstes diese Adresse\". Diesmal kommt er vom [[bff|BFF]], nicht von JavaScript in der Seite." } },
        { name: "client_id", text: { en: "The [[bff|BFF]]'s own [[client-id|client ID]]. It differs from the [[spa|SPA]]'s in flow 1: the BFF is a separate [[app-registration|app registration]].", de: "Die eigene [[client-id|Client-ID]] des [[bff|BFF]]. Sie unterscheidet sich von der der [[spa|SPA]] in Ablauf 1: Das BFF ist eine eigene [[app-registration|App-Registrierung]]." } },
        { name: "redirect_uri", text: { en: "The [[bff|BFF]]'s callback address on the server. Must exactly match the registered [[redirect-uri|redirect URI]].", de: "Die Rücksprungadresse des [[bff|BFF]] auf dem Server. Muss exakt der registrierten [[redirect-uri|Redirect-URI]] entsprechen." } },
        { name: "scope", text: { en: "Call the Expenses API, plus openid (sign-in), profile (name) and offline_access (a refresh token). See [[scope]].", de: "Die Expenses API aufrufen, dazu openid (Anmeldung), profile (Name) und offline_access (ein Refresh Token). Siehe [[scope|Scope]]." } },
        { name: "response_mode=query", text: { en: "Return the code as a normal [[url|URL]] parameter (after ?), so the browser delivers it to the [[bff|BFF]]'s server. This is the default for web apps.", de: "Den Code als normalen [[url|URL]]-Parameter (nach ?) zurückgeben, damit der Browser ihn beim Server des [[bff|BFF]] abliefert. Das ist der Standard für Web-Apps." } },
        { name: "state, nonce, code_challenge", text: { en: "The values the [[bff|BFF]] has just created. Entra stores the challenge for the check when the code is redeemed.", de: "Die Werte, die das [[bff|BFF]] eben erzeugt hat. Entra speichert die Challenge für die Prüfung beim Einlösen des Codes." } },
      ],
      reaction: {
        en: "Entra checks the client, the registered [[redirect-uri|redirect URI]] and the [[scope|scopes]], and stores the challenge. A wrong redirect [[uri|URI]] would end here with [[aadsts|AADSTS50011]] (the redirect URI does not match the registration).",
        de: "Entra prüft den Client, die registrierte Redirect-URI und die [[scope|Scopes]] und speichert die Challenge. Eine falsche Redirect-URI würde hier mit [[aadsts|AADSTS50011]] enden (die Redirect-URI passt nicht zur Registrierung).",
      },
      achieved: { en: "Entra knows which permissions the [[bff|BFF]] wants and remembers the [[hash|fingerprint]] of its secret.", de: "Entra weiss, welche Berechtigungen das [[bff|BFF]] will, und merkt sich den [[hash|Fingerabdruck]] seines Geheimnisses." },
      terms: ["authorization-server", "idp", "redirect", "redirect-uri", "scope", "front-channel"],
    });
    add({
      phase: "signin",
      from: "entra",
      to: "user",
      via: "browser",
      kind: "response",
      channel: "front",
      label: { en: "sign-in page", de: "Anmeldeseite" },
      title: { en: "Entra shows its own sign-in page.", de: "Entra zeigt seine eigene Anmeldeseite." },
      detail: {
        en: "Unchanged from flow 1. If Mia already has a session at Entra from an earlier sign-in, this step is skipped: that is [[sso|single sign-on]].",
        de: "Unverändert gegenüber Ablauf 1. Hat Mia von einer früheren Anmeldung schon eine Sitzung bei Entra, entfällt dieser Schritt: Das ist [[sso|Single Sign-on]].",
      },
      wire: response({ status: "200 OK", headers: { "Content-Type": "text/html" }, body: "<!-- Entra ID sign-in page: email, then password or passkey -->" }),
      achieved: { en: "Mia is talking to Entra directly.", de: "Mia spricht direkt mit Entra." },
      terms: ["sso"],
    });
    add({
      phase: "signin",
      from: "user",
      to: "entra",
      via: "browser",
      kind: "request",
      channel: "front",
      label: { en: "credentials + MFA", de: "Anmeldedaten + MFA" },
      carries: { en: "password or passkey", de: "Passwort oder Passkey" },
      title: { en: `${name} proves her identity to Entra, not to the expenses app.`, de: `${name} weist sich bei Entra aus, nicht bei der Spesen-App.` },
      detail: {
        en: "Password, passkey or authenticator app, as Entra's rules demand. [[conditional-access|Conditional Access]] can require [[mfa|MFA]] here, as in flow 1.",
        de: "Passwort, Passkey oder Authenticator-App, wie es die Regeln von Entra verlangen. [[conditional-access|Conditional Access]] kann hier wie in Ablauf 1 [[mfa|MFA]] verlangen.",
      },
      wire: request({ method: "POST", url: "/common/login", host: "login.microsoftonline.com", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: `login=${enc(user.upn)}\n&passwd=••••••••` }),
      wireNote: { en: "Simplified. The real sign-in page uses several internal requests.", de: "Vereinfacht. Die echte Anmeldeseite verwendet mehrere interne Anfragen." },
      achieved: { en: "The password went only to Entra.", de: "Das Passwort ging nur an Entra." },
      terms: ["mfa", "conditional-access"],
      secures: ["pw"],
    });
    add({
      phase: "signin",
      from: "entra",
      to: "entra",
      kind: "internal",
      label: { en: "check user and consent", de: "Person und Consent prüfen" },
      holds: { entra: [{ en: `session: ${name}`, de: `Sitzung: ${name}` }] },
      title: { en: "Entra checks the credentials and that the [[bff|BFF]] may act for her.", de: "Entra prüft die Anmeldedaten und ob das [[bff|BFF]] für sie handeln darf." },
      detail: {
        en: "An admin has already given [[consent]] for Expenses.ReadWrite to the [[bff|BFF]]'s app registration, so Mia is not asked.",
        de: "Ein Admin hat der App-Registrierung des [[bff|BFF]] den [[consent|Consent]] für Expenses.ReadWrite bereits gegeben, also wird Mia nicht gefragt.",
      },
      reaction: { en: "Entra will issue a code.", de: "Entra stellt einen Code aus." },
      achieved: { en: "Entra has verified who the user is and that the [[bff|BFF]] may act for her.", de: "Entra hat geprüft, wer die Person ist und dass das [[bff|BFF]] für sie handeln darf." },
      terms: ["consent"],
      secures: ["authn"],
    });

    add({
      phase: "tokens",
      from: "entra",
      to: "bff",
      via: "browser",
      kind: "response",
      channel: "front",
      label: { en: "redirect with code", de: "Redirect mit Code" },
      holds: { browser: [{ en: "[[url|URL]] with code", de: "[[url|URL]] mit Code" }], bff: ["code"] },
      carries: "code, state",
      title: { en: "Entra sends the browser back to the [[bff|BFF]] with a one-time code.", de: "Entra schickt den Browser mit einem Einmal-Code zum [[bff|BFF]] zurück." },
      detail: {
        en: "The browser delivers the code to the server. The [[bff|BFF]] looks up the verifier and nonce it filed under [[state]]. It finds its own value and accepts the answer; an unknown state would mean the answer does not belong to a sign-in the BFF started.",
        de: "Der Browser liefert den Code beim Server ab. Das [[bff|BFF]] sucht den Verifier und die nonce, die es unter [[state]] abgelegt hat. Es findet seinen eigenen Wert und nimmt die Antwort an; ein unbekannter state hiesse: Die Antwort gehört nicht zu einer Anmeldung, die das BFF gestartet hat.",
      },
      wire: response({
        status: "302 Found",
        headers: { Location: `${BFF.redirectUri}?code=${short(code, 40)}&state=${state}&session_state=${randomString(8)}` },
      }),
      fields: [
        { name: "?code=…", text: { en: "The [[authorization-code|authorization code]]. Short-lived, single-use, and without the verifier and the [[bff|BFF]]'s private key worthless.", de: "Der [[authorization-code|Authorization Code]]. Kurzlebig, nur einmal nutzbar und ohne den Verifier und den privaten Schlüssel des [[bff|BFF]] wertlos." } },
        { name: "state", text: { en: "Must be a value the [[bff|BFF]] stored when it started the sign-in.", de: "Muss ein Wert sein, den das [[bff|BFF]] beim Start der Anmeldung abgelegt hat." } },
        { name: "session_state", text: { en: "Identifies the sign-in session at Entra, for [[sign-out|sign-out]]. The [[bff|BFF]] does not need to check it.", de: "Kennzeichnet die Anmeldesitzung bei Entra, für die [[sign-out|Abmeldung]]. Das [[bff|BFF]] muss ihn nicht prüfen." } },
      ],
      achieved: { en: "The [[bff|BFF]] holds a voucher and knows the answer belongs to its own request.", de: "Das [[bff|BFF]] hält einen Gutschein und weiss, dass die Antwort zu seiner eigenen Anfrage gehört." },
      terms: ["authorization-code"],
      secures: ["state"],
      tokens: [{ label: "Authorization code", kind: "opaque", value: code, note: { en: "Opaque: it means nothing to the [[bff|BFF]]. Valid for about a minute, once.", de: "Undurchsichtig: Für das [[bff|BFF]] bedeutet er nichts. Etwa eine Minute gültig, einmal." } }],
    });
    add({
      phase: "tokens",
      from: "bff",
      to: "entra",
      kind: "request",
      channel: "back",
      label: { en: "POST /token + client assertion", de: "POST /token + Client Assertion" },
      carries: "code, code_verifier, client_assertion",
      title: { en: "The [[bff|BFF]] redeems the code server to server and proves who it is.", de: "Das [[bff|BFF]] löst den Code von Server zu Server ein und weist sich aus." },
      detail: {
        en: "Two proofs instead of one. The code_verifier shows that this is the party that started the sign-in ([[pkce|PKCE]]). The [[client-assertion|client assertion]] shows that this is the real [[bff|BFF]]: a [[jwt|JWT]] the BFF has just signed with the private key of its [[certificate]]. A direct request between servers ([[back-channel|back channel]]): the browser is not involved, so no [[cors|CORS]] is needed.",
        de: "Zwei Nachweise statt einem. Der code_verifier zeigt, dass hier dieselbe Partei fragt, die die Anmeldung gestartet hat ([[pkce|PKCE]]). Die [[client-assertion|Client Assertion]] zeigt, dass es das echte [[bff|BFF]] ist: ein [[jwt|JWT]], das das BFF eben mit dem privaten Schlüssel seines [[certificate|Zertifikats]] signiert hat. Eine direkte Anfrage zwischen Servern ([[back-channel|Back Channel]]): Der Browser ist nicht beteiligt, also braucht es kein [[cors|CORS]].",
      },
      wire: request({
        method: "POST",
        url: tokenPath,
        host: "login.microsoftonline.com",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formBody({
          client_id: BFF.clientId,
          grant_type: "authorization_code",
          code: short(code, 40),
          redirect_uri: enc(BFF.redirectUri),
          code_verifier: pkce.verifier,
          client_assertion_type: enc("urn:ietf:params:oauth:client-assertion-type:jwt-bearer"),
          client_assertion: short(assertion, 40),
          scope: enc(SCOPES),
        }),
      }),
      wireNote: { en: "Line breaks added for readability. The assertion is shortened; open it in full below.", de: "Zeilenumbrüche zur Lesbarkeit eingefügt. Die Assertion ist gekürzt; vollständig weiter unten." },
      fields: [
        { name: "POST /…/token", text: { en: "Entra's [[token-endpoint|token endpoint]], called directly by the server.", de: "Der [[token-endpoint|Token-Endpunkt]] von Entra, direkt vom Server aufgerufen." } },
        { name: "grant_type=authorization_code", text: { en: "\"I am redeeming an authorization code.\"", de: "\"Ich löse einen Authorization Code ein.\"" } },
        { name: "code, redirect_uri", text: { en: "The code from the browser, and the same return address as at the start. Entra checks that both match.", de: "Der Code aus dem Browser und dieselbe Rücksprungadresse wie beim Start. Entra prüft, dass beides passt." } },
        { name: "code_verifier", text: { en: "The [[pkce|PKCE]] secret, revealed for the first time.", de: "Das [[pkce|PKCE]]-Geheimnis, zum ersten Mal offengelegt." } },
        { name: "client_assertion_type", text: { en: "Says what follows: a [[jwt|JWT]] that proves the client's identity (jwt-bearer).", de: "Sagt, was folgt: ein [[jwt|JWT]], das die Identität des Clients beweist (jwt-bearer)." } },
        { name: "client_assertion", text: { en: "The signed [[jwt|JWT]] itself. A [[client-secret|client secret]] would go here instead as client_secret=…, a password that could be copied.", de: "Das signierte [[jwt|JWT]] selbst. Ein [[client-secret|Client Secret]] stünde stattdessen als client_secret=… hier, ein Passwort, das man kopieren könnte." } },
        { name: { en: "no Origin header", de: "kein Origin-Header" }, text: { en: "Browsers add Origin to requests from JavaScript. Entra uses it for one rule: a code issued to a [[spa|SPA]] redirect must be redeemed with Origin, a confidential client's without. Its absence proves nothing about the sender, since any non-browser client can leave it out.", de: "Browser fügen Anfragen aus JavaScript den Origin-Header an. Entra nutzt ihn für eine Regel: Ein Code für eine [[spa|SPA]]-Adresse muss mit Origin eingelöst werden, jener eines Confidential Clients ohne. Über den Absender beweist das Fehlen nichts, denn jeder Client ausserhalb eines Browsers kann ihn weglassen." } },
      ],
      achieved: { en: "Entra receives the code with both proofs: the [[pkce|PKCE]] secret and a signed assertion.", de: "Entra erhält den Code mit beiden Nachweisen: dem [[pkce|PKCE]]-Geheimnis und einer signierten Assertion." },
      terms: ["token-endpoint", "back-channel", "client-assertion", "certificate"],
      tokens: [assertionToken],
    });
    add({
      phase: "tokens",
      from: "entra",
      to: "entra",
      kind: "internal",
      label: { en: "check assertion and PKCE", de: "Assertion und PKCE prüfen" },
      title: { en: "Entra checks the assertion against the uploaded certificate, then the [[pkce|PKCE]] secret.", de: "Entra prüft die Assertion gegen das hochgeladene Zertifikat, danach das [[pkce|PKCE]]-Geheimnis." },
      detail: {
        en: "The header field x5t#S256 names the certificate. Entra checks the [[signature]] with its public key, then that aud is its own [[token-endpoint|token endpoint]] and exp has not passed. Then it [[hash|hashes]] the verifier and compares the result with the challenge it stored at the start. A [[client-secret|client secret]] would also work (the token would then say azpacr 1), but a secret is a password that can leak; the private key never leaves the [[bff|BFF]].",
        de: "Das Header-Feld x5t#S256 nennt das Zertifikat. Entra prüft die [[signature|Signatur]] mit dessen öffentlichem Schlüssel, dann ob aud der eigene Token-Endpunkt ist und exp nicht überschritten. Danach hasht Entra den Verifier und vergleicht das Ergebnis mit der Challenge, die es beim Start gespeichert hat. Ein [[client-secret|Client Secret]] ginge auch (im Token stünde dann azpacr 1), aber ein Secret ist ein Passwort, das durchsickern kann; der private Schlüssel verlässt das [[bff|BFF]] nie.",
      },
      widget: "pkce-verify",
      pkce,
      pkceHolder: { en: "the [[bff|BFF]]", de: "dem [[bff|BFF]]" },
      fields: [
        { name: "x5t#S256", text: { en: "[[sha256|SHA-256]] [[hash|fingerprint]] of the certificate that signed the assertion. Entra uses it to pick the right one of the [[bff|BFF]]'s registered certificates. The assertion is signed with [[ps256|PS256]], as Microsoft documents it; older examples use RS256 with the SHA-1 thumbprint x5t.", de: "[[sha256|SHA-256]]-Fingerabdruck des Zertifikats, das die Assertion signiert hat. Entra wählt damit das richtige der registrierten Zertifikate des [[bff|BFF]]. Die Assertion ist mit [[ps256|PS256]] signiert, wie Microsoft es dokumentiert; ältere Beispiele verwenden RS256 mit dem SHA-1-Thumbprint x5t." } },
        { name: "iss = sub = client_id", text: { en: "The [[bff|BFF]] speaks about itself: issuer and subject are its own client ID.", de: "Das [[bff|BFF]] spricht über sich selbst: Aussteller und Subjekt sind seine eigene Client-ID." } },
        { name: "aud", text: { en: "Must be Entra's [[token-endpoint|token endpoint]], so the assertion cannot be used elsewhere.", de: "Muss der Token-Endpunkt von Entra sein, damit die Assertion nirgends sonst taugt." } },
        { name: "jti, exp", text: { en: "A unique ID and a short lifetime. A copied assertion is only useful at Entra's [[token-endpoint|token endpoint]] (aud) and only until exp; a server may use jti to notice that one arrives twice.", de: "Eine eindeutige ID und eine kurze Lebensdauer. Eine kopierte Assertion taugt nur am Token-Endpunkt von Entra (aud) und nur bis exp; ein Server darf jti nutzen, um zu erkennen, dass eine zweimal ankommt." } },
      ],
      tokens: [{ ...assertionToken, highlight: ["iss", "aud", "exp", "jti"] }],
      achieved: { en: "Entra knows that whoever redeems the code started the sign-in and is the registered [[bff|BFF]].", de: "Entra weiss, dass wer den Code einlöst, die Anmeldung gestartet hat und das registrierte [[bff|BFF]] ist." },
      terms: ["signature", "key-pair"],
      secures: ["pkce", "client"],
    });
    add({
      phase: "tokens",
      from: "entra",
      to: "bff",
      kind: "response",
      channel: "back",
      label: { en: "200: three tokens", de: "200: drei Tokens" },
      holds: { bff: ["ID token", "access token", "refresh token"] },
      carries: "id_token, access_token, refresh_token",
      title: { en: "Entra returns the three tokens to the [[bff|BFF]], not to the browser.", de: "Entra gibt die drei Tokens dem [[bff|BFF]] zurück, nicht dem Browser." },
      detail: {
        en: "The same three tokens as in flow 1: [[id-token|ID token]], [[access-token|access token]], [[refresh-token|refresh token]]. Two differences: the access token records that the client proved its identity with a certificate (azpacr 2), and the refresh token of a [[confidential-client|confidential client]] has no fixed 24-hour end; it expires only after 90 days without use.",
        de: "Dieselben drei Tokens wie in Ablauf 1: [[id-token|ID-Token]], [[access-token|Access Token]], [[refresh-token|Refresh Token]]. Zwei Unterschiede: Das Access Token hält fest, dass sich der Client mit einem Zertifikat ausgewiesen hat (azpacr 2), und das Refresh Token eines [[confidential-client|Confidential Client]] hat kein festes 24-Stunden-Ende; es verfällt erst nach 90 Tagen ohne Nutzung.",
      },
      wire: response({
        status: "200 OK",
        headers: { "Content-Type": "application/json" },
        body: json({
          token_type: "Bearer",
          scope: `${api.appIdUri}/${api.scope} openid profile`,
          expires_in: at.expiresIn,
          ext_expires_in: at.expiresIn,
          access_token: short(at.token, 32),
          refresh_token: short(rt, 32),
          id_token: short(id, 32),
        }),
      }),
      wireNote: { en: "Tokens shortened here; open them in full below.", de: "Tokens hier gekürzt; vollständig weiter unten." },
      fields: [
        { name: "token_type: Bearer", text: { en: "Whoever holds the access token can use it ([[bearer]]). Here only the [[bff|BFF]] holds it.", de: "Wer das Access Token hat, kann es nutzen ([[bearer|Bearer]]). Hier hat es nur das [[bff|BFF]]." } },
        { name: "expires_in", text: { en: "Lifetime of the access token in seconds; Entra picks between 60 and 90 minutes.", de: "Lebensdauer des Access Tokens in Sekunden; Entra wählt zwischen 60 und 90 Minuten." } },
        { name: { en: "no Access-Control-Allow-Origin", de: "kein Access-Control-Allow-Origin" }, text: { en: "In flow 1 this header let the browser read the answer ([[cors|CORS]]). A server needs no such permission.", de: "In Ablauf 1 erlaubte dieser Header dem Browser, die Antwort zu lesen ([[cors|CORS]]). Ein Server braucht keine solche Erlaubnis." } },
      ],
      achieved: { en: "The [[bff|BFF]] holds an ID token, an access token and a refresh token. The browser holds none of them.", de: "Das [[bff|BFF]] hält ein ID-Token, ein Access Token und ein Refresh Token. Der Browser hält keines davon." },
      terms: ["id-token", "access-token", "refresh-token", "jwt"],
      tokens: [
        { label: ID_LABEL, kind: "jwt", value: id, audience: FOR_BFF, notes: ID_TOKEN_NOTES },
        { label: "Access token", kind: "jwt", value: at.token, audience: FOR_API, notes: ACCESS_TOKEN_NOTES, highlight: ["azp", "azpacr"] },
        { label: "Refresh token", kind: "opaque", value: rt, note: { en: "Opaque, never parse it. For a confidential client it has no fixed end: it expires after 90 days without use and is replaced each time it is used.", de: "Undurchsichtig, nie auswerten. Für einen Confidential Client ohne festes Ende: Es verfällt nach 90 Tagen ohne Nutzung, und bei jeder Nutzung wird es ersetzt." } },
      ],
    });
    add({
      phase: "session",
      from: "bff",
      to: "bff",
      kind: "internal",
      label: { en: "validate ID token, open session", de: "ID-Token prüfen, Session eröffnen" },
      holds: { bff: [{ en: `session → ${name}'s tokens`, de: `Session → Tokens von ${name}` }] },
      title: { en: `The [[bff|BFF]] checks the ID token and opens a session for ${name} on the server.`, de: `Das [[bff|BFF]] prüft das ID-Token und eröffnet auf dem Server eine Session für ${name}.` },
      detail: {
        en: "[[signature|Signature]], [[issuer]], [[audience]] (the [[bff|BFF]]'s own client ID), expiry and nonce, as the [[spa|SPA]] did in flow 1. Then the BFF stores the tokens on the server under a new random [[session]] ID.",
        de: "[[signature|Signatur]], [[issuer|Aussteller]], [[audience|Empfänger]] (die eigene Client-ID des [[bff|BFF]]), Ablaufzeit und nonce, wie es die [[spa|SPA]] in Ablauf 1 tat. Dann legt das BFF die Tokens auf dem Server unter einer neuen, zufälligen [[session|Session]]-ID ab.",
      },
      widget: "verify",
      verifyToken: id,
      tokens: [{ label: ID_LABEL, kind: "jwt", value: id, audience: FOR_BFF, notes: ID_TOKEN_NOTES, highlight: ["iss", "aud", "exp", "nonce", "oid"] }],
      achieved: { en: "The [[bff|BFF]] knows reliably who signed in and keeps her tokens on the server.", de: "Das [[bff|BFF]] weiss verlässlich, wer sich angemeldet hat, und behält ihre Tokens auf dem Server." },
      terms: ["claim", "issuer", "audience", "session"],
      secures: ["idtoken"],
    });
    add({
      phase: "session",
      from: "bff",
      to: "browser",
      kind: "response",
      channel: "back",
      label: "Set-Cookie __Host-session",
      holds: { browser: [{ en: "session [[cookie|cookie]] (HttpOnly)", de: "Session-Cookie (HttpOnly)" }] },
      carries: { en: "session ID, no token", de: "Session-ID, kein Token" },
      title: { en: "The browser gets a session [[cookie|cookie]], and nothing else.", de: "Der Browser bekommt ein Session-Cookie, und sonst nichts." },
      detail: {
        en: "The [[cookie]] holds a random ID that means nothing outside the [[bff|BFF]]. Its settings make sure that scripts cannot read it and that other websites cannot use it. Even if someone injected script into the page ([[xss|XSS]]), there would be no token to steal. The browser stores the cookie and loads the expenses app.",
        de: "Das [[cookie|Cookie]] enthält eine zufällige ID, die ausserhalb des [[bff|BFF]] nichts bedeutet. Seine Einstellungen sorgen dafür, dass Scripts es nicht lesen und fremde Websites es nicht nutzen können. Selbst wenn jemand Script in die Seite einschleuste ([[xss|XSS]]), gäbe es kein Token zu stehlen. Der Browser speichert das Cookie und lädt die Spesen-App.",
      },
      wire: response({
        status: "302 Found",
        headers: {
          Location: "/",
          "Set-Cookie": `__Host-session=${sessionId}; Path=/; Secure; HttpOnly; SameSite=Lax`,
        },
      }),
      fields: [
        { name: "__Host-session=…", text: { en: "Name and value: a random session ID, no token. The [[host-prefix|__Host-]] prefix ties the [[cookie|cookie]] to exactly this host.", de: "Name und Wert: eine zufällige Session-ID, kein Token. Das Präfix [[host-prefix|__Host-]] bindet das [[cookie|Cookie]] an genau diesen Host." } },
        { name: "Path=/", text: { en: "Sent with every request to this website, not just to one folder. Required by the __Host- prefix.", de: "Wird bei jeder Anfrage an diese Website mitgeschickt, nicht nur an einen Ordner. Vom Präfix __Host- verlangt." } },
        { name: "Secure", text: { en: "Sent only over [[http|HTTPS]], never over an unencrypted connection.", de: "Wird nur über [[http|HTTPS]] geschickt, nie über eine unverschlüsselte Verbindung." } },
        { name: "HttpOnly", text: { en: "JavaScript cannot read it: document.cookie does not show it. See [[httponly|HttpOnly]].", de: "JavaScript kann es nicht lesen: document.cookie zeigt es nicht. Siehe [[httponly|HttpOnly]]." } },
        { name: "SameSite=Lax", text: { en: "Left off when another website loads something from here in the background or sends a form ([[http-method|POST]]) here ([[samesite|SameSite]]). It is still sent when Mia follows a normal link. Why not Strict: this [[cookie|cookie]] is set at the end of a redirect chain that began at login.microsoftonline.com, another website, and the browser could leave a Strict cookie off the next request to /, so the sign-in would start again. The X-CSRF header covers what Lax lets through.", de: "Bleibt weg, wenn eine andere Website im Hintergrund etwas von hier lädt oder ein Formular ([[http-method|POST]]) hierher schickt ([[samesite|SameSite]]). Folgt Mia einem normalen Link, wird es mitgeschickt. Warum nicht Strict: Dieses [[cookie|Cookie]] wird am Ende einer Redirect-Kette gesetzt, die bei login.microsoftonline.com begann, also auf einer anderen Website. Ein Strict-Cookie könnte der Browser bei der nächsten Anfrage an / weglassen, und die Anmeldung begänne von vorn. Was Lax durchlässt, deckt der Header X-CSRF ab." } },
        { name: "Location: /", text: { en: "After the sign-in, back to the expenses app's start page.", de: "Nach der Anmeldung zurück zur Startseite der Spesen-App." } },
      ],
      achieved: { en: "Mia's browser holds a session, not a token.", de: "Mias Browser hält eine Session, kein Token." },
      terms: ["cookie", "httponly", "samesite", "host-prefix", "xss"],
      secures: ["notoken", "cookie"],
    });

    add({
      phase: "call",
      from: "browser",
      to: "bff",
      kind: "request",
      channel: "back",
      label: { en: "GET /api/reports + cookie", de: "GET /api/reports + Cookie" },
      carries: { en: "session cookie", de: "Session-Cookie" },
      title: { en: "The expenses app's JavaScript asks its own [[bff|BFF]] for the reports; the browser adds the [[cookie|cookie]].", de: "Das JavaScript der Spesen-App fragt das eigene [[bff|BFF]] nach den Spesen; der Browser fügt das [[cookie|Cookie]] an." },
      detail: {
        en: "The page calls the [[bff|BFF]] at its own address, without an Authorization header: it has no token to send. The browser adds the [[cookie|cookie]] by itself.",
        de: "Die Seite ruft das [[bff|BFF]] unter seiner eigenen Adresse auf, ohne Authorization-Header: Sie hat kein Token zum Mitschicken. Das [[cookie|Cookie]] fügt der Browser von selbst an.",
      },
      wire: request({ url: "/api/reports", host: "expenses.example.com", headers: { Cookie: `__Host-session=${short(sessionId, 16)}`, "X-CSRF": "1" } }),
      fields: [
        { name: "Cookie", text: { en: "The session [[cookie|cookie]], added by the browser. The script that made the request cannot see its value.", de: "Das Session-Cookie, vom Browser angefügt. Das Script, das die Anfrage stellt, sieht seinen Wert nicht." } },
        { name: "X-CSRF: 1", text: { en: "The guard against [[csrf|CSRF]] for everything SameSite=Lax lets through. Another website cannot add its own headers to a request here without the [[bff|BFF]]'s [[cors|CORS]] permission, which the BFF never grants. The BFF rejects [[api|API]] calls without this header.", de: "Der Schutz gegen [[csrf|CSRF]] für alles, was SameSite=Lax durchlässt. Eine fremde Website kann einer Anfrage hierher keine eigenen Header anfügen ohne [[cors|CORS]]-Erlaubnis des [[bff|BFF]], und die gibt das BFF nie. Das BFF lehnt [[api|API]]-Aufrufe ohne diesen Header ab." } },
      ],
      reaction: { en: "The [[bff|BFF]] looks up the session and finds Mia's access token on the server.", de: "Das [[bff|BFF]] sucht die Session und findet auf dem Server Mias Access Token." },
      achieved: { en: "The [[bff|BFF]] knows which session is asking and holds the matching token.", de: "Das [[bff|BFF]] weiss, welche Session fragt, und hält das passende Token." },
      terms: ["csrf", "cors"],
    });
    add({
      phase: "call",
      from: "bff",
      to: "api",
      kind: "request",
      channel: "back",
      label: "GET /reports + Bearer",
      holds: { api: ["access token"] },
      carries: "access_token",
      title: { en: "The [[bff|BFF]] calls the [[api|API]] and attaches the access token.", de: "Das [[bff|BFF]] ruft die [[api|API]] auf und hängt das Access Token an." },
      detail: {
        en: "For the [[api|API]] nothing changes: a request with a [[bearer|bearer token]], as in flow 1. The token now travels only between two servers. When it expires, the [[bff|BFF]] uses the refresh token, without involving the browser.",
        de: "Für die [[api|API]] ändert sich nichts: eine Anfrage mit einem [[bearer|Bearer Token]], wie in Ablauf 1. Das Token reist jetzt nur zwischen zwei Servern. Läuft es ab, nutzt das [[bff|BFF]] das Refresh Token, ohne den Browser einzubeziehen.",
      },
      wire: request({ url: "/reports", host: "api.expenses.example.com", headers: { Authorization: `Bearer ${short(at.token, 40)}` } }),
      fields: [
        { name: "Authorization: Bearer …", text: { en: "The access token, added by the [[bff|BFF]] on the server.", de: "Das Access Token, vom [[bff|BFF]] auf dem Server angefügt." } },
      ],
      achieved: { en: "The [[api|API]] has a request and a token. It trusts neither yet.", de: "Die [[api|API]] hat eine Anfrage und ein Token. Sie traut noch keinem von beiden." },
      terms: ["bearer", "resource-server"],
      tokens: [{ label: "Access token", kind: "jwt", value: at.token, audience: FOR_API, notes: ACCESS_TOKEN_NOTES }],
    });
    add({
      phase: "call",
      from: "api",
      to: "api",
      kind: "internal",
      label: { en: "validate token, check role", de: "Token prüfen, Rolle prüfen" },
      holds: { api: [{ en: `caller: ${name} via [[bff|BFF]]`, de: `Aufrufer: ${name} über [[bff|BFF]]` }] },
      title: { en: "The [[api|API]] validates the token and finds the role Expenses.Approver.", de: "Die [[api|API]] prüft das Token und findet die Rolle Expenses.Approver." },
      detail: {
        en: `[[validation|Validation]] as in flow 1: signature with Entra's published key ([[jwks|JWKS]]), iss, aud, exp, nbf and scp ${api.scope}. Then the decision: ${api.userRole} in roles ([[app-role|app role]]). azp and azpacr tell the [[api|API]] which app is asking and that it proved its identity.`,
        de: `[[validation|Prüfung]] wie in Ablauf 1: Signatur mit dem veröffentlichten Schlüssel von Entra ([[jwks|JWKS]]), iss, aud, exp, nbf und scp ${api.scope}. Dann der Entscheid: ${api.userRole} in roles ([[app-role|App-Rolle]]). azp und azpacr sagen der [[api|API]], welche App fragt und dass sie sich ausgewiesen hat.`,
      },
      widget: "verify",
      verifyToken: at.token,
      tokens: [{ label: "Access token", kind: "jwt", value: at.token, audience: FOR_API, notes: ACCESS_TOKEN_NOTES, highlight: ["iss", "aud", "exp", "scp", "roles", "azp", "azpacr"] }],
      achieved: { en: "The token is genuine and meant for this [[api|API]], and Mia may approve expenses.", de: "Das Token ist echt und für diese [[api|API]] bestimmt, und Mia darf Spesen freigeben." },
      terms: ["validation", "app-role", "authn-authz"],
      secures: ["valid", "role"],
    });
    add({
      phase: "call",
      from: "api",
      to: "bff",
      kind: "response",
      channel: "back",
      label: "200 OK",
      carries: { en: "reports", de: "Spesen" },
      title: { en: "The [[api|API]] returns Mia's reports to the [[bff|BFF]].", de: "Die [[api|API]] gibt Mias Spesen an das [[bff|BFF]] zurück." },
      detail: { en: "The answer goes to the server that asked, not to the browser.", de: "Die Antwort geht an den Server, der gefragt hat, nicht an den Browser." },
      wire: response({ status: "200 OK", headers: { "Content-Type": "application/json" }, body: REPORTS }),
      achieved: { en: "The [[bff|BFF]] has the data.", de: "Das [[bff|BFF]] hat die Daten." },
    });
    add({
      phase: "call",
      from: "bff",
      to: "browser",
      kind: "response",
      channel: "back",
      label: { en: "200 OK: data, no token", de: "200 OK: Daten, kein Token" },
      carries: { en: "reports", de: "Spesen" },
      title: { en: "The [[bff|BFF]] passes the data on to the browser.", de: "Das [[bff|BFF]] reicht die Daten an den Browser weiter." },
      detail: {
        en: "The browser receives the reports, nothing more. Look at the map: the browser holds a [[cookie|cookie]] and a few used-up [[url|URLs]], while every token sits in the [[bff|BFF]].",
        de: "Der Browser erhält die Spesen, mehr nicht. Ein Blick auf die Karte: Der Browser hält ein [[cookie|Cookie]] und ein paar verbrauchte [[url|URLs]], alle Tokens liegen beim [[bff|BFF]].",
      },
      wire: response({ status: "200 OK", headers: { "Content-Type": "application/json" }, body: REPORTS }),
      achieved: { en: "Mia sees her data, and her browser never held a token.", de: "Mia sieht ihre Daten, und ihr Browser hat nie ein Token gehalten." },
      outcome: "success",
      end: true,
    });
    return steps;
  },
};

export default flow;
