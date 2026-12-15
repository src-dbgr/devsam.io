// Reference flow. Texts are { en, de }; [[id]] or [[id|shown]] marks a glossary term
// (engine/glossary.js or flow.glossary) that gets a popup. step.fields explains the
// values of a message one by one.

import { createPkce, randomString } from "../engine/crypto";
import { WORLD, nowSeconds } from "../engine/world";
import { idToken, userAccessToken, opaqueRefreshToken, authorizationCode } from "../engine/tokens";
import { urlWithParams, formBody, request, response, json, short, enc } from "../engine/http";

const { spa, api, users } = WORLD;
const SCOPES = `${api.appIdUri}/${api.scope} openid profile offline_access`;

const ID_TOKEN_NOTES = {
  aud: { en: "The SPA's client ID. An ID token is always for the app that signed the user in, never for an API.", de: "Die Client-ID der SPA. Ein ID-Token ist immer für die App bestimmt, bei der man sich angemeldet hat, nie für eine API." },
  sub: { en: "Mia's ID as seen by this app only (pairwise).", de: "Mias ID, wie nur diese App sie sieht (paarweise)." },
};
const ACCESS_TOKEN_NOTES = {
  aud: { en: "The Expenses API's client ID. The API rejects tokens with any other audience. The SPA treats this token as opaque and just passes it on.", de: "Die Client-ID der Expenses API. Die API lehnt Tokens mit jedem anderen Empfänger ab. Die SPA liest dieses Token nicht, sie reicht es nur weiter." },
  azp: { en: "The SPA's client ID: the app that asked for the token on Mia's behalf.", de: "Die Client-ID der SPA: die App, die das Token in Mias Namen angefordert hat." },
  azpacr: { en: "0: the SPA is a public client and did not authenticate at all. PKCE does not change that: it only ensures that the code is redeemed by whoever started this sign-in.", de: "0: Die SPA ist ein Public Client und hat sich gar nicht ausgewiesen. PKCE ändert daran nichts: Es stellt nur sicher, dass der Code von dem eingelöst wird, der diese Anmeldung gestartet hat." },
  roles: { en: "Present because Mia is in the group sg-expenses-approvers, which an admin assigned to the app role Expenses.Approver. The API bases its decision on this claim.", de: "Vorhanden, weil Mia in der Gruppe sg-expenses-approvers ist, die ein Admin der App-Rolle Expenses.Approver zugewiesen hat. Auf diesen Claim stützt die API ihren Entscheid." },
  scp: { en: "The delegated permission Mia's sign-in granted to the SPA: call the API as Mia.", de: "Die delegierte Berechtigung, die Mias Anmeldung der SPA gegeben hat: die API als Mia aufrufen." },
};

const first = (u) => u.name.split(" ")[0];

