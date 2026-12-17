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
  aud: { en: "The [[spa|SPA]]'s client ID. An ID token is always for the app that signed the user in, never for an [[api|API]].", de: "Die Client-ID der [[spa|SPA]]. Ein ID-Token ist immer für die App bestimmt, bei der man sich angemeldet hat, nie für eine [[api|API]]." },
  sub: { en: "Mia's ID as seen by the [[spa|SPA]] only (pairwise).", de: "Mias ID, wie nur die [[spa|SPA]] sie sieht (paarweise)." },
};
const ACCESS_TOKEN_NOTES = {
  aud: { en: "The Expenses API's client ID. The [[api|API]] rejects tokens with any other audience. The [[spa|SPA]] treats this token as opaque and just passes it on.", de: "Die Client-ID der Expenses API. Die [[api|API]] lehnt Tokens mit jedem anderen Empfänger ab. Die [[spa|SPA]] liest dieses Token nicht, sie reicht es nur weiter." },
  azp: { en: "The [[spa|SPA]]'s client ID: the SPA, which asked for the token on Mia's behalf.", de: "Die Client-ID der [[spa|SPA]]: die SPA, die das Token in Mias Namen angefordert hat." },
  azpacr: { en: "0: the [[spa|SPA]] is a public client and did not authenticate at all. [[pkce|PKCE]] does not change that: it only ensures that the code is redeemed by whoever started this sign-in.", de: "0: Die [[spa|SPA]] ist ein Public Client und hat sich gar nicht ausgewiesen. [[pkce|PKCE]] ändert daran nichts: Es stellt nur sicher, dass der Code von dem eingelöst wird, der diese Anmeldung gestartet hat." },
  roles: { en: "Present because Mia is in the group sg-expenses-approvers, which an admin assigned to the app role Expenses.Approver. The [[api|API]] bases its decision on this [[claim|claim]].", de: "Vorhanden, weil Mia in der Gruppe sg-expenses-approvers ist, die ein Admin der App-Rolle Expenses.Approver zugewiesen hat. Auf diesen [[claim|Claim]] stützt die [[api|API]] ihren Entscheid." },
  scp: { en: "The delegated permission Mia's sign-in granted to the [[spa|SPA]]: call the [[api|API]] as Mia.", de: "Die delegierte Berechtigung, die Mias Anmeldung der [[spa|SPA]] gegeben hat: die [[api|API]] als Mia aufrufen." },
};

const first = (u) => u.name.split(" ")[0];