const flow = {
  id: "auth-code-pkce",
  title: "Authorization Code + PKCE",
  subtitle: { en: "SPA and API with Entra ID", de: "SPA und API mit Entra ID" },
  tagline: { en: "A person signs in to a web app, and the app calls its API as that person.", de: "Eine Person meldet sich bei einer Web-App an, und die App ruft in ihrem Namen ihre API auf." },
  status: { en: "Recommended", de: "Empfohlen" },

  options: [
    {
      id: "user",
      label: { en: "Who signs in", de: "Wer sich anmeldet" },
      choices: [
        { value: "mia", label: { en: "Mia (member of sg-expenses-approvers)", de: "Mia (Mitglied von sg-expenses-approvers)" } },
        { value: "leo", label: { en: "Leo (not a member)", de: "Leo (kein Mitglied)" } },
      ],
      default: "mia",
      help: { en: "Membership of the [[group|security group]] sg-expenses-approvers grants the [[app-role|app role]] Expenses.Approver, which the API requires.", de: "Die Mitgliedschaft in der [[group|Sicherheitsgruppe]] sg-expenses-approvers gibt die [[app-role|App-Rolle]] Expenses.Approver, die die API verlangt." },
    },
    {
      id: "assignment",
      label: { en: "Assignment required on the app", de: "Zuweisung erforderlich für die App" },
      choices: [
        { value: "off", label: { en: "Off: the API decides", de: "Aus: die API entscheidet" } },
        { value: "on", label: { en: "On: Entra decides at sign-in", de: "Ein: Entra entscheidet bei der Anmeldung" } },
      ],
      default: "off",
      help: { en: "A switch on the SPA's [[enterprise-app|enterprise application]]: when on, only assigned users or groups can sign in at all. The approvers group is assigned there too, so Mia gets in and Leo does not.", de: "Ein Schalter in der [[enterprise-app|Enterprise Application]] der SPA: Ist er ein, können sich nur zugewiesene Personen oder Gruppen überhaupt anmelden. Die Approver-Gruppe ist dort ebenfalls zugewiesen, darum kommt Mia hinein und Leo nicht." },
    },
    {
      id: "attack",
      label: { en: "Attack", de: "Angriff" },
      choices: [
        { value: "off", label: { en: "None", de: "Keiner" } },
        { value: "on", label: { en: "Someone steals the code", de: "Jemand stiehlt den Code" } },
      ],
      default: "off",
    },
  ],

  parties: (o) =>
    o.attack === "on"
      ? ["user", "browser", "spa", "attacker", "entra", "api"]
      : ["user", "browser", "spa", "entra", "api"],

  intro: {
    what: {
      en: "The standard way for a person to sign in to an app and for that app to call an API in their name. The app never sees the password. [[pkce|PKCE]] makes the one-time code that travels through the browser useless to anyone who intercepts it.",
      de: "Der Standardweg, wie sich eine Person bei einer App anmeldet und die App danach in ihrem Namen eine API aufruft. Die App sieht das Passwort nie. [[pkce|PKCE]] macht den Einmal-Code, der durch den Browser reist, für jeden wertlos, der ihn abfängt.",
    },
    when: {
      en: "Every app with a user: [[spa|single-page apps]], mobile and desktop apps, server-rendered web apps. OAuth 2.1 requires PKCE for public clients and recommends it for all others.",
      de: "Jede App mit Benutzer: [[spa|Single-Page-Apps]], Mobile- und Desktop-Apps, serverseitig gerenderte Web-Apps. OAuth 2.1 verlangt PKCE für Public Clients und empfiehlt es für alle anderen.",
    },
    today: {
      en: "\"Sign in with Microsoft\" in nearly every company app connected to Entra ID. The same pattern runs at Google, Okta, Auth0 and Keycloak.",
      de: "\"Mit Microsoft anmelden\" in fast jeder Firmen-App, die an Entra ID hängt. Dasselbe Muster läuft bei Google, Okta, Auth0 und Keycloak.",
    },
    crypto: {
      en: "PKCE uses [[sha256|SHA-256]] (method S256). Tokens are [[jwt|JWTs]] signed with [[rs256|RS256]]; the public keys are published as a [[jwks|JWKS]]. Every connection uses [[tls|TLS]].",
      de: "PKCE nutzt [[sha256|SHA-256]] (Methode S256). Tokens sind [[jwt|JWTs]], signiert mit [[rs256|RS256]]; die öffentlichen Schlüssel sind als [[jwks|JWKS]] veröffentlicht. Jede Verbindung läuft über [[tls|TLS]].",
    },
    libraries: {
      en: "SPA: @azure/msal-browser, @azure/msal-react (vendor-neutral: oidc-client-ts). API: Microsoft.Identity.Web (.NET), Spring Security Resource Server (Java), jose (Node.js).",
      de: "SPA: @azure/msal-browser, @azure/msal-react (herstellerneutral: oidc-client-ts). API: Microsoft.Identity.Web (.NET), Spring Security Resource Server (Java), jose (Node.js).",
    },
  },

  setup: [
    ["Expenses API", { en: "[[app-registration|App registration]]. Offers the [[scope]] api://…/Expenses.ReadWrite, defines the [[app-role|app role]] Expenses.Approver, issues v2.0 tokens (requestedAccessTokenVersion = 2; the default would be v1).", de: "[[app-registration|App-Registrierung]]. Bietet den [[scope|Scope]] api://…/Expenses.ReadWrite an, definiert die [[app-role|App-Rolle]] Expenses.Approver und stellt v2.0-Tokens aus (requestedAccessTokenVersion = 2; Standard wäre v1)." }],
    ["Example Expenses (SPA)", { en: "App registration, platform \"Single-page application\", [[redirect-uri|redirect URI]] https://expenses.example.com/auth/callback, permission Expenses.ReadWrite with admin [[consent]]. No secret: it could not keep one.", de: "App-Registrierung, Plattform \"Single-page application\", [[redirect-uri|Redirect-URI]] https://expenses.example.com/auth/callback, Berechtigung Expenses.ReadWrite mit Admin-[[consent|Consent]]. Kein Geheimnis: Sie könnte keines bewahren." }],
    ["sg-expenses-approvers", { en: "[[group|Security group]], assigned to the app role Expenses.Approver on the API's [[enterprise-app|enterprise application]] (needs Entra ID P1; nested groups do not count). Mia is a member, Leo is not.", de: "[[group|Sicherheitsgruppe]], der App-Rolle Expenses.Approver in der [[enterprise-app|Enterprise Application]] der API zugewiesen (braucht Entra ID P1; verschachtelte Gruppen zählen nicht). Mia ist Mitglied, Leo nicht." }],
    [{ en: "Assignment required", de: "Zuweisung erforderlich" }, { en: "Optional switch on the SPA's enterprise application. When on, only assigned users or groups can sign in at all; here sg-expenses-approvers is assigned to the SPA as well.", de: "Optionaler Schalter in der Enterprise Application der SPA. Ist er ein, können sich nur zugewiesene Personen oder Gruppen überhaupt anmelden; hier ist sg-expenses-approvers auch der SPA zugewiesen." }],
  ],

  phases: [
    {
      id: "signin",
      title: { en: "Sign in", de: "Anmelden" },
      checkpoint: {
        have: { en: "Entra knows who is at the keyboard. The app still knows nothing about it.", de: "Entra weiss, wer an der Tastatur sitzt. Die App weiss davon noch nichts." },
        secured: [{ en: "The app never saw the password: the user typed it at Entra, not into the app.", de: "Die App hat das Passwort nie gesehen: Die Benutzerin hat es bei Entra eingegeben, nicht in der App." }],
        missing: { en: "The app needs proof of the sign-in, and a token for the API.", de: "Die App braucht einen Nachweis der Anmeldung und ein Token für die API." },
      },
    },
    {
      id: "tokens",
      title: { en: "Get tokens", de: "Tokens holen" },
      checkpoint: {
        have: { en: "The SPA knows who signed in and holds an access token for the API.", de: "Die SPA weiss, wer sich angemeldet hat, und hält ein Access Token für die API." },
        secured: [
          { en: "An intercepted code is useless ([[pkce|PKCE]]).", de: "Ein abgefangener Code ist wertlos ([[pkce|PKCE]])." },
          { en: "The response belongs to the SPA's own request ([[state]]).", de: "Die Antwort gehört zur eigenen Anfrage der SPA ([[state]])." },
          { en: "The ID token comes from this sign-in ([[nonce]]) and is signed by Entra.", de: "Das ID-Token stammt aus dieser Anmeldung ([[nonce]]) und ist von Entra signiert." },
        ],
        missing: { en: "The API has not seen anything yet.", de: "Die API hat noch nichts gesehen." },
      },
    },
    {
      id: "call",
      title: { en: "Call the API", de: "API aufrufen" },
      checkpoint: {
        have: { en: "The API holds a token it has checked.", de: "Die API hält ein Token, das sie geprüft hat." },
        secured: [{ en: "The token is genuine, unchanged, unexpired and issued for this API. A token for another app would be rejected ([[audience|aud]]).", de: "Das Token ist echt, unverändert, nicht abgelaufen und für diese API ausgestellt. Ein Token für eine andere App würde abgelehnt ([[audience|aud]])." }],
        missing: { en: "Being signed in is not the same as being allowed: the API still has to decide.", de: "Angemeldet sein heisst noch nicht berechtigt sein: Die API muss noch entscheiden." },
      },
    },
    {
      id: "decide",
      title: { en: "Decide", de: "Entscheiden" },
      checkpoint: {
        have: { en: "A decision based on a role managed centrally in Entra.", de: "Ein Entscheid aufgrund einer Rolle, die zentral in Entra verwaltet wird." },
        secured: [{ en: "Only members of the approvers group get in. Access is managed in Entra, not in the app.", de: "Nur Mitglieder der Approver-Gruppe kommen hinein. Der Zugriff wird in Entra verwaltet, nicht in der App." }],
        missing: "",
      },
    },
  ],

  checklist: [
    { id: "pw", label: { en: "The app never sees the password", de: "Die App sieht das Passwort nie" } },
    { id: "authn", label: { en: "Entra has verified who the user is", de: "Entra hat geprüft, wer die Person ist" } },
    { id: "state", label: { en: "The response belongs to the app's own request", de: "Die Antwort gehört zur eigenen Anfrage der App" } },
    { id: "pkce", label: { en: "A stolen code is useless", de: "Ein gestohlener Code ist wertlos" } },
    { id: "idtoken", label: { en: "The app knows who signed in", de: "Die App weiss, wer sich angemeldet hat" } },
    { id: "valid", label: { en: "The API only accepts genuine tokens meant for it", de: "Die API akzeptiert nur echte Tokens, die für sie bestimmt sind" } },
    { id: "role", label: { en: "Only approvers get access", de: "Nur Approver erhalten Zugriff" } },
  ],

  summary: {
    achieved: { en: "Mia is signed in without giving the app her password. The SPA knows who she is, and the API knows who she is and what she may do.", de: "Mia ist angemeldet, ohne der App ihr Passwort zu geben. Die SPA weiss, wer sie ist, und die API weiss, wer sie ist und was sie darf." },
    protects: [
      { en: "Stolen authorization codes ([[pkce|PKCE]])", de: "Gestohlene Authorization Codes ([[pkce|PKCE]])" },
      { en: "Forged sign-in responses, [[csrf|CSRF]] ([[state]])", de: "Gefälschte Anmeldeantworten, [[csrf|CSRF]] ([[state]])" },
      { en: "Replayed ID tokens ([[nonce]])", de: "Wiederverwendete ID-Tokens ([[nonce]])" },
      { en: "Forged or altered tokens ([[signature]])", de: "Gefälschte oder veränderte Tokens ([[signature|Signatur]])" },
      { en: "Tokens meant for another app ([[audience|aud]])", de: "Tokens für eine andere App ([[audience|aud]])" },
    ],
    doesNot: { en: "Malicious script inside the SPA itself ([[xss|XSS]]) can read tokens held in the browser. The Backend for Frontend pattern moves them out of the browser.", de: "Bösartiges Script in der SPA selbst ([[xss|XSS]]) kann Tokens im Browser lesen. Das Muster Backend for Frontend holt sie aus dem Browser heraus." },
  },

  async build(ctx, o) {
    const user = users[o.user] || users.mia;
    const name = first(user);
    const assignmentOn = o.assignment === "on";
    const blockedAtSignIn = assignmentOn && !user.inGroup;
    const now = nowSeconds();
    const pkce = await createPkce();
    const state = randomString(16);
    const nonce = randomString(16);
    const code = authorizationCode();
    const key = ctx.keys.entra;
    const id = await idToken(key, { user, nonce, now });
    const at = await userAccessToken(key, { user, now });
    const rt = opaqueRefreshToken();
    const tokenUrl = `/${WORLD.tenantId}/oauth2/v2.0/token`;

    const steps = [];
    const add = (s) => steps.push(s);

    add({
      phase: "signin",
      from: "user",
      to: "browser",
      kind: "user",
      label: { en: "opens expenses.example.com", de: "öffnet expenses.example.com" },
      title: { en: `${name} types the app's address into the browser.`, de: `${name} tippt die Adresse der App in den Browser.` },
      detail: {
        en: "Nobody is signed in yet. The browser is the go-between for everything that follows: it carries the user back and forth between the app and Entra ID.",
        de: "Noch ist niemand angemeldet. Der Browser ist bei allem Folgenden der Vermittler: Er trägt die Person zwischen App und Entra ID hin und her.",
      },
      achieved: { en: "Starting point: someone wants to use the app, and nobody knows who yet.", de: "Ausgangslage: Jemand will die App nutzen, und noch weiss niemand, wer." },
      terms: ["resource-owner", "user-agent"],
    });
    add({
      phase: "signin",
      from: "browser",
      to: "spa",
      kind: "request",
      channel: "back",
      label: "GET /",
      carries: "HTML + JavaScript",
      title: { en: "The browser loads the single-page app.", de: "Der Browser lädt die Single-Page-App." },
      detail: {
        en: "The [[spa|SPA]] is JavaScript running in the browser. MSAL, Microsoft's sign-in library, looks for a stored account and finds none.",
        de: "Die [[spa|SPA]] ist JavaScript, das im Browser läuft. MSAL, die Anmelde-Bibliothek von Microsoft, sucht ein gespeichertes Konto und findet keines.",
      },
      wire: request({ url: "/", host: "expenses.example.com", headers: { Accept: "text/html" } }),
      reaction: { en: "The SPA starts and decides that the user must sign in.", de: "Die SPA startet und stellt fest, dass sich die Person anmelden muss." },
      achieved: { en: "The app runs, but it does not know who is using it.", de: "Die App läuft, weiss aber nicht, wer sie benutzt." },
      terms: ["spa", "public-client"],
    });
    add({
      phase: "signin",
      from: "spa",
      to: "spa",
      kind: "internal",
      label: { en: "create PKCE, state, nonce", de: "PKCE, state, nonce erzeugen" },
      holds: { spa: ["code_verifier", "state", "nonce"] },
      title: { en: "Before sending the user away, the SPA invents a secret and two random values.", de: "Bevor die SPA die Person wegschickt, erfindet sie ein Geheimnis und zwei Zufallswerte." },
      detail: {
        en: "Think of the [[code-verifier|code_verifier]] as a password the SPA makes up for this one sign-in. It keeps it to itself. It only hands out the [[hash]] of it, the [[code-challenge|code_challenge]]: a fingerprint from which the secret cannot be worked out. When the SPA later redeems the code, it shows the secret itself, and Entra checks it against the fingerprint. Anyone who steals the code along the way lacks the secret. [[state]] and [[nonce]] are two more random values the SPA will expect back later, to recognise its own answers.",
        de: "Der [[code-verifier|code_verifier]] ist wie ein Passwort, das sich die SPA für genau diese Anmeldung ausdenkt. Sie behält es für sich. Weitergeben wird sie nur dessen [[hash|Hash]], die [[code-challenge|code_challenge]]: einen Fingerabdruck, aus dem sich das Geheimnis nicht zurückrechnen lässt. Wenn die SPA später den Code einlöst, zeigt sie das Geheimnis selbst, und Entra prüft es gegen den Fingerabdruck. Wer den Code unterwegs stiehlt, hat das Geheimnis nicht. [[state]] und [[nonce]] sind zwei weitere Zufallswerte, die die SPA später zurückerwartet, um ihre eigenen Antworten zu erkennen.",
      },
      widget: "pkce",
      wire: json({ code_verifier: pkce.verifier, code_challenge: pkce.challenge, code_challenge_method: "S256", state, nonce }),
      wireNote: { en: "Kept in the browser's [[session-storage|sessionStorage]]. Generated in your browser just now.", de: "Im [[session-storage|sessionStorage]] des Browsers abgelegt. Eben in deinem Browser erzeugt." },
      fields: [
        { name: "code_verifier", text: { en: "The secret: 43 random characters. Stays in the SPA until the code is redeemed and never travels before that.", de: "Das Geheimnis: 43 zufällige Zeichen. Bleibt in der SPA, bis der Code eingelöst wird, und reist vorher nie mit." } },
        { name: "code_challenge", text: { en: "SHA-256 fingerprint of the verifier, written as [[base64url]]. Goes to Entra in the next step, openly.", de: "SHA-256-Fingerabdruck des Verifiers, als [[base64url]] geschrieben. Geht im nächsten Schritt offen an Entra." } },
        { name: "code_challenge_method", text: { en: "Tells Entra how the fingerprint was made: S256 = SHA-256. (\"plain\" would send the secret itself, which nobody should use.)", de: "Sagt Entra, wie der Fingerabdruck entstand: S256 = SHA-256. (\"plain\" würde das Geheimnis selbst schicken, was niemand verwenden sollte.)" } },
        { name: "state", text: { en: "Random value. Entra sends it back unchanged with the code; if it differs, the answer is not for this SPA ([[csrf|CSRF]] protection).", de: "Zufallswert. Entra schickt ihn mit dem Code unverändert zurück; weicht er ab, ist die Antwort nicht für diese SPA ([[csrf|CSRF]]-Schutz)." } },
        { name: "nonce", text: { en: "Random value. Entra writes it into the ID token; the SPA checks it there, so an old ID token cannot be slipped in.", de: "Zufallswert. Entra schreibt ihn ins ID-Token; die SPA prüft ihn dort, damit kein altes ID-Token untergeschoben werden kann." } },
      ],
      achieved: { en: "The SPA holds a secret only it knows. Entra will only ever see its fingerprint until the code is redeemed.", de: "Die SPA hält ein Geheimnis, das nur sie kennt. Entra sieht bis zum Einlösen des Codes nur den Fingerabdruck." },
      terms: ["pkce", "hash", "state", "nonce"],
      pkce,
    });
    add({
      phase: "signin",
      from: "spa",
      to: "entra",
      via: "browser",
      kind: "request",
      channel: "front",
      label: { en: "redirect to /authorize", de: "Redirect zu /authorize" },
      holds: { entra: ["code_challenge"], browser: [{ en: "URL with challenge", de: "URL mit Challenge" }] },
      carries: "client_id, scope, code_challenge",
      title: { en: "The SPA sends the browser to Entra ID with its request.", de: "Die SPA schickt den Browser mit ihrer Anfrage zu Entra ID." },
      detail: {
        en: "This is a [[redirect]]: everything is in the URL, so the browser, its history and extensions can see it ([[front-channel|front channel]]). That is why it contains nothing secret: the challenge is only a fingerprint.",
        de: "Das ist ein [[redirect|Redirect]]: Alles steht in der URL, also sehen es der Browser, sein Verlauf und Erweiterungen ([[front-channel|Front Channel]]). Darum enthält sie nichts Geheimes: Die Challenge ist nur ein Fingerabdruck.",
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
        }),
        host: "login.microsoftonline.com",
      }),
      wireNote: { en: "Line breaks added for readability. %3A, %2F and %20 are URL encoding for :, / and space.", de: "Zeilenumbrüche zur Lesbarkeit eingefügt. %3A, %2F und %20 sind die URL-Codierung für :, / und Leerzeichen." },
      fields: [
        { name: "/8f2c…/oauth2/v2.0/authorize", text: { en: "Entra's sign-in address for this [[tenant]] (the GUID is the tenant ID).", de: "Die Anmeldeadresse von Entra für diesen [[tenant|Tenant]] (die GUID ist die Tenant-ID)." } },
        { name: "client_id", text: { en: "Which app is asking: the SPA's [[client-id|client ID]].", de: "Welche App fragt: die [[client-id|Client-ID]] der SPA." } },
        { name: "response_type=code", text: { en: "\"Give me an [[authorization-code|authorization code]]\", not a token.", de: "\"Gib mir einen [[authorization-code|Authorization Code]]\", kein Token." } },
        { name: "redirect_uri", text: { en: "Where to send the browser back. Must exactly match a registered [[redirect-uri|redirect URI]].", de: "Wohin der Browser zurückgeschickt wird. Muss exakt einer registrierten [[redirect-uri|Redirect-URI]] entsprechen." } },
        { name: "scope", text: { en: "The permissions requested: call the Expenses API, plus openid (sign-in), profile (name) and offline_access (a refresh token). See [[scope]].", de: "Die verlangten Berechtigungen: die Expenses API aufrufen, dazu openid (Anmeldung), profile (Name) und offline_access (ein Refresh Token). Siehe [[scope|Scope]]." } },
        { name: "response_mode=fragment", text: { en: "Return the code after a # in the URL. Browsers never send that part to a server, so it stays out of server logs.", de: "Den Code nach einem # in der URL zurückgeben. Diesen Teil schicken Browser nie an einen Server, so landet er nicht in Server-Logs." } },
        { name: "state, nonce", text: { en: "The random values from step 3.", de: "Die Zufallswerte aus Schritt 3." } },
        { name: "code_challenge, code_challenge_method", text: { en: "The PKCE fingerprint and how it was made. Entra stores it for the check when the code is redeemed.", de: "Der PKCE-Fingerabdruck und wie er entstand. Entra speichert ihn für die Prüfung beim Einlösen des Codes." } },
      ],
      reaction: {
        en: "Entra checks that the client is known, the redirect URI is registered exactly and the scopes exist. A wrong redirect URI ends here with [[aadsts|AADSTS50011]] (redirect URI mismatch). Entra stores the challenge.",
        de: "Entra prüft, ob der Client bekannt ist, die Redirect-URI exakt registriert ist und die Scopes existieren. Eine falsche Redirect-URI endet hier mit [[aadsts|AADSTS50011]] (Redirect-URI passt nicht). Entra speichert die Challenge.",
      },
      achieved: { en: "Entra knows which app wants which permissions for whoever signs in, and remembers the fingerprint of the secret.", de: "Entra weiss, welche App für wen welche Berechtigungen will, und merkt sich den Fingerabdruck des Geheimnisses." },
      terms: ["authorization-server", "idp", "scope", "redirect-uri", "oidc", "front-channel"],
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
        en: "The page belongs to login.microsoftonline.com, not to the app. If the user already has a session there from an earlier sign-in, this step is skipped: that is [[sso|single sign-on]].",
        de: "Die Seite gehört zu login.microsoftonline.com, nicht zur App. Hat die Person dort schon eine Sitzung von einer früheren Anmeldung, entfällt dieser Schritt: Das ist [[sso|Single Sign-on]].",
      },
      wire: response({ status: "200 OK", headers: { "Content-Type": "text/html" }, body: "<!-- Entra ID sign-in page: email, then password or passkey -->" }),
      achieved: { en: "The user is talking to Entra directly.", de: "Die Person spricht direkt mit Entra." },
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
      title: { en: `${name} proves their identity to Entra, not to the app.`, de: `${name} weist sich bei Entra aus, nicht bei der App.` },
      detail: {
        en: "Password, passkey or authenticator app, as Entra's rules demand. [[conditional-access|Conditional Access]] can require [[mfa|MFA]], a managed device or a trusted location at this point.",
        de: "Passwort, Passkey oder Authenticator-App, wie es die Regeln von Entra verlangen. [[conditional-access|Conditional Access]] kann hier [[mfa|MFA]], ein verwaltetes Gerät oder einen vertrauenswürdigen Ort verlangen.",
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
      label: blockedAtSignIn ? { en: "not assigned: stop", de: "nicht zugewiesen: Stopp" } : { en: "check user and assignment", de: "Person und Zuweisung prüfen" },
      holds: { entra: [{ en: `session: ${name}`, de: `Sitzung: ${name}` }] },
      title: blockedAtSignIn
        ? { en: "Entra finds that Leo is not assigned to the app and stops here.", de: "Entra stellt fest, dass Leo der App nicht zugewiesen ist, und bricht hier ab." }
        : { en: "Entra checks the credentials, the consent and, if required, the assignment.", de: "Entra prüft die Anmeldedaten, den Consent und, falls verlangt, die Zuweisung." },
      detail: assignmentOn
        ? { en: "\"Assignment required\" is on: Entra checks whether the user is assigned to the app, directly or through a group. Leo is not.", de: "\"Zuweisung erforderlich\" ist ein: Entra prüft, ob die Person der App zugewiesen ist, direkt oder über eine Gruppe. Leo ist es nicht." }
        : { en: "\"Assignment required\" is off: anyone in the tenant may sign in. Whether they may do anything is left to the API.", de: "\"Zuweisung erforderlich\" ist aus: Jede Person im Tenant darf sich anmelden. Ob sie etwas tun darf, entscheidet die API." },
      reaction: blockedAtSignIn ? { en: "Entra will show an error instead of issuing a code.", de: "Entra zeigt einen Fehler, statt einen Code auszustellen." } : { en: "Entra will issue a code.", de: "Entra stellt einen Code aus." },
      achieved: blockedAtSignIn ? { en: "Leo is authenticated, but not allowed to use the app.", de: "Leo ist angemeldet, darf die App aber nicht nutzen." } : { en: "Entra has verified who the user is and that the app may act for them.", de: "Entra hat geprüft, wer die Person ist und dass die App für sie handeln darf." },
      terms: ["consent", "enterprise-app"],
      secures: ["authn"],
      outcome: blockedAtSignIn ? "error" : undefined,
    });

    if (blockedAtSignIn) {
      add({
        phase: "signin",
        from: "entra",
        to: "user",
        via: "browser",
        kind: "response",
        channel: "front",
        label: { en: "error AADSTS50105", de: "Fehler AADSTS50105" },
        title: { en: "Leo sees an error page from Entra. The app never receives a code.", de: "Leo sieht eine Fehlerseite von Entra. Die App erhält nie einen Code." },
        detail: { en: "[[aadsts|AADSTS50105]] means: the signed-in user is not assigned to a role for this application. The app does not even learn that Leo tried.", de: "[[aadsts|AADSTS50105]] bedeutet: Die angemeldete Person ist keiner Rolle dieser App zugewiesen. Die App erfährt nicht einmal, dass Leo es versucht hat." },
        wire: response({ status: "200 OK", headers: { "Content-Type": "text/html" }, body: "AADSTS50105: Your administrator has configured the application Example Expenses to block users unless they are specifically granted ('assigned') access to the application." }),
        achieved: { en: "Access was refused centrally, before the app was involved.", de: "Der Zugriff wurde zentral verweigert, bevor die App beteiligt war." },
        terms: ["aadsts"],
        outcome: "error",
        end: true,
      });
      return steps;
    }

    add({
      phase: "tokens",
      from: "entra",
      to: "spa",
      via: "browser",
      kind: "response",
      channel: "front",
      label: { en: "redirect with code", de: "Redirect mit Code" },
      holds: { spa: ["code"], browser: [{ en: "URL with code", de: "URL mit Code" }] },
      carries: "code, state",
      title: { en: "Entra sends the browser back to the app with a one-time code.", de: "Entra schickt den Browser mit einem Einmal-Code zur App zurück." },
      detail: {
        en: "The code travels through the browser, so it may leak: browser history, an extension, a malicious app on a phone that claims the redirect. That is acceptable only because the code is short-lived (about a minute at Entra), works once and is useless without the PKCE secret.",
        de: "Der Code reist durch den Browser, er kann also durchsickern: Verlauf, eine Erweiterung, eine bösartige App auf dem Handy, die den Redirect abfängt. Das ist nur vertretbar, weil der Code kurzlebig ist (bei Entra etwa eine Minute), nur einmal funktioniert und ohne das PKCE-Geheimnis wertlos ist.",
      },
      wire: response({
        status: "302 Found",
        headers: { Location: `${spa.redirectUri}#code=${short(code, 40)}&state=${state}&session_state=${randomString(8)}` },
      }),
      fields: [
        { name: "302 Found + Location", text: { en: "A [[redirect]]: \"browser, load this address next\".", de: "Ein [[redirect|Redirect]]: \"Browser, lade als Nächstes diese Adresse\"." } },
        { name: "#code=…", text: { en: "The [[authorization-code|authorization code]], after the # so it never reaches a server log.", de: "Der [[authorization-code|Authorization Code]], nach dem #, damit er nie in einem Server-Log landet." } },
        { name: "state", text: { en: "Must be exactly the value from step 3.", de: "Muss exakt der Wert aus Schritt 3 sein." } },
        { name: "session_state", text: { en: "Identifies the sign-in session at Entra, for sign-out. The SPA does not need to check it.", de: "Kennzeichnet die Anmeldesitzung bei Entra, für die Abmeldung. Die SPA muss ihn nicht prüfen." } },
      ],
      reaction: { en: "The SPA compares state with the value it stored. A mismatch would mean the answer belongs to someone else's request.", de: "Die SPA vergleicht state mit dem gespeicherten Wert. Eine Abweichung hiesse, dass die Antwort zur Anfrage eines anderen gehört." },
      achieved: { en: "The SPA holds a voucher and knows the answer belongs to its own request.", de: "Die SPA hält einen Gutschein und weiss, dass die Antwort zu ihrer eigenen Anfrage gehört." },
      terms: ["authorization-code", "redirect"],
      secures: ["state"],
      tokens: [{ label: "Authorization code", kind: "opaque", value: code, note: { en: "Opaque to the app. Valid for about a minute, once.", de: "Für die App undurchsichtig. Etwa eine Minute gültig, einmal." } }],
    });

    if (o.attack === "on") {
      add({
        phase: "tokens",
        from: "browser",
        to: "attacker",
        kind: "request",
        channel: "front",
        label: { en: "code leaks", de: "Code sickert durch" },
        holds: { attacker: ["code"] },
        carries: "code",
        title: { en: "A malicious browser extension copies the code from the address bar.", de: "Eine bösartige Browser-Erweiterung kopiert den Code aus der Adresszeile." },
        detail: { en: "Front-channel data can leak. The attacker now has a valid, unused code, but not the code_verifier, which never left the SPA.", de: "Daten im Front Channel können durchsickern. Der Angreifer hat jetzt einen gültigen, unbenutzten Code, aber nicht den code_verifier, der die SPA nie verlassen hat." },
        achieved: { en: "The attacker holds the code.", de: "Der Angreifer hält den Code." },
        outcome: "error",
      });
      add({
        phase: "tokens",
        from: "attacker",
        to: "entra",
        kind: "request",
        channel: "back",
        label: { en: "POST /token without verifier", de: "POST /token ohne Verifier" },
        carries: "code",
        title: { en: "The attacker tries to redeem the code.", de: "Der Angreifer versucht, den Code einzulösen." },
        detail: { en: "Without the verifier the attacker can only guess. Entra hashes whatever it gets and compares it with the stored challenge.", de: "Ohne den Verifier kann der Angreifer nur raten. Entra hasht, was es bekommt, und vergleicht es mit der gespeicherten Challenge." },
        wire: request({
          method: "POST",
          url: tokenUrl,
          host: "login.microsoftonline.com",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: formBody({ client_id: spa.clientId, grant_type: "authorization_code", code: short(code, 40), redirect_uri: enc(spa.redirectUri), code_verifier: randomString(32) }),
        }),
        achieved: { en: "The attempt reaches Entra.", de: "Der Versuch erreicht Entra." },
      });
      add({
        phase: "tokens",
        from: "entra",
        to: "attacker",
        kind: "response",
        channel: "back",
        label: "400 invalid_grant",
        title: { en: "Entra refuses: the hash of the attacker's guess does not match the challenge.", de: "Entra lehnt ab: Der Hash der Vermutung des Angreifers passt nicht zur Challenge." },
        detail: { en: "This is exactly what PKCE is for. Before PKCE, the stolen code alone would have been enough. [[aadsts|AADSTS501481]] says: the verifier does not match the challenge.", de: "Genau dafür gibt es PKCE. Vor PKCE hätte der gestohlene Code allein gereicht. [[aadsts|AADSTS501481]] heisst: Der Verifier passt nicht zur Challenge." },
        wire: response({
          status: "400 Bad Request",
          headers: { "Content-Type": "application/json" },
          body: json({ error: "invalid_grant", error_description: "AADSTS501481: The Code_Verifier does not match the code_challenge supplied in the authorization request." }),
        }),
        achieved: { en: "The stolen code is worthless.", de: "Der gestohlene Code ist wertlos." },
        outcome: "error",
      });
    }

    add({
      phase: "tokens",
      from: "spa",
      to: "entra",
      kind: "request",
      channel: "back",
      label: "POST /token",
      carries: "code + code_verifier",
      title: { en: "The SPA redeems the code directly at Entra's token endpoint and reveals the secret.", de: "Die SPA löst den Code direkt am Token-Endpunkt von Entra ein und verrät das Geheimnis." },
      detail: {
        en: "A direct HTTPS request from the browser ([[back-channel|back channel]], allowed by [[cors|CORS]]), not a redirect. There is no client secret: a public client cannot keep one. The code_verifier proves this is the same app that started the sign-in.",
        de: "Eine direkte HTTPS-Anfrage aus dem Browser ([[back-channel|Back Channel]], erlaubt durch [[cors|CORS]]), kein Redirect. Es gibt kein Client Secret: Ein Public Client kann keines bewahren. Der code_verifier beweist, dass es dieselbe App ist, die die Anmeldung gestartet hat.",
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
      wireNote: { en: "Line breaks added for readability.", de: "Zeilenumbrüche zur Lesbarkeit eingefügt." },
      fields: [
        { name: "grant_type=authorization_code", text: { en: "\"I am redeeming an authorization code.\"", de: "\"Ich löse einen Authorization Code ein.\"" } },
        { name: "code", text: { en: "The voucher Entra just sent back.", de: "Der Gutschein, den Entra eben zurückgeschickt hat." } },
        { name: "redirect_uri", text: { en: "Must be the same as in step 4, or Entra refuses.", de: "Muss dieselbe wie in Schritt 4 sein, sonst lehnt Entra ab." } },
        { name: "code_verifier", text: { en: "Now, for the first time, the secret itself. Entra hashes it and compares.", de: "Jetzt zum ersten Mal das Geheimnis selbst. Entra hasht es und vergleicht." } },
        { name: "Origin", text: { en: "Set by the browser. For a SPA redirect URI, Entra expects it and then refuses any client secret.", de: "Vom Browser gesetzt. Bei einer SPA-Redirect-URI erwartet Entra ihn und lehnt dann jedes Client Secret ab." } },
      ],
      achieved: { en: "Entra receives the code together with the secret behind the fingerprint.", de: "Entra erhält den Code zusammen mit dem Geheimnis hinter dem Fingerabdruck." },
      terms: ["token-endpoint", "back-channel", "cors"],
    });
    add({
      phase: "tokens",
      from: "entra",
      to: "entra",
      kind: "internal",
      label: "SHA-256(verifier) = challenge?",
      title: { en: "Entra hashes the verifier and compares it with the challenge it stored at the start.", de: "Entra hasht den Verifier und vergleicht ihn mit der Challenge, die es zu Beginn gespeichert hat." },
      detail: {
        en: "It also checks that the code is unused and unexpired and that client_id and redirect_uri match the original request. Any mismatch ends the flow with invalid_grant.",
        de: "Ausserdem prüft es, ob der Code unbenutzt und nicht abgelaufen ist und ob client_id und redirect_uri zur ursprünglichen Anfrage passen. Jede Abweichung beendet den Ablauf mit invalid_grant.",
      },
      widget: "pkce-verify",
      pkce,
      achieved: { en: "Entra knows the redeemer is the app that started the sign-in.", de: "Entra weiss, dass die einlösende App dieselbe ist, die die Anmeldung gestartet hat." },
      terms: ["sha256"],
      secures: ["pkce"],
    });
    add({
      phase: "tokens",
      from: "entra",
      to: "spa",
      kind: "response",
      channel: "back",
      label: { en: "200: three tokens", de: "200: drei Tokens" },
      holds: { spa: ["ID token", "access token", "refresh token"] },
      carries: "id_token, access_token, refresh_token",
      title: { en: "Entra returns three tokens, each with its own job.", de: "Entra gibt drei Tokens zurück, jedes mit eigener Aufgabe." },
      detail: {
        en: "[[id-token|ID token]]: who signed in, for the SPA. [[access-token|Access token]]: the key card, for the API. [[refresh-token|Refresh token]]: to get new access tokens later without asking Mia again. Entra picks a random access token lifetime between 60 and 90 minutes.",
        de: "[[id-token|ID-Token]]: wer sich angemeldet hat, für die SPA. [[access-token|Access Token]]: die Zutrittskarte, für die API. [[refresh-token|Refresh Token]]: um später neue Access Tokens zu holen, ohne Mia erneut zu fragen. Entra wählt für das Access Token eine zufällige Laufzeit zwischen 60 und 90 Minuten.",
      },
      wire: response({
        status: "200 OK",
        headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": spa.origin },
        body: json({
          token_type: "Bearer",
          scope: `${api.appIdUri}/${api.scope} openid profile`,
          expires_in: at.expiresIn,
          ext_expires_in: at.expiresIn,
          access_token: short(at.token, 32),
          refresh_token: short(rt, 32),
          id_token: short(id, 32),
          client_info: "eyJ1aWQiOiIzZDdlMWE5Yy…",
        }),
      }),
      wireNote: { en: "Tokens shortened here; open them in full below.", de: "Tokens hier gekürzt; unten vollständig." },
      fields: [
        { name: "token_type=Bearer", text: { en: "Use the access token as a [[bearer|bearer token]].", de: "Das Access Token als [[bearer|Bearer Token]] verwenden." } },
        { name: "expires_in", text: { en: "Seconds until the access token expires.", de: "Sekunden, bis das Access Token abläuft." } },
        { name: "client_info", text: { en: "MSAL-specific: the account's IDs, for MSAL's cache. Not part of the standard.", de: "MSAL-spezifisch: die IDs des Kontos, für den Cache von MSAL. Nicht Teil des Standards." } },
      ],
      achieved: { en: "The SPA holds an ID token, an access token and a refresh token.", de: "Die SPA hält ein ID-Token, ein Access Token und ein Refresh Token." },
      terms: ["id-token", "access-token", "refresh-token", "jwt"],
      tokens: [
        { label: { en: "ID token", de: "ID-Token" }, kind: "jwt", value: id, audience: { en: "for the SPA", de: "für die SPA" }, notes: ID_TOKEN_NOTES },
        { label: "Access token", kind: "jwt", value: at.token, audience: { en: "for the Expenses API", de: "für die Expenses API" }, notes: ACCESS_TOKEN_NOTES },
        { label: "Refresh token", kind: "opaque", value: rt, note: { en: "Encrypted by Microsoft and opaque to the app. Never parse it. In a SPA it lives 24 hours at most.", de: "Von Microsoft verschlüsselt und für die App undurchsichtig. Nie auswerten. In einer SPA lebt es höchstens 24 Stunden." } },
      ],
    });
    add({
      phase: "tokens",
      from: "spa",
      to: "spa",
      kind: "internal",
      label: { en: "validate ID token", de: "ID-Token prüfen" },
      holds: { spa: [{ en: `signed in: ${name}`, de: `angemeldet: ${name}` }] },
      title: { en: `The SPA checks the ID token and greets ${name}.`, de: `Die SPA prüft das ID-Token und begrüsst ${name}.` },
      detail: {
        en: "MSAL checks the [[signature]], the [[issuer]] (this tenant), that the [[audience]] is the SPA's own client ID, that the token has not expired, and that nonce matches the value from step 3. Then the app can show the user's name.",
        de: "MSAL prüft die [[signature|Signatur]], den [[issuer|Aussteller]] (diesen Tenant), ob der [[audience|Empfänger]] die eigene Client-ID der SPA ist, ob das Token nicht abgelaufen ist und ob nonce zum Wert aus Schritt 3 passt. Dann kann die App den Namen anzeigen.",
      },
      widget: "verify",
      verifyToken: id,
      tokens: [{ label: { en: "ID token", de: "ID-Token" }, kind: "jwt", value: id, audience: { en: "for the SPA", de: "für die SPA" }, notes: ID_TOKEN_NOTES, highlight: ["iss", "aud", "exp", "nonce", "oid"] }],
      achieved: { en: "The SPA knows reliably who signed in: signed by Entra, for this app, from this sign-in.", de: "Die SPA weiss verlässlich, wer sich angemeldet hat: von Entra signiert, für diese App, aus dieser Anmeldung." },
      terms: ["claim", "issuer", "audience", "signature"],
      secures: ["idtoken"],
    });
    add({
      phase: "call",
      from: "spa",
      to: "api",
      kind: "request",
      channel: "back",
      label: "GET /reports + Bearer",
      holds: { api: ["access token"] },
      carries: "access_token",
      title: { en: "The SPA calls the API and attaches the access token.", de: "Die SPA ruft die API auf und hängt das Access Token an." },
      detail: {
        en: "Only the access token goes to the API, never the ID token. Whoever holds a [[bearer|bearer token]] can use it, which is why it is short-lived.",
        de: "Nur das Access Token geht an die API, nie das ID-Token. Wer ein [[bearer|Bearer Token]] hat, kann es benutzen; darum lebt es kurz.",
      },
      wire: request({ url: "/reports", host: "api.expenses.example.com", headers: { Authorization: `Bearer ${short(at.token, 40)}`, Origin: spa.origin } }),
      achieved: { en: "The API has a request and a token. It trusts neither yet.", de: "Die API hat eine Anfrage und ein Token. Sie vertraut noch keinem von beiden." },
      terms: ["bearer", "resource-server"],
      tokens: [{ label: "Access token", kind: "jwt", value: at.token, audience: { en: "for the Expenses API", de: "für die Expenses API" }, notes: ACCESS_TOKEN_NOTES }],
    });
    add({
      phase: "call",
      from: "api",
      to: "entra",
      kind: "request",
      channel: "back",
      label: "GET /discovery/v2.0/keys",
      title: { en: "The API fetches Entra's public signing keys, once, then keeps them.", de: "Die API holt die öffentlichen Signaturschlüssel von Entra, einmal, und behält sie dann." },
      detail: {
        en: "The token header names its key (kid). The API looks it up in the [[jwks|JWKS]]. It fetches again only when it meets an unknown kid, which happens when Entra replaces its keys ([[key-rotation|key rotation]]).",
        de: "Der Token-Header nennt seinen Schlüssel (kid). Die API sucht ihn in der [[jwks|JWKS]]. Neu holt sie nur, wenn sie einen unbekannten kid sieht, was passiert, wenn Entra seine Schlüssel austauscht ([[key-rotation|Schlüsselrotation]]).",
      },
      wire: request({ url: `/${WORLD.tenantId}/discovery/v2.0/keys`, host: "login.microsoftonline.com" }),
      achieved: { en: "The API asks for the keys it needs to check signatures.", de: "Die API fragt nach den Schlüsseln, die sie zum Prüfen von Signaturen braucht." },
      terms: ["jwks", "key-rotation"],
    });
    add({
      phase: "call",
      from: "entra",
      to: "api",
      kind: "response",
      channel: "back",
      label: "200: JWKS",
      holds: { api: [{ en: "Entra public keys", de: "öffentliche Schlüssel von Entra" }] },
      carries: { en: "public keys", de: "öffentliche Schlüssel" },
      title: { en: "Entra returns its public keys.", de: "Entra gibt seine öffentlichen Schlüssel zurück." },
      detail: {
        en: "Only public keys: anyone may have them (see [[key-pair|key pair]]). With them the API can check every token on its own, without asking Entra about each request.",
        de: "Nur öffentliche Schlüssel: Die darf jeder haben (siehe [[key-pair|Schlüsselpaar]]). Damit kann die API jedes Token selbst prüfen, ohne Entra bei jeder Anfrage zu fragen.",
      },
      widget: "jwks",
      wire: response({ status: "200 OK", headers: { "Content-Type": "application/json" }, body: json({ keys: [{ ...ctx.keys.entra.jwk, n: short(ctx.keys.entra.jwk.n, 40) }] }) }),
      wireNote: { en: "The modulus n is shortened. This key was generated in your browser and signed every token on this page.", de: "Der Modulus n ist gekürzt. Dieser Schlüssel wurde in deinem Browser erzeugt und hat jedes Token auf dieser Seite signiert." },
      achieved: { en: "The API can verify Entra's signatures on its own.", de: "Die API kann die Signaturen von Entra selbst prüfen." },
      terms: ["key-pair"],
    });
    add({
      phase: "call",
      from: "api",
      to: "api",
      kind: "internal",
      label: { en: "validate access token", de: "Access Token prüfen" },
      holds: { api: [{ en: `caller: ${name}`, de: `Aufrufer: ${name}` }] },
      title: { en: "The API validates the token before it trusts a single claim in it.", de: "Die API prüft das Token, bevor sie einem einzigen Claim darin vertraut." },
      detail: {
        en: `Signature with the key named by kid; iss is the Example Corp tenant; aud is the API's own client ID; exp and nbf; scp contains ${api.scope}. Any failure returns [[http-401-403|401]] with WWW-Authenticate: Bearer error="invalid_token".`,
        de: `Signatur mit dem Schlüssel, den kid nennt; iss ist der Example-Corp-Tenant; aud ist die eigene Client-ID der API; exp und nbf; scp enthält ${api.scope}. Jeder Fehler führt zu [[http-401-403|401]] mit WWW-Authenticate: Bearer error="invalid_token".`,
      },
      widget: "verify",
      verifyToken: at.token,
      tokens: [{ label: "Access token", kind: "jwt", value: at.token, audience: { en: "for the Expenses API", de: "für die Expenses API" }, notes: ACCESS_TOKEN_NOTES, highlight: ["iss", "aud", "exp", "nbf", "scp"] }],
      achieved: { en: "The token is genuine and meant for this API. The API knows who the user is.", de: "Das Token ist echt und für diese API bestimmt. Die API weiss, wer die Person ist." },
      terms: ["validation"],
      secures: ["valid"],
    });
    add({
      phase: "decide",
      from: "api",
      to: "api",
      kind: "internal",
      label: user.inGroup ? { en: "roles has Approver: allow", de: "roles enthält Approver: erlauben" } : { en: "no roles: deny", de: "keine roles: ablehnen" },
      title: user.inGroup
        ? { en: "The API finds the role Expenses.Approver in the token and allows the request.", de: "Die API findet die Rolle Expenses.Approver im Token und erlaubt die Anfrage." }
        : { en: "The token has no roles claim: Leo is signed in, but not allowed.", de: "Das Token hat keinen Claim roles: Leo ist angemeldet, aber nicht berechtigt." },
      detail: {
        en: `[[authn-authz|Authentication]] said who it is; now authorization decides what they may do. The API looks for ${api.userRole} in roles and identifies the user by oid + tid, never by name or email, which can change.`,
        de: `Die [[authn-authz|Authentisierung]] hat gesagt, wer es ist; jetzt entscheidet die Autorisierung, was die Person darf. Die API sucht ${api.userRole} in roles und erkennt die Person an oid + tid, nie an Name oder E-Mail, die sich ändern können.`,
      },
      tokens: [{ label: "Access token", kind: "jwt", value: at.token, audience: { en: "for the Expenses API", de: "für die Expenses API" }, notes: ACCESS_TOKEN_NOTES, highlight: user.inGroup ? ["roles", "oid", "tid"] : ["oid", "tid"] }],
      achieved: user.inGroup ? { en: "Mia is allowed, based on a role managed in Entra.", de: "Mia ist berechtigt, aufgrund einer Rolle aus Entra." } : { en: "Leo is refused, although his token is perfectly valid.", de: "Leo wird abgelehnt, obwohl sein Token völlig gültig ist." },
      terms: ["app-role", "authn-authz"],
      secures: ["role"],
      outcome: user.inGroup ? "success" : "error",
    });
    add({
      phase: "decide",
      from: "api",
      to: "spa",
      kind: "response",
      channel: "back",
      label: user.inGroup ? "200 OK" : "403 Forbidden",
      title: user.inGroup ? { en: "The API returns Mia's reports.", de: "Die API liefert Mias Spesenberichte." } : { en: "The API answers 403 Forbidden.", de: "Die API antwortet mit 403 Forbidden." },
      detail: user.inGroup
        ? { en: "From now on every call carries the same access token until it expires. Then the refresh token takes over.", de: "Ab jetzt trägt jeder Aufruf dasselbe Access Token, bis es abläuft. Dann übernimmt das Refresh Token." }
        : { en: "[[http-401-403|401]] would mean \"I don't know who you are\". 403 means \"I know who you are, and you may not\".", de: "[[http-401-403|401]] hiesse \"Ich weiss nicht, wer du bist\". 403 heisst \"Ich weiss, wer du bist, und du darfst nicht\"." },
      wire: user.inGroup
        ? response({ status: "200 OK", headers: { "Content-Type": "application/json" }, body: json([{ id: 4711, title: "Conference travel", amount: 1280, status: "pending" }]) })
        : response({ status: "403 Forbidden", headers: { "Content-Type": "application/json" }, body: json({ error: "forbidden", message: `Role ${api.userRole} required.` }) }),
      achieved: user.inGroup ? { en: "Mia sees her data.", de: "Mia sieht ihre Daten." } : { en: "Leo sees \"no access\".", de: "Leo sieht \"kein Zugriff\"." },
      terms: ["http-401-403"],
      outcome: user.inGroup ? "success" : "error",
      end: true,
    });
    return steps;
  },
};

export default flow;