const flow = {
  id: "auth-code-pkce",
  title: "Authorization Code Flow + PKCE",
  subtitle: { en: "SPA and API with Entra ID", de: "SPA und API mit Entra ID" },
  tagline: { en: "A person signs in to a web app, and the app calls its [[api|API]] as that person.", de: "Eine Person meldet sich bei einer Web-App an, und die App ruft in ihrem Namen ihre [[api|API]] auf." },
  status: { en: "Standard", de: "Standard" },

  options: [
    {
      id: "user",
      label: { en: "Who signs in", de: "Wer sich anmeldet" },
      choices: [
        { value: "mia", label: { en: "Mia (member of sg-expenses-approvers)", de: "Mia (Mitglied von sg-expenses-approvers)" } },
        { value: "leo", label: { en: "Leo (not a member)", de: "Leo (kein Mitglied)" } },
      ],
      default: "mia",
      help: { en: "Membership of the [[group|security group]] sg-expenses-approvers grants the [[app-role|app role]] Expenses.Approver, which the [[api|API]] requires.", de: "Die Mitgliedschaft in der [[group|Sicherheitsgruppe]] sg-expenses-approvers gibt die [[app-role|App-Rolle]] Expenses.Approver, die die [[api|API]] verlangt." },
    },
    {
      id: "assignment",
      label: { en: "Assignment required on the SPA", de: "Zuweisung erforderlich für die SPA" },
      choices: [
        { value: "off", label: { en: "Off: the API decides", de: "Aus: die API entscheidet" } },
        { value: "on", label: { en: "On: Entra decides at sign-in", de: "Ein: Entra entscheidet bei der Anmeldung" } },
      ],
      default: "off",
      help: { en: "A switch on the [[spa|SPA]]'s [[enterprise-app|enterprise application]]: when on, only assigned users or groups can sign in at all. The approvers group is assigned there too, so Mia gets in and Leo does not.", de: "Ein Schalter in der [[enterprise-app|Enterprise Application]] der [[spa|SPA]]: Ist er ein, können sich nur zugewiesene Personen oder Gruppen überhaupt anmelden. Die Approver-Gruppe ist dort ebenfalls zugewiesen, darum kommt Mia hinein und Leo nicht." },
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
    names: {
      en: "Authorization Code Grant ([[rfc|RFC]] 6749 §4.1) with [[pkce|PKCE]] ([[rfc|RFC]] 7636); in OpenID Connect the Authorization Code Flow. Microsoft: \"auth code flow with PKCE\".",
      de: "Authorization Code Grant ([[rfc|RFC]] 6749 §4.1) mit [[pkce|PKCE]] ([[rfc|RFC]] 7636); in OpenID Connect der Authorization Code Flow. Microsoft: \"auth code flow with PKCE\".",
    },
    what: {
      en: "The standard way for a person to sign in to an app and for that app to call an [[api|API]] in their name. The app never sees the password. [[pkce|PKCE]] makes the one-time code that travels through the browser useless to anyone who intercepts it.",
      de: "Der Standardweg, wie sich eine Person bei einer App anmeldet und die App danach in ihrem Namen eine [[api|API]] aufruft. Die App sieht das Passwort nie. [[pkce|PKCE]] macht den Einmal-Code, der durch den Browser reist, für jeden wertlos, der ihn abfängt.",
    },
    when: {
      en: "Every app with a user: [[spa|single-page apps]], mobile and desktop apps, server-rendered web apps. The OAuth 2.1 draft requires [[pkce|PKCE]] for every client, with one narrow exception for confidential clients that check the OpenID Connect nonce; [[rfc|RFC]] 9700 already requires it for public clients. Mobile and desktop apps run the same flow in the system browser and receive the code on a loopback address or a claimed https address ([[rfc|RFC]] 8252); at Entra a broker app such as Microsoft Authenticator can take over the sign-in.",
      de: "Jede App mit Benutzer: [[spa|Single-Page-Apps]], Mobile- und Desktop-Apps, serverseitig gerenderte Web-Apps. Der Entwurf von OAuth 2.1 verlangt [[pkce|PKCE]] für jeden Client, mit einer engen Ausnahme für Confidential Clients, die die OpenID-Connect-nonce prüfen; [[rfc|RFC]] 9700 verlangt es bereits für Public Clients. Mobile- und Desktop-Apps führen denselben Ablauf im System-Browser aus und erhalten den Code über eine Loopback-Adresse oder eine registrierte https-Adresse ([[rfc|RFC]] 8252); bei Entra kann eine Broker-App wie Microsoft Authenticator die Anmeldung übernehmen.",
    },
    today: {
      en: "\"Sign in with Microsoft\" in nearly every company app connected to Entra ID. The same pattern runs at Google, Okta, Auth0 and Keycloak.",
      de: "\"Mit Microsoft anmelden\" in fast jeder Firmen-App, die an Entra ID hängt. Dasselbe Muster läuft bei Google, Okta, Auth0 und Keycloak.",
    },
    crypto: {
      en: "[[pkce|PKCE]] uses [[sha256|SHA-256]] (method S256). Tokens are [[jwt|JWTs]] signed with [[rs256|RS256]]; the public keys are published as a [[jwks|JWKS]]. Every connection uses [[tls|TLS]].",
      de: "[[pkce|PKCE]] nutzt [[sha256|SHA-256]] (Methode S256). Tokens sind [[jwt|JWTs]], signiert mit [[rs256|RS256]]; die öffentlichen Schlüssel sind als [[jwks|JWKS]] veröffentlicht. Jede Verbindung läuft über [[tls|TLS]].",
    },
    libraries: {
      en: "[[spa|SPA]]: @azure/msal-browser, @azure/msal-react (vendor-neutral: oidc-client-ts). [[api|API]]: Microsoft.Identity.Web (.NET), Spring Security Resource Server (Java), jose (Node.js).",
      de: "[[spa|SPA]]: @azure/msal-browser, @azure/msal-react (herstellerneutral: oidc-client-ts). [[api|API]]: Microsoft.Identity.Web (.NET), Spring Security Resource Server (Java), jose (Node.js).",
    },
  },

  setup: [
    ["Expenses API", { en: "[[app-registration|App registration]]. Offers the [[scope]] api://…/Expenses.ReadWrite, defines the [[app-role|app role]] Expenses.Approver, issues v2.0 tokens (requestedAccessTokenVersion = 2; the default would be v1).", de: "[[app-registration|App-Registrierung]]. Bietet den [[scope|Scope]] api://…/Expenses.ReadWrite an, definiert die [[app-role|App-Rolle]] Expenses.Approver und stellt v2.0-Tokens aus (requestedAccessTokenVersion = 2; Standard wäre v1)." }],
    ["Example Expenses (SPA)", { en: "App registration, platform \"Single-page application\", [[redirect-uri|redirect URI]] https://expenses.example.com/auth/callback, permission Expenses.ReadWrite with admin [[consent]]. No secret: it could not keep one.", de: "App-Registrierung, Plattform \"Single-page application\", [[redirect-uri|Redirect-URI]] https://expenses.example.com/auth/callback, Berechtigung Expenses.ReadWrite mit Admin-[[consent|Consent]]. Kein Geheimnis: Sie könnte keines bewahren." }],
    ["sg-expenses-approvers", { en: "[[group|Security group]], assigned to the app role Expenses.Approver on the [[api|API]]'s [[enterprise-app|enterprise application]] (needs Entra ID P1; nested groups do not count). Mia is a member, Leo is not.", de: "[[group|Sicherheitsgruppe]], der App-Rolle Expenses.Approver in der [[enterprise-app|Enterprise Application]] der [[api|API]] zugewiesen (braucht Entra ID P1; verschachtelte Gruppen zählen nicht). Mia ist Mitglied, Leo nicht." }],
    [{ en: "Assignment required", de: "Zuweisung erforderlich" }, { en: "Optional switch on the [[spa|SPA]]'s enterprise application. When on, only assigned users or groups can sign in at all; here sg-expenses-approvers is assigned to the SPA as well.", de: "Optionaler Schalter in der Enterprise Application der [[spa|SPA]]. Ist er ein, können sich nur zugewiesene Personen oder Gruppen überhaupt anmelden; hier ist sg-expenses-approvers auch der SPA zugewiesen." }],
  ],

  phases: [
    {
      id: "signin",
      title: { en: "Sign in", de: "Anmelden" },
      checkpoint: {
        have: { en: "Entra knows who is at the keyboard. The expenses app ([[spa|SPA]]) still knows nothing about it.", de: "Entra weiss, wer an der Tastatur sitzt. Die Spesen-App ([[spa|SPA]]) weiss davon noch nichts." },
        secured: [{ en: "The [[spa|SPA]] never saw the password: the user typed it at Entra, not into the SPA.", de: "Die [[spa|SPA]] hat das Passwort nie gesehen: Die Person hat es bei Entra eingegeben, nicht in der SPA." }],
        missing: { en: "The [[spa|SPA]] needs proof of the sign-in, and a token for the [[api|API]].", de: "Die [[spa|SPA]] braucht einen Nachweis der Anmeldung und ein Token für die [[api|API]]." },
      },
    },
    {
      id: "tokens",
      title: { en: "Get tokens", de: "Tokens holen" },
      checkpoint: {
        have: { en: "The [[spa|SPA]] knows who signed in and holds an access token for the [[api|API]].", de: "Die [[spa|SPA]] weiss, wer sich angemeldet hat, und hält ein Access Token für die [[api|API]]." },
        secured: [
          { en: "An intercepted code is useless ([[pkce|PKCE]]).", de: "Ein abgefangener Code ist wertlos ([[pkce|PKCE]])." },
          { en: "The response belongs to the [[spa|SPA]]'s own request ([[state]]).", de: "Die Antwort gehört zur eigenen Anfrage der [[spa|SPA]] ([[state]])." },
          { en: "The ID token comes from this sign-in ([[nonce]]) and is signed by Entra.", de: "Das ID-Token stammt aus dieser Anmeldung ([[nonce]]) und ist von Entra signiert." },
        ],
        missing: { en: "The [[api|API]] has not seen anything yet.", de: "Die [[api|API]] hat noch nichts gesehen." },
      },
    },
    {
      id: "call",
      title: { en: "Call the [[api|API]]", de: "[[api|API]] aufrufen" },
      checkpoint: {
        have: { en: "The [[api|API]] holds a token it has checked.", de: "Die [[api|API]] hält ein Token, das sie geprüft hat." },
        secured: [{ en: "The token is genuine, unchanged, unexpired and issued for this [[api|API]]. A token for another app would be rejected ([[audience|aud]]).", de: "Das Token ist echt, unverändert, nicht abgelaufen und für diese [[api|API]] ausgestellt. Ein Token für eine andere App würde abgelehnt ([[audience|aud]])." }],
        missing: { en: "Being signed in is not the same as being allowed: the [[api|API]] still has to decide.", de: "Angemeldet sein heisst noch nicht berechtigt sein: Die [[api|API]] muss noch entscheiden." },
      },
    },
    {
      id: "decide",
      title: { en: "Decide", de: "Entscheiden" },
      checkpoint: {
        have: { en: "A decision based on a role managed centrally in Entra.", de: "Ein Entscheid aufgrund einer Rolle, die zentral in Entra verwaltet wird." },
        secured: [{ en: "Only members of the approvers group get in. Access is managed in Entra, not in the expenses app ([[spa|SPA]]).", de: "Nur Mitglieder der Approver-Gruppe kommen hinein. Der Zugriff wird in Entra verwaltet, nicht in der Spesen-App ([[spa|SPA]])." }],
        missing: "",
      },
    },
  ],

  checklist: [
    { id: "pw", label: { en: "The SPA never sees the password", de: "Die SPA sieht das Passwort nie" } },
    { id: "authn", label: { en: "Entra has verified who the user is", de: "Entra hat geprüft, wer die Person ist" } },
    { id: "state", label: { en: "The response belongs to the SPA's own request", de: "Die Antwort gehört zur eigenen Anfrage der SPA" } },
    { id: "pkce", label: { en: "A stolen code is useless", de: "Ein gestohlener Code ist wertlos" } },
    { id: "idtoken", label: { en: "The SPA knows who signed in", de: "Die SPA weiss, wer sich angemeldet hat" } },
    { id: "valid", label: { en: "The API only accepts genuine tokens meant for it", de: "Die API akzeptiert nur echte Tokens, die für sie bestimmt sind" } },
    { id: "role", label: { en: "Only approvers get access", de: "Nur Approver erhalten Zugriff" } },
  ],

  summary: {
    achieved: { en: "Mia is signed in without giving the [[spa|SPA]] her password. The SPA knows who she is, and the [[api|API]] knows who she is and what she may do.", de: "Mia ist angemeldet, ohne der [[spa|SPA]] ihr Passwort zu geben. Die SPA weiss, wer sie ist, und die [[api|API]] weiss, wer sie ist und was sie darf." },
    protects: [
      { en: "Stolen authorization codes ([[pkce|PKCE]])", de: "Gestohlene Authorization Codes ([[pkce|PKCE]])" },
      { en: "Forged sign-in responses, [[csrf|CSRF]] ([[state]])", de: "Gefälschte Anmeldeantworten, [[csrf|CSRF]] ([[state]])" },
      { en: "Replayed ID tokens ([[nonce]])", de: "Wiederverwendete ID-Tokens ([[nonce]])" },
      { en: "Forged or altered tokens ([[signature]])", de: "Gefälschte oder veränderte Tokens ([[signature|Signatur]])" },
      { en: "Tokens meant for another app ([[audience|aud]])", de: "Tokens für eine andere App ([[audience|aud]])" },
    ],
    doesNot: { en: "Malicious script inside the [[spa|SPA]] itself ([[xss|XSS]]) can read tokens held in the browser. The Backend for Frontend pattern moves them out of the browser.", de: "Bösartiges Script in der [[spa|SPA]] selbst ([[xss|XSS]]) kann Tokens im Browser lesen. Das Muster Backend for Frontend holt sie aus dem Browser heraus." },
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
      title: { en: `${name} types the address of the expenses app ([[spa|SPA]]) into the browser.`, de: `${name} tippt die Adresse der Spesen-App ([[spa|SPA]]) in den Browser.` },
      detail: {
        en: "Nobody is signed in yet. The browser is the go-between for everything that follows: it carries the user back and forth between the expenses app ([[spa|SPA]]) and Entra ID.",
        de: "Noch ist niemand angemeldet. Der Browser ist bei allem Folgenden der Vermittler: Er trägt die Person zwischen der Spesen-App ([[spa|SPA]]) und Entra ID hin und her.",
      },
      achieved: { en: "Starting point: someone wants to use the expenses app, and nobody knows who yet.", de: "Ausgangslage: Jemand will die Spesen-App nutzen, und noch weiss niemand, wer." },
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
        en: "The [[spa|SPA]] is JavaScript running in the browser. [[msal|MSAL]], Microsoft's sign-in library, looks for a stored account and finds none.",
        de: "Die [[spa|SPA]] ist JavaScript, das im Browser läuft. [[msal|MSAL]], die Anmelde-Bibliothek von Microsoft, sucht ein gespeichertes Konto und findet keines.",
      },
      wire: request({ url: "/", host: "expenses.example.com", headers: { Accept: "text/html" } }),
      reaction: { en: "The [[spa|SPA]] starts and decides that the user must sign in.", de: "Die [[spa|SPA]] startet und stellt fest, dass sich die Person anmelden muss." },
      achieved: { en: "The [[spa|SPA]] runs, but it does not know who is using it.", de: "Die [[spa|SPA]] läuft, weiss aber nicht, wer sie benutzt." },
      terms: ["spa", "public-client"],
    });
    add({
      phase: "signin",
      from: "spa",
      to: "spa",
      kind: "internal",
      label: { en: "create PKCE, state, nonce", de: "PKCE, state, nonce erzeugen" },
      holds: { spa: ["code_verifier", "state", "nonce"] },
      title: { en: "Before sending the user away, the [[spa|SPA]] invents a secret and two random values.", de: "Bevor die [[spa|SPA]] die Person wegschickt, erfindet sie ein Geheimnis und zwei Zufallswerte." },
      detail: {
        en: "Think of the [[code-verifier|code_verifier]] as a password the [[spa|SPA]] makes up for this one sign-in. It keeps it to itself. It only hands out the [[hash]] of it, the [[code-challenge|code_challenge]]: a fingerprint from which the secret cannot be worked out. When the SPA later redeems the code, it shows the secret itself, and Entra checks it against the fingerprint. Anyone who steals the code along the way lacks the secret. [[state]] and [[nonce]] are two more random values the SPA will expect back later, to recognise its own answers.",
        de: "Der [[code-verifier|code_verifier]] ist wie ein Passwort, das sich die [[spa|SPA]] für genau diese Anmeldung ausdenkt. Sie behält es für sich. Weitergeben wird sie nur dessen [[hash|Hash]], die [[code-challenge|code_challenge]]: einen Fingerabdruck, aus dem sich das Geheimnis nicht zurückrechnen lässt. Wenn die SPA später den Code einlöst, zeigt sie das Geheimnis selbst, und Entra prüft es gegen den Fingerabdruck. Wer den Code unterwegs stiehlt, hat das Geheimnis nicht. [[state]] und [[nonce]] sind zwei weitere Zufallswerte, die die SPA später zurückerwartet, um ihre eigenen Antworten zu erkennen.",
      },
      widget: "pkce",
      wire: json({ code_verifier: pkce.verifier, code_challenge: pkce.challenge, code_challenge_method: "S256", state, nonce }),
      wireNote: { en: "Kept in the browser's [[session-storage|sessionStorage]]. Generated in your browser just now.", de: "Im [[session-storage|sessionStorage]] des Browsers abgelegt. Eben in deinem Browser erzeugt." },
      fields: [
        { name: "code_verifier", text: { en: "The secret: 43 random characters. Stays in the [[spa|SPA]] until the code is redeemed and never travels before that.", de: "Das Geheimnis: 43 zufällige Zeichen. Bleibt in der [[spa|SPA]], bis der Code eingelöst wird, und reist vorher nie mit." } },
        { name: "code_challenge", text: { en: "[[sha256|SHA-256]] [[hash|fingerprint]] of the verifier, written as [[base64url]]. Goes to Entra in the next step, openly.", de: "[[sha256|SHA-256]]-Fingerabdruck des Verifiers, als [[base64url]] geschrieben. Geht im nächsten Schritt offen an Entra." } },
        { name: "code_challenge_method", text: { en: "Tells Entra how the [[hash|fingerprint]] was made: S256 = [[sha256|SHA-256]]. (\"plain\" would send the secret itself, which nobody should use.)", de: "Sagt Entra, wie der [[hash|Fingerabdruck]] entstand: S256 = [[sha256|SHA-256]]. (\"plain\" würde das Geheimnis selbst schicken, was niemand verwenden sollte.)" } },
        { name: "state", text: { en: "Random value. Entra sends it back unchanged with the code; if it differs, the answer is not for this [[spa|SPA]] ([[csrf|CSRF]] protection).", de: "Zufallswert. Entra schickt ihn mit dem Code unverändert zurück; weicht er ab, ist die Antwort nicht für diese [[spa|SPA]] ([[csrf|CSRF]]-Schutz)." } },
        { name: "nonce", text: { en: "Random value. Entra writes it into the ID token; the [[spa|SPA]] checks it there, so an old ID token cannot be slipped in.", de: "Zufallswert. Entra schreibt ihn ins ID-Token; die [[spa|SPA]] prüft ihn dort, damit kein altes ID-Token untergeschoben werden kann." } },
      ],
      achieved: { en: "The [[spa|SPA]] holds a secret only it knows. Entra will only ever see its [[hash|fingerprint]] until the code is redeemed.", de: "Die [[spa|SPA]] hält ein Geheimnis, das nur sie kennt. Entra sieht bis zum Einlösen des Codes nur den [[hash|Fingerabdruck]]." },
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
      holds: { entra: ["code_challenge"], browser: [{ en: "[[url|URL]] with challenge", de: "[[url|URL]] mit Challenge" }] },
      carries: "client_id, scope, code_challenge",
      title: { en: "The [[spa|SPA]] sends the browser to Entra ID with its request.", de: "Die [[spa|SPA]] schickt den Browser mit ihrer Anfrage zu Entra ID." },
      detail: {
        en: "This is a [[redirect]]: everything is in the [[url|URL]], so the browser, its history and extensions can see it ([[front-channel|front channel]]). That is why it contains nothing secret: the challenge is only a [[hash|fingerprint]].",
        de: "Das ist ein [[redirect|Redirect]]: Alles steht in der [[url|URL]], also sehen es der Browser, sein Verlauf und Erweiterungen ([[front-channel|Front Channel]]). Darum enthält sie nichts Geheimes: Die Challenge ist nur ein [[hash|Fingerabdruck]].",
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
      wireNote: { en: "Line breaks added for readability. %3A, %2F and %20 are [[url|URL]] encoding for :, / and space.", de: "Zeilenumbrüche zur Lesbarkeit eingefügt. %3A, %2F und %20 sind die [[url|URL]]-Codierung für :, / und Leerzeichen." },
      fields: [
        { name: "/8f2c…/oauth2/v2.0/authorize", text: { en: "Entra's sign-in address for this [[tenant]] (the [[guid|GUID]] is the tenant ID).", de: "Die Anmeldeadresse von Entra für diesen [[tenant|Tenant]] (die [[guid|GUID]] ist die Tenant-ID)." } },
        { name: "client_id", text: { en: "Which app is asking: the [[spa|SPA]]'s [[client-id|client ID]].", de: "Welche App fragt: die [[client-id|Client-ID]] der [[spa|SPA]]." } },
        { name: "response_type=code", text: { en: "\"Give me an [[authorization-code|authorization code]]\", not a token.", de: "\"Gib mir einen [[authorization-code|Authorization Code]]\", kein Token." } },
        { name: "redirect_uri", text: { en: "Where to send the browser back. Must exactly match a registered [[redirect-uri|redirect URI]].", de: "Wohin der Browser zurückgeschickt wird. Muss exakt einer registrierten [[redirect-uri|Redirect-URI]] entsprechen." } },
        { name: "scope", text: { en: "The permissions requested: call the Expenses API, plus openid (sign-in), profile (name) and offline_access (a refresh token). See [[scope]].", de: "Die verlangten Berechtigungen: die Expenses API aufrufen, dazu openid (Anmeldung), profile (Name) und offline_access (ein Refresh Token). Siehe [[scope|Scope]]." } },
        { name: "response_mode=fragment", text: { en: "Return the code after a # in the [[url|URL]]. Browsers never send that part to a server, so it stays out of server logs.", de: "Den Code nach einem # in der [[url|URL]] zurückgeben. Diesen Teil schicken Browser nie an einen Server, so landet er nicht in Server-Logs." } },
        { name: "state, nonce", text: { en: "The random values from step 3.", de: "Die Zufallswerte aus Schritt 3." } },
        { name: "code_challenge, code_challenge_method", text: { en: "The [[pkce|PKCE]] [[hash|fingerprint]] and how it was made. Entra stores it for the check when the code is redeemed.", de: "Der [[pkce|PKCE]]-Fingerabdruck und wie er entstand. Entra speichert ihn für die Prüfung beim Einlösen des Codes." } },
      ],
      reaction: {
        en: "Entra checks that the client is known, the [[redirect-uri|redirect URI]] is registered exactly and the [[scope|scopes]] exist. A wrong redirect [[uri|URI]] ends here with [[aadsts|AADSTS50011]] (redirect URI mismatch). Entra stores the challenge.",
        de: "Entra prüft, ob der Client bekannt ist, die Redirect-URI exakt registriert ist und die [[scope|Scopes]] existieren. Eine falsche Redirect-URI endet hier mit [[aadsts|AADSTS50011]] (Redirect-URI passt nicht). Entra speichert die Challenge.",
      },
      achieved: { en: "Entra knows which app wants which permissions for whoever signs in, and remembers the [[hash|fingerprint]] of the secret.", de: "Entra weiss, welche App für wen welche Berechtigungen will, und merkt sich den [[hash|Fingerabdruck]] des Geheimnisses." },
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
        en: "The page belongs to login.microsoftonline.com, not to the [[spa|SPA]]. If the user already has a session there from an earlier sign-in, this step is skipped: that is [[sso|single sign-on]].",
        de: "Die Seite gehört zu login.microsoftonline.com, nicht zur [[spa|SPA]]. Hat die Person dort schon eine Sitzung von einer früheren Anmeldung, entfällt dieser Schritt: Das ist [[sso|Single Sign-on]].",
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
      title: { en: `${name} signs in at Entra, not at the [[spa|SPA]].`, de: `${name} weist sich bei Entra aus, nicht bei der [[spa|SPA]].` },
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
        ? { en: "Entra finds that Leo is not assigned to the expenses app ([[spa|SPA]]) and stops here.", de: "Entra stellt fest, dass Leo der Spesen-App ([[spa|SPA]]) nicht zugewiesen ist, und bricht hier ab." }
        : { en: "Entra checks the credentials, the [[consent|consent]] and, if required, the assignment.", de: "Entra prüft die Anmeldedaten, den [[consent|Consent]] und, falls verlangt, die Zuweisung." },
      detail: assignmentOn
        ? { en: "\"Assignment required\" is on: Entra checks whether the user is assigned to the [[spa|SPA]], directly or through a group. Leo is not.", de: "\"Zuweisung erforderlich\" ist ein: Entra prüft, ob die Person der [[spa|SPA]] zugewiesen ist, direkt oder über eine Gruppe. Leo ist es nicht." }
        : { en: "The setting \"Assignment required\" is off for the expenses app ([[spa|SPA]]). That means: everyone with an Example Corp account (everyone in the company's [[tenant|tenant]]) can sign in to the expenses app and gets [[token|tokens]], even if nobody gave them access to the SPA. Entra only checks here that the person is who they claim to be. Whether they may actually see or file expenses is decided later by the [[api|API]], using the roles in the token: someone without a role signs in successfully, but every API request is then refused.", de: "Die Einstellung \"Zuweisung erforderlich\" ist für die Spesen-App ([[spa|SPA]]) ausgeschaltet. Das heisst: Alle mit einem Konto bei Example Corp (alle im [[tenant|Tenant]] der Firma) können sich bei der Spesen-App anmelden und bekommen [[token|Tokens]], auch wenn ihnen niemand den Zugang zur SPA gegeben hat. Entra prüft hier nur, ob die Person die ist, die sie vorgibt zu sein. Ob sie tatsächlich Spesen sehen oder erfassen darf, entscheidet erst später die [[api|API]] anhand der Rollen im Token: Wer keine Rolle hat, ist zwar angemeldet, aber jede Anfrage an die API wird abgelehnt." },
      reaction: blockedAtSignIn ? { en: "Entra will show an error instead of issuing a code.", de: "Entra zeigt einen Fehler, statt einen Code auszustellen." } : { en: "Entra will issue a code.", de: "Entra stellt einen Code aus." },
      achieved: blockedAtSignIn ? { en: "Leo is authenticated, but not allowed to use the expenses app.", de: "Leo ist angemeldet, darf die Spesen-App aber nicht nutzen." } : { en: "Entra has verified who the user is and that the [[spa|SPA]] may act for them.", de: "Entra hat geprüft, wer die Person ist und dass die [[spa|SPA]] für sie handeln darf." },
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
        title: { en: "Leo sees an error page from Entra. The [[spa|SPA]] never receives a code.", de: "Leo sieht eine Fehlerseite von Entra. Die [[spa|SPA]] erhält nie einen Code." },
        detail: { en: "[[aadsts|AADSTS50105]] means: the signed-in user is not assigned to a role for this application. The [[spa|SPA]] does not even learn that Leo tried.", de: "[[aadsts|AADSTS50105]] bedeutet: Die angemeldete Person ist keiner Rolle dieser App zugewiesen. Die [[spa|SPA]] erfährt nicht einmal, dass Leo es versucht hat." },
        wire: response({ status: "200 OK", headers: { "Content-Type": "text/html" }, body: "AADSTS50105: Your administrator has configured the application Example Expenses to block users unless they are specifically granted ('assigned') access to the application." }),
        achieved: { en: "Access was refused centrally, before the [[spa|SPA]] was involved.", de: "Der Zugriff wurde zentral verweigert, bevor die [[spa|SPA]] beteiligt war." },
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
      holds: { spa: ["code"], browser: [{ en: "[[url|URL]] with code", de: "[[url|URL]] mit Code" }] },
      carries: "code, state",
      title: { en: "Entra sends the browser back to the [[spa|SPA]] with a one-time code.", de: "Entra schickt den Browser mit einem Einmal-Code zur [[spa|SPA]] zurück." },
      detail: {
        en: "The code travels through the browser, so it may leak: browser history, an extension, a malicious app on a phone that claims the redirect. That is acceptable only because the code is short-lived (about a minute at Entra), works once and is useless without the [[pkce|PKCE]] secret.",
        de: "Der Code reist durch den Browser, er kann also durchsickern: Verlauf, eine Erweiterung, eine bösartige App auf dem Handy, die den Redirect abfängt. Das ist nur vertretbar, weil der Code kurzlebig ist (bei Entra etwa eine Minute), nur einmal funktioniert und ohne das [[pkce|PKCE]]-Geheimnis wertlos ist.",
      },
      wire: response({
        status: "302 Found",
        headers: { Location: `${spa.redirectUri}#code=${short(code, 40)}&state=${state}&session_state=${randomString(8)}` },
      }),
      fields: [
        { name: "302 Found + Location", text: { en: "A [[redirect]]: \"browser, load this address next\".", de: "Ein [[redirect|Redirect]]: \"Browser, lade als Nächstes diese Adresse\"." } },
        { name: "#code=…", text: { en: "The [[authorization-code|authorization code]], after the # so it never reaches a server log.", de: "Der [[authorization-code|Authorization Code]], nach dem #, damit er nie in einem Server-Log landet." } },
        { name: "state", text: { en: "Must be exactly the value from step 3.", de: "Muss exakt der Wert aus Schritt 3 sein." } },
        { name: "session_state", text: { en: "Identifies the sign-in session at Entra, for [[sign-out|sign-out]]. The [[spa|SPA]] does not need to check it.", de: "Kennzeichnet die Anmeldesitzung bei Entra, für die [[sign-out|Abmeldung]]. Die [[spa|SPA]] muss ihn nicht prüfen." } },
      ],
      reaction: { en: "The [[spa|SPA]] compares state with the value it stored. A mismatch would mean the answer belongs to someone else's request.", de: "Die [[spa|SPA]] vergleicht state mit dem gespeicherten Wert. Eine Abweichung hiesse, dass die Antwort zur Anfrage eines anderen gehört." },
      achieved: { en: "The [[spa|SPA]] holds a voucher and knows the answer belongs to its own request.", de: "Die [[spa|SPA]] hält einen Gutschein und weiss, dass die Antwort zu ihrer eigenen Anfrage gehört." },
      terms: ["authorization-code", "redirect"],
      secures: ["state"],
      tokens: [{ label: "Authorization code", kind: "opaque", value: code, note: { en: "Opaque to the [[spa|SPA]]. Valid for about a minute, once.", de: "Für die [[spa|SPA]] undurchsichtig. Etwa eine Minute gültig, einmal." } }],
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
        detail: { en: "Front-channel data can leak. The attacker now has a valid, unused code, but not the code_verifier, which never left the [[spa|SPA]].", de: "Daten im Front Channel können durchsickern. Der Angreifer hat jetzt einen gültigen, unbenutzten Code, aber nicht den code_verifier, der die [[spa|SPA]] nie verlassen hat." },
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
        detail: { en: "Without the verifier the attacker can only guess. Entra [[hash|hashes]] whatever it gets and compares it with the stored challenge.", de: "Ohne den Verifier kann der Angreifer nur raten. Entra hasht, was es bekommt, und vergleicht es mit der gespeicherten Challenge." },
        wire: request({
          method: "POST",
          url: tokenUrl,
          host: "login.microsoftonline.com",
          headers: { "Content-Type": "application/x-www-form-urlencoded", Origin: spa.origin },
          body: formBody({ client_id: spa.clientId, grant_type: "authorization_code", code: short(code, 40), redirect_uri: enc(spa.redirectUri), code_verifier: randomString(32) }),
        }),
        wireNote: { en: "The attacker adds the Origin header by hand. Entra requires it for a [[spa|SPA]] [[redirect-uri|redirect URI]], and outside a browser anyone can send any value.", de: "Den Origin-Header setzt der Angreifer von Hand. Entra verlangt ihn bei einer [[redirect-uri|Redirect-URI]] vom Typ [[spa|SPA]], und ausserhalb eines Browsers kann jeder jeden Wert schicken." },
        achieved: { en: "The attempt reaches Entra.", de: "Der Versuch erreicht Entra." },
      });
      add({
        phase: "tokens",
        from: "entra",
        to: "attacker",
        kind: "response",
        channel: "back",
        label: "400 invalid_grant",
        title: { en: "Entra refuses: the [[hash|hash]] of the attacker's guess does not match the challenge.", de: "Entra lehnt ab: Der [[hash|Hash]] der Vermutung des Angreifers passt nicht zur Challenge." },
        detail: { en: "This is exactly what [[pkce|PKCE]] is for. Before PKCE, the stolen code alone would have been enough. [[aadsts|AADSTS501481]] says: the verifier does not match the challenge.", de: "Genau dafür gibt es [[pkce|PKCE]]. Vor PKCE hätte der gestohlene Code allein gereicht. [[aadsts|AADSTS501481]] heisst: Der Verifier passt nicht zur Challenge." },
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
      title: { en: "The [[spa|SPA]] redeems the code directly at Entra's [[token-endpoint|token endpoint]] and reveals the secret.", de: "Die [[spa|SPA]] löst den Code direkt am Token-Endpunkt von Entra ein und verrät das Geheimnis." },
      detail: {
        en: "A direct [[http|HTTPS]] request from the browser ([[back-channel|back channel]], allowed by [[cors|CORS]]), not a redirect. There is no client secret: a public client cannot keep one. The code_verifier proves this is the same [[spa|SPA]] that started the sign-in.",
        de: "Eine direkte [[http|HTTPS]]-Anfrage aus dem Browser ([[back-channel|Back Channel]], erlaubt durch [[cors|CORS]]), kein Redirect. Es gibt kein Client Secret: Ein Public Client kann keines bewahren. Der code_verifier beweist, dass es dieselbe [[spa|SPA]] ist, die die Anmeldung gestartet hat.",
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
        { name: "code_verifier", text: { en: "Now, for the first time, the secret itself. Entra [[hash|hashes]] it and compares.", de: "Jetzt zum ersten Mal das Geheimnis selbst. Entra hasht es und vergleicht." } },
        { name: "Origin", text: { en: "Set by the browser. For a [[spa|SPA]] [[redirect-uri|redirect URI]], Entra expects it and then refuses any client secret.", de: "Vom Browser gesetzt. Bei einer [[spa|SPA]]-Redirect-URI erwartet Entra ihn und lehnt dann jedes Client Secret ab." } },
      ],
      achieved: { en: "Entra receives the code together with the secret behind the [[hash|fingerprint]].", de: "Entra erhält den Code zusammen mit dem Geheimnis hinter dem [[hash|Fingerabdruck]]." },
      terms: ["token-endpoint", "back-channel", "cors"],
    });
    add({
      phase: "tokens",
      from: "entra",
      to: "entra",
      kind: "internal",
      label: "SHA-256(verifier) = challenge?",
      title: { en: "Entra [[hash|hashes]] the verifier and compares it with the challenge it stored at the start.", de: "Entra hasht den Verifier und vergleicht ihn mit der Challenge, die es zu Beginn gespeichert hat." },
      detail: {
        en: "It also checks that the code is unused and unexpired and that client_id and redirect_uri match the original request. Any mismatch ends the flow with invalid_grant.",
        de: "Ausserdem prüft es, ob der Code unbenutzt und nicht abgelaufen ist und ob client_id und redirect_uri zur ursprünglichen Anfrage passen. Jede Abweichung beendet den Ablauf mit invalid_grant.",
      },
      widget: "pkce-verify",
      pkce,
      achieved: { en: "Entra knows the redeemer is the same [[spa|SPA]] that started the sign-in.", de: "Entra weiss, dass die einlösende [[spa|SPA]] dieselbe ist, die die Anmeldung gestartet hat." },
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
        en: "[[id-token|ID token]]: who signed in, for the [[spa|SPA]]. [[access-token|Access token]]: the key card, for the [[api|API]]. [[refresh-token|Refresh token]]: to get new access tokens later without asking Mia again. Entra picks a random access token lifetime between 60 and 90 minutes.",
        de: "[[id-token|ID-Token]]: wer sich angemeldet hat, für die [[spa|SPA]]. [[access-token|Access Token]]: die Zutrittskarte, für die [[api|API]]. [[refresh-token|Refresh Token]]: um später neue Access Tokens zu holen, ohne Mia erneut zu fragen. Entra wählt für das Access Token eine zufällige Laufzeit zwischen 60 und 90 Minuten.",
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
        { name: "client_info", text: { en: "[[msal|MSAL]]-specific: the account's IDs, for MSAL's cache. Not part of the standard.", de: "[[msal|MSAL]]-spezifisch: die IDs des Kontos, für den Cache von MSAL. Nicht Teil des Standards." } },
      ],
      achieved: { en: "The [[spa|SPA]] holds an ID token, an access token and a refresh token.", de: "Die [[spa|SPA]] hält ein ID-Token, ein Access Token und ein Refresh Token." },
      terms: ["id-token", "access-token", "refresh-token", "jwt"],
      tokens: [
        { label: { en: "ID token", de: "ID-Token" }, kind: "jwt", value: id, audience: { en: "for the SPA", de: "für die SPA" }, notes: ID_TOKEN_NOTES },
        { label: "Access token", kind: "jwt", value: at.token, audience: { en: "for the Expenses API", de: "für die Expenses API" }, notes: ACCESS_TOKEN_NOTES },
        { label: "Refresh token", kind: "opaque", value: rt, note: { en: "Encrypted by Microsoft and opaque to the [[spa|SPA]]. Never parse it. In a SPA it lives 24 hours at most.", de: "Von Microsoft verschlüsselt und für die [[spa|SPA]] undurchsichtig. Nie auswerten. In einer SPA lebt es höchstens 24 Stunden." } },
      ],
    });
    add({
      phase: "tokens",
      from: "spa",
      to: "spa",
      kind: "internal",
      label: { en: "validate ID token", de: "ID-Token prüfen" },
      holds: { spa: [{ en: `signed in: ${name}`, de: `angemeldet: ${name}` }] },
      title: { en: `The [[spa|SPA]] checks the ID token and greets ${name}.`, de: `Die [[spa|SPA]] prüft das ID-Token und begrüsst ${name}.` },
      detail: {
        en: "[[msal|MSAL]] checks the [[issuer]] (this [[tenant|tenant]]), that the [[audience]] is the [[spa|SPA]]'s own client ID, that the token has not expired, and that nonce matches the value from step 3. It does not have to check the [[signature]]: the token came straight from Entra's [[token-endpoint|token endpoint]] over [[tls|TLS]], and OpenID Connect lets TLS stand in for the signature in that case. An [[api|API]], which gets tokens from callers, must always check it. Then the SPA can show the user's name.",
        de: "[[msal|MSAL]] prüft den [[issuer|Aussteller]] (diesen [[tenant|Tenant]]), ob der [[audience|Empfänger]] die eigene Client-ID der [[spa|SPA]] ist, ob das Token nicht abgelaufen ist und ob nonce zum Wert aus Schritt 3 passt. Die [[signature|Signatur]] muss sie nicht prüfen: Das Token kam direkt vom [[token-endpoint|Token-Endpunkt]] von Entra über [[tls|TLS]], und OpenID Connect lässt TLS in diesem Fall an die Stelle der Signatur treten. Eine [[api|API]], die Tokens von Aufrufern bekommt, muss sie immer prüfen. Dann kann die SPA den Namen anzeigen.",
      },
      widget: "verify",
      verifyToken: id,
      tokens: [{ label: { en: "ID token", de: "ID-Token" }, kind: "jwt", value: id, audience: { en: "for the SPA", de: "für die SPA" }, notes: ID_TOKEN_NOTES, highlight: ["iss", "aud", "exp", "nonce", "oid"] }],
      achieved: { en: "The [[spa|SPA]] knows reliably who signed in: straight from Entra, for this SPA, from this sign-in.", de: "Die [[spa|SPA]] weiss verlässlich, wer sich angemeldet hat: direkt von Entra, für diese SPA, aus dieser Anmeldung." },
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
      title: { en: "The [[spa|SPA]] calls the [[api|API]] and attaches the access token.", de: "Die [[spa|SPA]] ruft die [[api|API]] auf und hängt das Access Token an." },
      detail: {
        en: "Only the access token goes to the [[api|API]], never the ID token. Whoever holds a [[bearer|bearer token]] can use it, which is why it is short-lived.",
        de: "Nur das Access Token geht an die [[api|API]], nie das ID-Token. Wer ein [[bearer|Bearer Token]] hat, kann es benutzen; darum lebt es kurz.",
      },
      wire: request({ url: "/reports", host: "api.expenses.example.com", headers: { Authorization: `Bearer ${short(at.token, 40)}`, Origin: spa.origin } }),
      achieved: { en: "The [[api|API]] has a request and a token. It trusts neither yet.", de: "Die [[api|API]] hat eine Anfrage und ein Token. Sie vertraut noch keinem von beiden." },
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
      title: { en: "The [[api|API]] fetches Entra's public signing keys, once, then keeps them.", de: "Die [[api|API]] holt die öffentlichen Signaturschlüssel von Entra, einmal, und behält sie dann." },
      detail: {
        en: "The token header names its key (kid). The [[api|API]] looks it up in the [[jwks|JWKS]]. It fetches again only when it meets an unknown kid, which happens when Entra replaces its keys ([[key-rotation|key rotation]]).",
        de: "Der Token-Header nennt seinen Schlüssel (kid). Die [[api|API]] sucht ihn in der [[jwks|JWKS]]. Neu holt sie nur, wenn sie einen unbekannten kid sieht, was passiert, wenn Entra seine Schlüssel austauscht ([[key-rotation|Schlüsselrotation]]).",
      },
      wire: request({ url: `/${WORLD.tenantId}/discovery/v2.0/keys`, host: "login.microsoftonline.com" }),
      achieved: { en: "The [[api|API]] asks for the keys it needs to check signatures.", de: "Die [[api|API]] fragt nach den Schlüsseln, die sie zum Prüfen von Signaturen braucht." },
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
        en: "Only public keys: anyone may have them (see [[key-pair|key pair]]). With them the [[api|API]] can check every token on its own, without asking Entra about each request.",
        de: "Nur öffentliche Schlüssel: Die darf jeder haben (siehe [[key-pair|Schlüsselpaar]]). Damit kann die [[api|API]] jedes Token selbst prüfen, ohne Entra bei jeder Anfrage zu fragen.",
      },
      widget: "jwks",
      wire: response({ status: "200 OK", headers: { "Content-Type": "application/json" }, body: json({ keys: [{ ...ctx.keys.entra.jwk, n: short(ctx.keys.entra.jwk.n, 40) }] }) }),
      wireNote: { en: "The modulus n is shortened. This key was generated in your browser and signed every token on this page.", de: "Der Modulus n ist gekürzt. Dieser Schlüssel wurde in deinem Browser erzeugt und hat jedes Token auf dieser Seite signiert." },
      achieved: { en: "The [[api|API]] can verify Entra's signatures on its own.", de: "Die [[api|API]] kann die Signaturen von Entra selbst prüfen." },
      terms: ["key-pair"],
    });
    add({
      phase: "call",
      from: "api",
      to: "api",
      kind: "internal",
      label: { en: "validate access token", de: "Access Token prüfen" },
      holds: { api: [{ en: `caller: ${name}`, de: `Aufrufer: ${name}` }] },
      title: { en: "The [[api|API]] validates the token before it trusts a single [[claim|claim]] in it.", de: "Die [[api|API]] prüft das Token, bevor sie einem einzigen [[claim|Claim]] darin vertraut." },
      detail: {
        en: `Signature with the key named by kid; iss is the Example Corp [[tenant|tenant]]; aud is the [[api|API]]'s own client ID; exp and nbf; scp contains ${api.scope}. A missing, expired or otherwise invalid token returns [[http-401-403|401]] with WWW-Authenticate: Bearer error="invalid_token". A valid token without ${api.scope} returns 403 with error="insufficient_scope" ([[rfc|RFC]] 6750 §3.1).`,
        de: `Signatur mit dem Schlüssel, den kid nennt; iss ist der Example-Corp-Tenant; aud ist die eigene Client-ID der [[api|API]]; exp und nbf; scp enthält ${api.scope}. Ein fehlendes, abgelaufenes oder sonst ungültiges Token führt zu [[http-401-403|401]] mit WWW-Authenticate: Bearer error="invalid_token". Ein gültiges Token ohne ${api.scope} führt zu 403 mit error="insufficient_scope" ([[rfc|RFC]] 6750 §3.1).`,
      },
      widget: "verify",
      verifyToken: at.token,
      tokens: [{ label: "Access token", kind: "jwt", value: at.token, audience: { en: "for the Expenses API", de: "für die Expenses API" }, notes: ACCESS_TOKEN_NOTES, highlight: ["iss", "aud", "exp", "nbf", "scp"] }],
      achieved: { en: "The token is genuine and meant for this [[api|API]]. The API knows who the user is.", de: "Das Token ist echt und für diese [[api|API]] bestimmt. Die API weiss, wer die Person ist." },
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
        ? { en: "The [[api|API]] finds the role Expenses.Approver in the token and allows the request.", de: "Die [[api|API]] findet die Rolle Expenses.Approver im Token und erlaubt die Anfrage." }
        : { en: "The token has no roles [[claim|claim]]: Leo is signed in, but not allowed.", de: "Das Token hat keinen [[claim|Claim]] roles: Leo ist angemeldet, aber nicht berechtigt." },
      detail: {
        en: `[[authn-authz|Authentication]] said who it is; now authorization decides what they may do. The [[api|API]] looks for ${api.userRole} in roles and identifies the user by oid + tid, never by name or email, which can change.`,
        de: `Die [[authn-authz|Authentisierung]] hat gesagt, wer es ist; jetzt entscheidet die Autorisierung, was die Person darf. Die [[api|API]] sucht ${api.userRole} in roles und erkennt die Person an oid + tid, nie an Name oder E-Mail, die sich ändern können.`,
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
      title: user.inGroup ? { en: "The [[api|API]] returns Mia's reports.", de: "Die [[api|API]] liefert Mias Spesenberichte." } : { en: "The [[api|API]] answers 403 Forbidden.", de: "Die [[api|API]] antwortet mit 403 Forbidden." },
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
