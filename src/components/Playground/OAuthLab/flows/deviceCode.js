// Device authorization grant (RFC 8628). Texts are { en, de }; [[id]] or [[id|shown]]
// marks a glossary term (engine/glossary.js or flow.glossary below).

import { randomBytes, randomString } from "../engine/crypto";
import { WORLD, nowSeconds } from "../engine/world";
import { userAccessToken, opaqueRefreshToken } from "../engine/tokens";
import { formBody, request, response, json, short, enc } from "../engine/http";

const { api, users } = WORLD;

// A command-line tool for the Expenses API, registered as a public client with
// "Allow public client flows" switched on. Made up like the rest of the world.
const CLI = {
  name: "Expenses CLI",
  command: "expenses login --use-device-code",
  clientId: "d7f2c9a1-6e3b-4b8d-a2f5-9c0e1d4b7a68",
};
const SCOPES = `${api.appIdUri}/${api.scope} offline_access`;
const GRANT = "urn:ietf:params:oauth:grant-type:device_code";
// Entra typically returns these. Clients must use what the response says, not hard-code them.
const VERIFICATION_URI = "https://microsoft.com/devicelogin";
const INTERVAL = 5;
const EXPIRES_IN = 900;

// Format follows the script and RFC 8628's example (short, with a hyphen); Entra's own codes
// look a little different. Short, easy to type, no look-alike characters (no 0/O, 1/I).
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function makeUserCode() {
  const chars = [...randomBytes(6)].map((b) => ALPHABET[b % ALPHABET.length]);
  return `${chars.slice(0, 3).join("")}-${chars.slice(3).join("")}`;
}
// Device codes are opaque to the client. This one only looks like Entra's.
const makeDeviceCode = () => `DAQABIQEAAAD${randomString(96)}`;

const ACCESS_TOKEN_NOTES = {
  aud: { en: "The Expenses API's client ID. The [[api|API]] rejects tokens with any other audience.", de: "Die Client-ID der Expenses API. Die [[api|API]] lehnt Tokens mit jedem anderen Empfänger ab." },
  azp: { en: "The client ID of the Expenses [[cli|CLI]]. Whoever started the device flow with this client ID receives this token.", de: "Die Client-ID des Expenses [[cli|CLI]]. Wer den Device-Ablauf mit dieser Client-ID gestartet hat, erhält dieses Token." },
  azpacr: { en: "0: the [[cli|CLI]] is a public client and proved nothing about itself. Holding the device_code was enough.", de: "0: Das [[cli|CLI]] ist ein Public Client und hat nichts über sich bewiesen. Den device_code zu haben, genügte." },
  scp: { en: "The delegated permission: call the [[api|API]] as Mia.", de: "Die delegierte Berechtigung: die [[api|API]] als Mia aufrufen." },
  roles: { en: "Mia is in the approvers group, so the [[api|API]] will let her approve, and whoever holds this token too.", de: "Mia ist in der Approver-Gruppe, also lässt die [[api|API]] sie genehmigen, und ebenso jeden, der dieses Token hält." },
};

const SCENARIOS = {
  success: "success",
  declined: "declined",
  expired: "expired",
  blocked: "blocked",
  phishing: "phishing",
};

const flow = {
  id: "device-code",
  title: "Device Code",
  subtitle: { en: "CLI, TV and other devices without a browser", de: "CLI, TV und andere Geräte ohne Browser" },
  tagline: {
    en: "A device shows a short code; the person signs in on their phone and the device gets the tokens.",
    de: "Ein Gerät zeigt einen kurzen Code; die Person meldet sich auf dem Handy an, und das Gerät erhält die Tokens.",
  },
  status: { en: "Special case", de: "Spezialfall" },

  options: [
    {
      id: "scenario",
      label: { en: "What happens", de: "Was passiert" },
      choices: [
        { value: SCENARIOS.success, label: { en: "Mia signs in", de: "Mia meldet sich an" } },
        { value: SCENARIOS.declined, label: { en: "Mia declines", de: "Mia lehnt ab" } },
        { value: SCENARIOS.expired, label: { en: "Nobody enters the code", de: "Niemand gibt den Code ein" } },
        { value: SCENARIOS.blocked, label: { en: "Blocked by Conditional Access", de: "Durch Conditional Access gesperrt" } },
        { value: SCENARIOS.phishing, label: { en: "Phishing: an attacker sends the code", de: "Phishing: Ein Angreifer schickt den Code" } },
      ],
      default: SCENARIOS.success,
      help: {
        en: "The last choice shows [[device-code-phishing|device code phishing]], the reason many companies switch this flow off with [[conditional-access|Conditional Access]].",
        de: "Die letzte Wahl zeigt [[device-code-phishing|Device-Code-Phishing]], der Grund, warum viele Firmen diesen Ablauf mit [[conditional-access|Conditional Access]] abschalten.",
      },
    },
  ],

  parties: (o) =>
    o.scenario === SCENARIOS.phishing
      ? ["user", "phisher", "phone", "entra", "api"]
      : ["user", "cli", "phone", "entra", "api"],

  layout: {
    user: { x: 110, y: 290 },
    cli: { x: 420, y: 110 },
    phisher: { x: 420, y: 110 },
    phone: { x: 420, y: 460 },
    entra: { x: 830, y: 330 },
    api: { x: 850, y: 90 },
  },

  intro: {
    what: {
      en: "For devices without a usable browser or keyboard. The device asks Entra for a short code and shows it. The person opens a web page on their phone or laptop, types the code and signs in there. Meanwhile the device keeps asking Entra whether the sign-in is done ([[polling]]), and then collects the tokens.",
      de: "Für Geräte ohne brauchbaren Browser oder Tastatur. Das Gerät holt bei Entra einen kurzen Code und zeigt ihn an. Die Person öffnet auf dem Handy oder Laptop eine Webseite, tippt den Code ein und meldet sich dort an. Währenddessen fragt das Gerät immer wieder bei Entra nach, ob die Anmeldung fertig ist ([[polling|Polling]]), und holt dann die Tokens ab.",
    },
    when: {
      en: "A terminal on a server reached over [[ssh|SSH]], a smart TV, a small device without a screen keyboard, a [[cli|CLI]]. Anywhere the sign-in page cannot open on the device itself. If a browser is available, use authorization code + [[pkce|PKCE]] instead.",
      de: "Ein Terminal auf einem Server, den man über [[ssh|SSH]] erreicht, ein Smart-TV, ein kleines Gerät ohne Bildschirmtastatur, ein [[cli|CLI]]. Überall dort, wo sich die Anmeldeseite auf dem Gerät selbst nicht öffnen lässt. Gibt es einen Browser, nimmt man besser Authorization Code + [[pkce|PKCE]].",
    },
    today: {
      en: "az login --use-device-code, the GitHub [[cli|CLI]] and many TV apps (\"go to … and enter this code\"). Watch out: [[device-code-phishing|device code phishing]] is a popular attack, and many companies block this flow with [[conditional-access|Conditional Access]] except where they really need it.",
      de: "az login --use-device-code, das GitHub [[cli|CLI]] und viele TV-Apps (\"Gehe zu … und gib diesen Code ein\"). Achtung: [[device-code-phishing|Device-Code-Phishing]] ist eine beliebte Angriffsmasche, und viele Firmen sperren diesen Ablauf mit [[conditional-access|Conditional Access]], ausser dort, wo sie ihn wirklich brauchen.",
    },
    crypto: {
      en: "No [[pkce|PKCE]] and no client secret: the [[cli|CLI]] is a [[public-client|public client]]. The long device_code is the only proof that the CLI is the one that started the flow. Tokens are [[jwt|JWTs]] signed with [[rs256|RS256]]; every connection uses [[tls|TLS]].",
      de: "Kein [[pkce|PKCE]] und kein Client Secret: Das [[cli|CLI]] ist ein [[public-client|Public Client]]. Der lange device_code ist der einzige Beweis, dass es dasselbe CLI ist, das den Ablauf gestartet hat. Tokens sind [[jwt|JWTs]], signiert mit [[rs256|RS256]]; jede Verbindung läuft über [[tls|TLS]].",
    },
    libraries: {
      en: "[[msal|MSAL]]: acquire_token_by_device_flow (Python), AcquireTokenWithDeviceCode (.NET), acquireTokenByDeviceCode (Node.js). The flow is defined in [[rfc|RFC]] 8628.",
      de: "[[msal|MSAL]]: acquire_token_by_device_flow (Python), AcquireTokenWithDeviceCode (.NET), acquireTokenByDeviceCode (Node.js). Der Ablauf ist in [[rfc|RFC]] 8628 festgelegt.",
    },
  },

  setup: [
    [CLI.name, {
      en: `[[app-registration|App registration]] for the command-line tool, [[client-id|client ID]] ${CLI.clientId.slice(0, 8)}…, permission Expenses.ReadWrite. \"[[public-client-flows|Allow public client flows]]\" is switched on: Entra only accepts the device flow for apps that allow it.`,
      de: `[[app-registration|App-Registrierung]] für das Kommandozeilen-Tool, [[client-id|Client-ID]] ${CLI.clientId.slice(0, 8)}…, Berechtigung Expenses.ReadWrite. \"[[public-client-flows|Allow public client flows]]\" ist eingeschaltet: Entra akzeptiert den Device-Ablauf nur für Apps, die das erlauben.`,
    }],
    ["Expenses API", {
      en: "The same [[api|API]] as in the other flows. It does not care which flow produced a token, as long as the token is valid and meant for it.",
      de: "Dieselbe [[api|API]] wie in den anderen Abläufen. Es ist ihr egal, mit welchem Ablauf ein Token entstand, solange es gültig und für sie bestimmt ist.",
    }],
    [{ en: "Conditional Access (optional)", de: "Conditional Access (optional)" }, {
      en: "A [[conditional-access|Conditional Access]] policy with the condition \"Authentication flows\" can block the device code flow for everyone except the people and apps that need it.",
      de: "Eine [[conditional-access|Conditional-Access]]-Richtlinie mit der Bedingung \"Authentication flows\" kann den Device-Code-Ablauf für alle sperren, ausser für die Personen und Apps, die ihn brauchen.",
    }],
  ],

  glossary: {
    "device-flow": {
      term: { en: "Device authorization grant", de: "Device Authorization Grant" },
      full: { en: "Device code flow", de: "Device-Code-Ablauf" },
      text: {
        en: "The OAuth flow for devices without a browser ([[rfc|RFC]] 8628). The device gets a code to show, the person signs in on another device, and the first device collects the tokens by polling.",
        de: "Der OAuth-Ablauf für Geräte ohne Browser ([[rfc|RFC]] 8628). Das Gerät erhält einen Code zum Anzeigen, die Person meldet sich auf einem anderen Gerät an, und das erste Gerät holt die Tokens per Polling ab.",
      },
    },
    "user-code": {
      term: { en: "user_code vs. device_code", de: "user_code vs. device_code" },
      text: {
        en: "The user_code is short and meant for a human to type on another device. The device_code is long and secret and stays on the device: it is the pickup ticket for the tokens.",
        de: "Der user_code ist kurz und dafür gedacht, dass ein Mensch ihn auf einem anderen Gerät eintippt. Der device_code ist lang und geheim und bleibt auf dem Gerät: Er ist der Abholschein für die Tokens.",
      },
      why: {
        en: "Whoever holds the device_code receives the tokens. The user_code alone gets nobody anything.",
        de: "Wer den device_code hat, erhält die Tokens. Der user_code allein bringt niemandem etwas.",
      },
    },
    polling: {
      term: "Polling",
      text: {
        en: "Asking again and again at fixed intervals whether something is ready. Here the device asks Entra's token [[endpoint|endpoint]] every few seconds until the sign-in is done, declined or expired.",
        de: "Immer wieder in festen Abständen nachfragen, ob etwas bereit ist. Hier fragt das Gerät alle paar Sekunden am Token-Endpunkt von Entra nach, bis die Anmeldung fertig, abgelehnt oder abgelaufen ist.",
      },
    },
    "public-client-flows": {
      term: "Allow public client flows",
      text: {
        en: "A switch on an app registration. Only apps with it switched on may use flows like the device code flow, where the app cannot prove its identity.",
        de: "Ein Schalter in der App-Registrierung. Nur Apps, bei denen er eingeschaltet ist, dürfen Abläufe wie den Device-Code-Ablauf nutzen, bei denen die App ihre Identität nicht beweisen kann.",
      },
    },
    "device-code-phishing": {
      term: { en: "Device code phishing", de: "Device-Code-Phishing" },
      text: {
        en: "An attacker starts the flow and talks someone into entering the user_code. The victim signs in on the real Entra page, with [[mfa|MFA]], and the attacker's device receives the tokens.",
        de: "Ein Angreifer startet den Ablauf und bringt jemanden dazu, den user_code einzugeben. Das Opfer meldet sich auf der echten Seite von Entra an, mit [[mfa|MFA]], und das Gerät des Angreifers erhält die Tokens.",
      },
      why: {
        en: "There is no fake page to spot, and [[mfa|MFA]] does not help. Only enter a code that a device in front of you is showing.",
        de: "Es gibt keine gefälschte Seite, die man erkennen könnte, und [[mfa|MFA]] hilft nicht. Gib nur einen Code ein, den dir ein Gerät vor dir anzeigt.",
      },
    },
    ssh: {
      term: "SSH",
      full: "Secure Shell",
      text: {
        en: "A way to work in the terminal of another computer over an encrypted connection. There is only text there, no browser window.",
        de: "Ein Weg, über eine verschlüsselte Verbindung im Terminal eines anderen Computers zu arbeiten. Dort gibt es nur Text, kein Browserfenster.",
      },
    },
    msal: {
      term: "MSAL",
      full: "Microsoft Authentication Library",
      text: {
        en: "Microsoft's sign-in library for many languages. It runs the OAuth flows against Entra ID, so apps do not have to build the requests themselves.",
        de: "Die Anmelde-Bibliothek von Microsoft für viele Sprachen. Sie führt die OAuth-Abläufe mit Entra ID durch, damit Apps die Anfragen nicht selbst bauen müssen.",
      },
    },
    rfc: {
      term: "RFC",
      full: "Request for Comments",
      text: {
        en: "The numbered documents in which internet standards are published. OAuth 2.0 is [[rfc|RFC]] 6749; the device code flow is RFC 8628.",
        de: "Die nummerierten Dokumente, in denen Internet-Standards veröffentlicht werden. OAuth 2.0 ist [[rfc|RFC]] 6749; der Device-Code-Ablauf ist RFC 8628.",
      },
    },
    "http-400": {
      term: "400 Bad Request",
      text: {
        en: "An [[http|HTTP]] status code: the server could not fulfil the request as it was sent. In OAuth the body then says why, in the field error.",
        de: "Ein [[http|HTTP]]-Statuscode: Der Server konnte die Anfrage so nicht erfüllen. Bei OAuth steht im Feld error, warum.",
      },
    },
  },

  phases: [
    {
      id: "code",
      title: { en: "Get a code", de: "Code holen" },
      checkpoint: {
        have: {
          en: "The device that started the flow holds a secret pickup ticket (device_code) and a short code for a human (user_code).",
          de: "Das Gerät, das den Ablauf gestartet hat, hält einen geheimen Abholschein (device_code) und einen kurzen Code für einen Menschen (user_code).",
        },
        secured: [
          { en: "Neither code is worth anything yet: nobody has signed in.", de: "Noch ist keiner der beiden Codes etwas wert: Niemand hat sich angemeldet." },
          { en: "The codes expire after 15 minutes if nobody uses them.", de: "Die Codes verfallen nach 15 Minuten, wenn niemand sie benutzt." },
        ],
        missing: { en: "A person has to enter the user_code and sign in.", de: "Eine Person muss den user_code eingeben und sich anmelden." },
      },
    },
    {
      id: "signin",
      title: { en: "Sign in on another device", de: "Auf anderem Gerät anmelden" },
      checkpoint: {
        have: {
          en: "The code has reached a person. What she does on her phone decides whether the waiting device ever gets tokens.",
          de: "Der Code ist bei einer Person angekommen. Was sie auf ihrem Handy tut, entscheidet, ob das wartende Gerät je Tokens erhält.",
        },
        secured: [
          { en: "A password is only ever typed on a device with a real browser, never on the waiting device.", de: "Ein Passwort wird nur auf einem Gerät mit echtem Browser eingegeben, nie auf dem wartenden Gerät." },
          { en: "The waiting device gets nothing until someone signs in and confirms the code.", de: "Das wartende Gerät erhält nichts, bis sich jemand anmeldet und den Code bestätigt." },
        ],
        missing: { en: "Tokens for the waiting device.", de: "Tokens für das wartende Gerät." },
      },
    },
    {
      id: "tokens",
      title: { en: "Get tokens", de: "Tokens holen" },
      checkpoint: {
        have: {
          en: "The waiting device got Entra's final answer: tokens if the sign-in was confirmed, an error otherwise.",
          de: "Das wartende Gerät hat die endgültige Antwort von Entra: Tokens, wenn die Anmeldung bestätigt wurde, sonst einen Fehler.",
        },
        secured: [{ en: "Tokens only ever go to whoever holds the secret device_code.", de: "Tokens gehen immer nur an den, der den geheimen device_code hält." }],
        missing: {
          en: "The [[api|API]] call. And one gap remains: nothing proves that the person who entered the code started the flow herself.",
          de: "Der [[api|API]]-Aufruf. Und eine Lücke bleibt: Nichts beweist, dass die Person, die den Code eingegeben hat, den Ablauf selbst gestartet hat.",
        },
      },
    },
    {
      id: "call",
      title: { en: "Call the [[api|API]]", de: "[[api|API]] aufrufen" },
      checkpoint: {
        have: { en: "The [[api|API]] answered a request made with Mia's token.", de: "Die [[api|API]] hat eine Anfrage mit Mias Token beantwortet." },
        secured: [{ en: "The token is genuine, unexpired and issued for this [[api|API]].", de: "Das Token ist echt, nicht abgelaufen und für diese [[api|API]] ausgestellt." }],
        missing: "",
      },
    },
  ],

  checklist: [
    { id: "expiry", label: { en: "An unused code expires after 15 minutes", de: "Ein unbenutzter Code verfällt nach 15 Minuten" } },
    { id: "pw", label: { en: "The password is never typed on the device", de: "Das Passwort wird nie auf dem Gerät eingegeben" } },
    { id: "authn", label: { en: "Entra has verified who signed in", de: "Entra hat geprüft, wer sich angemeldet hat" } },
    { id: "holder", label: { en: "Only the holder of the device_code gets tokens", de: "Nur wer den device_code hält, erhält Tokens" } },
    { id: "valid", label: { en: "The API only accepts genuine tokens meant for it", de: "Die API akzeptiert nur echte Tokens, die für sie bestimmt sind" } },
  ],

  summary: {
    achieved: {
      en: "Whoever started the flow received tokens for the person who entered the code, and that person never typed a password into the device. With Mia at the terminal, that is exactly what she wanted. In the phishing run, the attacker got them.",
      de: "Wer den Ablauf gestartet hat, erhielt Tokens für die Person, die den Code eingegeben hat, und diese Person hat nie ein Passwort in das Gerät getippt. Sitzt Mia selbst am Terminal, ist das genau, was sie wollte. Im Phishing-Durchlauf hat sie der Angreifer bekommen.",
    },
    protects: [
      { en: "Passwords typed into devices that are hard to trust or awkward to type on", de: "Passwörter, die in schwer vertrauenswürdige oder mühsam bedienbare Geräte getippt werden" },
      { en: "Someone else collecting the tokens without the secret device_code", de: "Jemand anderes, der die Tokens ohne den geheimen device_code abholt" },
      { en: "Codes lying around forever (they expire after 15 minutes)", de: "Codes, die ewig herumliegen (sie verfallen nach 15 Minuten)" },
    ],
    doesNot: {
      en: "[[device-code-phishing|Phishing]]. Nothing proves that the person who enters the user_code started the flow herself. An attacker can start it and send the code to a victim, who then signs the attacker in. That is why many companies block the device code flow with [[conditional-access|Conditional Access]] wherever they do not need it.",
      de: "[[device-code-phishing|Phishing]]. Nichts beweist, dass die Person, die den user_code eingibt, den Ablauf selbst gestartet hat. Ein Angreifer kann ihn starten und den Code einem Opfer schicken, das dann den Angreifer anmeldet. Darum sperren viele Firmen den Device-Code-Ablauf mit [[conditional-access|Conditional Access]] überall dort, wo sie ihn nicht brauchen.",
    },
  },

  async build(ctx, o) {
    const scenario = SCENARIOS[o.scenario] || SCENARIOS.success;
    const phishing = scenario === SCENARIOS.phishing;
    const dev = phishing ? "phisher" : "cli";
    const devName = phishing ? { en: "The attacker", de: "Der Angreifer" } : { en: "The [[cli|CLI]]", de: "Das [[cli|CLI]]" };
    // Picks the CLI or attacker wording for both languages.
    const pick = (cli, att) => (phishing ? att : cli);
    const mia = users.mia;
    const now = nowSeconds();
    const key = ctx.keys.entra;
    const userCode = makeUserCode();
    const deviceCode = makeDeviceCode();
    const at = await userAccessToken(key, { user: mia, azp: CLI.clientId, azpacr: "0", now });
    const rt = opaqueRefreshToken();
    const host = "login.microsoftonline.com";
    const tokenUrl = `/${WORLD.tenantId}/oauth2/v2.0/token`;
    const message = `To sign in, use a web browser to open the page ${VERIFICATION_URI} and enter the code ${userCode} to authenticate.`;
    const lineBreaks = { en: "Line breaks added for readability.", de: "Zeilenumbrüche zur Lesbarkeit eingefügt." };
    const simplified = { en: "Simplified.", de: "Vereinfacht." };

    const steps = [];
    const add = (s) => steps.push(s);

    const devicecodeRequest = () =>
      request({
        method: "POST",
        url: `/${WORLD.tenantId}/oauth2/v2.0/devicecode`,
        host,
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formBody({ client_id: CLI.clientId, scope: enc(SCOPES) }),
      });
    const devicecodeFields = [
      { name: "/8f2c…/oauth2/v2.0/devicecode", text: { en: "Entra's device authorization [[endpoint|endpoint]] for this [[tenant]].", de: "Der Device-Endpunkt von Entra für diesen [[tenant|Tenant]]." } },
      { name: "client_id", text: { en: `Which app is asking: the [[client-id|client ID]] of the ${CLI.name}. Not a secret.`, de: `Welche App fragt: die [[client-id|Client-ID]] des ${CLI.name}. Kein Geheimnis.` } },
      { name: "scope", text: { en: "The permissions requested: call the Expenses API as the user, plus offline_access for a refresh token. See [[scope]].", de: "Die verlangten Berechtigungen: die Expenses API als die Person aufrufen, dazu offline_access für ein Refresh Token. Siehe [[scope|Scope]]." } },
    ];
    const pollRequest = () =>
      request({
        method: "POST",
        url: tokenUrl,
        host,
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formBody({ grant_type: enc(GRANT), client_id: CLI.clientId, device_code: short(deviceCode, 40) }),
      });
    const pollFields = [
      { name: "/8f2c…/oauth2/v2.0/token", text: { en: "Entra's [[token-endpoint|token endpoint]], the same one every flow uses to hand out tokens.", de: "Der [[token-endpoint|Token-Endpunkt]] von Entra, derselbe, über den jeder Ablauf Tokens ausgibt." } },
      { name: "grant_type", text: { en: "urn:ietf:params:oauth:grant-type:device_code: \"I am collecting the tokens for a device code.\" (%3A is the [[url|URL]] encoding of a colon.)", de: "urn:ietf:params:oauth:grant-type:device_code: \"Ich hole die Tokens für einen Device Code ab.\" (%3A ist die [[url|URL]]-Codierung eines Doppelpunkts.)" } },
      { name: "client_id", text: { en: "The same app as in the first request.", de: "Dieselbe App wie in der ersten Anfrage." } },
      { name: "device_code", text: { en: "The secret pickup ticket. It alone links this request to the sign-in on the phone.", de: "Der geheime Abholschein. Er allein verbindet diese Anfrage mit der Anmeldung auf dem Handy." } },
    ];
    const errorResponse = (error, description) =>
      response({ status: "400 Bad Request", headers: { "Content-Type": "application/json" }, body: json({ error, error_description: description }) });

    // Phase 1: get a code.
    if (phishing) {
      add({
        phase: "code",
        from: "phisher",
        to: "entra",
        kind: "request",
        channel: "back",
        label: "POST /devicecode",
        carries: "client_id, scope",
        title: { en: "An attacker starts a device code sign-in on their own machine.", de: "Ein Angreifer startet auf seinem eigenen Rechner eine Device-Code-Anmeldung." },
        detail: {
          en: `The attacker uses the [[client-id|client ID]] of the ${CLI.name}. The ID of a [[public-client|public client]] is no secret: it is in every request, so anyone can start a device flow for it. Attackers like to pick well-known apps whose name looks trustworthy.`,
          de: `Der Angreifer verwendet die [[client-id|Client-ID]] des ${CLI.name}. Die ID eines [[public-client|Public Client]] ist kein Geheimnis: Sie steht in jeder Anfrage, also kann jeder einen Device-Ablauf dafür starten. Angreifer wählen gern bekannte Apps, deren Name vertrauenswürdig wirkt.`,
        },
        wire: devicecodeRequest(),
        wireNote: lineBreaks,
        fields: devicecodeFields,
        reaction: {
          en: "Entra cannot tell an attacker from a real user here: nobody has signed in yet.",
          de: "Entra kann hier einen Angreifer nicht von einer echten Person unterscheiden: Noch hat sich niemand angemeldet.",
        },
        achieved: { en: "The attacker has started a perfectly normal flow.", de: "Der Angreifer hat einen ganz normalen Ablauf gestartet." },
        terms: ["device-flow", "device-code-phishing", "client-id"],
        outcome: "error",
      });
    } else {
      add({
        phase: "code",
        from: "user",
        to: "cli",
        kind: "user",
        label: { en: `runs ${CLI.command}`, de: `startet ${CLI.command}` },
        title: { en: `Mia types "${CLI.command}" into a terminal on a remote server.`, de: `Mia tippt "${CLI.command}" in ein Terminal auf einem entfernten Server.` },
        detail: {
          en: "She is connected over [[ssh|SSH]]. On that server there is no browser that could show Entra's sign-in page or receive a [[redirect]], so authorization code + [[pkce|PKCE]] is not an option.",
          de: "Sie ist über [[ssh|SSH]] verbunden. Auf diesem Server gibt es keinen Browser, der die Anmeldeseite von Entra zeigen oder einen [[redirect|Redirect]] empfangen könnte, also kommt Authorization Code + [[pkce|PKCE]] nicht in Frage.",
        },
        achieved: { en: "Starting point: a tool without a browser wants to act for Mia.", de: "Ausgangslage: Ein Tool ohne Browser will für Mia handeln." },
        terms: ["resource-owner", "cli", "ssh"],
      });
      add({
        phase: "code",
        from: "cli",
        to: "entra",
        kind: "request",
        channel: "back",
        label: "POST /devicecode",
        carries: "client_id, scope",
        title: { en: "The [[cli|CLI]] asks Entra for a code.", de: "Das [[cli|CLI]] fragt Entra nach einem Code." },
        detail: {
          en: "A direct [[http|HTTPS]] request to the device authorization [[endpoint|endpoint]]. It names only the app (client_id) and the permissions it wants ([[scope|scope]]). There is no secret: the [[cli|CLI]] is a [[public-client|public client]].",
          de: "Eine direkte [[http|HTTPS]]-Anfrage an den Device-Endpunkt. Sie nennt nur die App (client_id) und die gewünschten Berechtigungen ([[scope|scope]]). Ein Geheimnis gibt es nicht: Das [[cli|CLI]] ist ein [[public-client|Public Client]].",
        },
        wire: devicecodeRequest(),
        wireNote: lineBreaks,
        fields: devicecodeFields,
        reaction: {
          en: "Entra checks that the app exists and may ask for these [[scope|scopes]]. Whether the app allows public client flows is checked when the code is redeemed at the token [[endpoint|endpoint]].",
          de: "Entra prüft, ob die App existiert und diese [[scope|Scopes]] verlangen darf. Ob die App Public-Client-Abläufe erlaubt, prüft Entra beim Einlösen am Token-Endpunkt.",
        },
        achieved: { en: "Entra knows which app wants which permissions, for whoever will sign in.", de: "Entra weiss, welche App welche Berechtigungen will, für wen auch immer sich anmelden wird." },
        terms: ["device-flow", "public-client", "public-client-flows", "scope"],
      });
    }

    add({
      phase: "code",
      from: "entra",
      to: dev,
      kind: "response",
      channel: "back",
      label: "200: device_code, user_code",
      holds: { [dev]: ["device_code", "user_code"], entra: ["device_code", "user_code"] },
      carries: "device_code, user_code, verification_uri",
      title: { en: "Entra answers with two codes: a long secret one and a short one for a human.", de: "Entra antwortet mit zwei Codes: einem langen geheimen und einem kurzen für einen Menschen." },
      detail: {
        en: "The device_code stays on the device and is the pickup ticket for the tokens. The user_code is meant to be read and typed by a person, at the address in verification_uri. Both expire after 15 minutes.",
        de: "Der device_code bleibt auf dem Gerät und ist der Abholschein für die Tokens. Der user_code ist dafür da, dass ein Mensch ihn liest und eintippt, unter der Adresse in verification_uri. Beide verfallen nach 15 Minuten.",
      },
      wire: response({
        status: "200 OK",
        headers: { "Content-Type": "application/json" },
        body: json({
          user_code: userCode,
          device_code: short(deviceCode, 32),
          verification_uri: VERIFICATION_URI,
          expires_in: EXPIRES_IN,
          interval: INTERVAL,
          message,
        }),
      }),
      wireNote: {
        en: `interval ${INTERVAL} and the address ${VERIFICATION_URI} are typical values from Entra. A client must use whatever the response says, not hard-code them.`,
        de: `interval ${INTERVAL} und die Adresse ${VERIFICATION_URI} sind typische Werte von Entra. Ein Client muss nehmen, was in der Antwort steht, statt sie fest einzubauen.`,
      },
      fields: [
        { name: "device_code", text: { en: "Long and secret. Never shown to anyone. Whoever holds it can collect the tokens once someone has signed in.", de: "Lang und geheim. Wird nie jemandem gezeigt. Wer ihn hat, kann die Tokens abholen, sobald sich jemand angemeldet hat." } },
        { name: "user_code", text: { en: "Short, for a human to type. On its own it gets nobody any tokens.", de: "Kurz, zum Eintippen durch einen Menschen. Allein bringt er niemandem Tokens." } },
        { name: "verification_uri", text: { en: "The web page where the person types the user_code, on any device with a browser.", de: "Die Webseite, auf der die Person den user_code eintippt, auf irgendeinem Gerät mit Browser." } },
        { name: "expires_in", text: { en: "Seconds until both codes expire: 900 = 15 minutes.", de: "Sekunden, bis beide Codes verfallen: 900 = 15 Minuten." } },
        { name: "interval", text: { en: "Seconds the device must wait between two polls. Asking faster gets the answer slow_down.", de: "Sekunden, die das Gerät zwischen zwei Abfragen warten muss. Wer schneller fragt, erhält die Antwort slow_down." } },
        { name: "message", text: { en: "A ready-made sentence for the device to display, with address and code.", de: "Ein fertiger Satz, den das Gerät anzeigen kann, mit Adresse und Code." } },
      ],
      achieved: pick(
        { en: "The [[cli|CLI]] holds a secret pickup ticket (device_code) and a short code for the human (user_code).", de: "Das [[cli|CLI]] hält einen geheimen Abholschein (device_code) und einen kurzen Code für den Menschen (user_code)." },
        { en: "The attacker holds the secret device_code and a short code to pass on.", de: "Der Angreifer hält den geheimen device_code und einen kurzen Code zum Weitergeben." }
      ),
      terms: ["user-code"],
      secures: ["expiry"],
      tokens: [
        { label: "device_code", kind: "opaque", value: deviceCode, note: { en: "Secret. Never shown to the user. Whoever holds it can collect the tokens.", de: "Geheim. Wird der Person nie gezeigt. Wer ihn hat, kann die Tokens abholen." } },
        { label: "user_code", kind: "opaque", value: userCode, note: { en: "Short and meant for a human. On its own it gets nobody any tokens.", de: "Kurz und für einen Menschen gedacht. Allein bringt er niemandem Tokens." } },
      ],
    });

    if (phishing) {
      add({
        phase: "code",
        from: "phisher",
        to: "user",
        kind: "user",
        label: { en: "email with the user_code", de: "E-Mail mit dem user_code" },
        holds: { user: ["user_code"] },
        carries: "user_code, verification_uri",
        title: { en: "The attacker emails Mia: \"Please confirm your sign-in\".", de: "Der Angreifer mailt Mia: \"Bitte bestätigen Sie Ihre Anmeldung\"." },
        detail: {
          en: `The mail looks like a notice from IT: "Please confirm your access to the expense system. Open ${VERIFICATION_URI} and enter ${userCode}." The link is genuine. That is what makes this attack work: there is no fake page to spot. The code expires in 15 minutes, so the mail urges her to act now.`,
          de: `Die Mail sieht aus wie eine Mitteilung der IT: "Bitte bestätigen Sie Ihren Zugang zum Spesensystem. Öffnen Sie ${VERIFICATION_URI} und geben Sie ${userCode} ein." Der Link ist echt. Genau deshalb funktioniert der Angriff: Es gibt keine gefälschte Seite, die man erkennen könnte. Der Code verfällt in 15 Minuten, darum drängt die Mail zur Eile.`,
        },
        achieved: { en: "Mia holds the attacker's user_code and believes it is hers.", de: "Mia hat den user_code des Angreifers und hält ihn für ihren eigenen." },
        outcome: "error",
      });
    } else {
      add({
        phase: "code",
        from: "cli",
        to: "user",
        kind: "user",
        label: { en: "shows URL and code", de: "zeigt URL und Code" },
        holds: { user: ["user_code"] },
        carries: "user_code, verification_uri",
        title: { en: "The [[cli|CLI]] prints Entra's message: which address to open and which code to type.", de: "Das [[cli|CLI]] gibt die Meldung von Entra aus: welche Adresse zu öffnen und welcher Code einzugeben ist." },
        detail: {
          en: "Only the user_code is shown. The device_code never leaves the [[cli|CLI]]. Mia reads the code from the terminal she is sitting at, so she knows exactly which sign-in it belongs to.",
          de: "Nur der user_code wird angezeigt. Der device_code verlässt das [[cli|CLI]] nie. Mia liest den Code vom Terminal ab, vor dem sie sitzt, und weiss also genau, zu welcher Anmeldung er gehört.",
        },
        wire: `$ ${CLI.command}\n${message}`,
        wireNote: { en: "What Mia sees in her terminal.", de: "Was Mia in ihrem Terminal sieht." },
        achieved: { en: "Mia knows where to go and which code to type.", de: "Mia weiss, wohin sie gehen und welchen Code sie eintippen muss." },
      });
    }

    // Phase 2: poll and sign in on the phone.
    add({
      phase: "signin",
      from: dev,
      to: "entra",
      kind: "request",
      channel: "back",
      label: { en: "POST /token (poll 1)", de: "POST /token (Abfrage 1)" },
      carries: "device_code",
      title: {
        en: `${devName.en} starts asking the token [[endpoint|endpoint]] whether the sign-in is done.`,
        de: `${devName.de} beginnt, am Token-Endpunkt nachzufragen, ob die Anmeldung fertig ist.`,
      },
      detail: {
        en: `It sends the device_code, then waits ${INTERVAL} seconds (interval) before asking again. This is called [[polling]].`,
        de: `Es schickt den device_code und wartet dann ${INTERVAL} Sekunden (interval), bevor es wieder fragt. Das nennt man [[polling|Polling]].`,
      },
      wire: pollRequest(),
      wireNote: lineBreaks,
      fields: pollFields,
      achieved: { en: `${devName.en} is waiting.`, de: `${devName.de} wartet.` },
      terms: ["polling", "token-endpoint"],
    });
    add({
      phase: "signin",
      from: "entra",
      to: dev,
      kind: "response",
      channel: "back",
      label: "400 authorization_pending",
      title: { en: "Entra answers: not yet.", de: "Entra antwortet: noch nicht." },
      detail: {
        en: "A [[http-400|400]] answer with authorization_pending, error code [[aadsts|AADSTS70016]] (sign-in still pending): nobody has entered the code yet, keep waiting. [[rfc|RFC]] 8628 also defines slow_down: the device asks too often and must add 5 seconds to its interval.",
        de: "Eine [[http-400|400]]-Antwort mit authorization_pending, Fehlercode [[aadsts|AADSTS70016]] (Anmeldung noch ausstehend): Noch hat niemand den Code eingegeben, weiter warten. [[rfc|RFC]] 8628 kennt ausserdem slow_down: Das Gerät fragt zu oft und muss sein Intervall um 5 Sekunden verlängern.",
      },
      wire: errorResponse("authorization_pending", "AADSTS70016: OAuth 2.0 device flow error. Authorization is pending. Continue polling."),
      achieved: {
        en: `${devName.en} keeps waiting, ${INTERVAL} seconds between polls.`,
        de: `${devName.de} wartet weiter, ${INTERVAL} Sekunden zwischen den Abfragen.`,
      },
      terms: ["http-400", "aadsts"],
    });

    if (scenario === SCENARIOS.expired) {
      add({
        phase: "signin",
        from: "cli",
        to: "cli",
        kind: "internal",
        label: { en: "keeps polling for 15 min", de: "fragt 15 Min. lang nach" },
        title: { en: "Nobody enters the code. The [[cli|CLI]] keeps polling and gets authorization_pending every time.", de: "Niemand gibt den Code ein. Das [[cli|CLI]] fragt weiter nach und erhält jedes Mal authorization_pending." },
        detail: {
          en: "Maybe Mia went to lunch. The codes are only valid for 15 minutes (expires_in), so this cannot go on forever.",
          de: "Vielleicht ist Mia zum Mittagessen gegangen. Die Codes gelten nur 15 Minuten (expires_in), also geht das nicht ewig so weiter.",
        },
        achieved: { en: "15 minutes pass without a sign-in.", de: "15 Minuten vergehen ohne Anmeldung." },
      });
      add({
        phase: "signin",
        from: "cli",
        to: "entra",
        kind: "request",
        channel: "back",
        label: { en: "POST /token (last poll)", de: "POST /token (letzte Abfrage)" },
        carries: "device_code",
        title: { en: "After 15 minutes the [[cli|CLI]] polls one last time.", de: "Nach 15 Minuten fragt das [[cli|CLI]] ein letztes Mal nach." },
        detail: { en: "Same request as before.", de: "Dieselbe Anfrage wie zuvor." },
        wire: pollRequest(),
        wireNote: lineBreaks,
        achieved: { en: "Entra checks the age of the device_code.", de: "Entra prüft das Alter des device_code." },
      });
      add({
        phase: "signin",
        from: "entra",
        to: "cli",
        kind: "response",
        channel: "back",
        label: "400 expired_token",
        title: { en: "Entra answers expired_token: the codes are dead. The [[cli|CLI]] stops and must start over.", de: "Entra antwortet expired_token: Die Codes sind verfallen. Das [[cli|CLI]] hört auf und muss von vorn beginnen." },
        detail: {
          en: "Error code [[aadsts|AADSTS70019]] (code expired). Both the device_code and the user_code are now worthless. The short lifetime also limits phishing: an attacker's code must be used within 15 minutes.",
          de: "Fehlercode [[aadsts|AADSTS70019]] (Code abgelaufen). Der device_code und der user_code sind jetzt wertlos. Die kurze Lebensdauer begrenzt auch Phishing: Der Code eines Angreifers muss innert 15 Minuten benutzt werden.",
        },
        wire: errorResponse("expired_token", "AADSTS70019: Verification code expired."),
        achieved: { en: "Entra turned the expired code away; the flow ended without tokens.", de: "Entra hat den abgelaufenen Code abgewiesen; der Ablauf endete ohne Tokens." },
        outcome: "error",
        end: true,
      });
      return steps;
    }

    add({
      phase: "signin",
      from: "user",
      to: "phone",
      kind: "user",
      label: { en: "opens microsoft.com/devicelogin", de: "öffnet microsoft.com/devicelogin" },
      title: pick(
        { en: "Mia picks up her phone and opens the address the [[cli|CLI]] showed.", de: "Mia nimmt ihr Handy und öffnet die Adresse, die das [[cli|CLI]] angezeigt hat." },
        { en: "Mia opens the link from the mail on her phone.", de: "Mia öffnet den Link aus der Mail auf ihrem Handy." }
      ),
      detail: {
        en: "A second device with a real browser. It has its own session with Entra, independent of the device that is waiting.",
        de: "Ein zweites Gerät mit echtem Browser. Es hat eine eigene Sitzung bei Entra, unabhängig vom wartenden Gerät.",
      },
      achieved: { en: "Mia is on Entra's genuine page for entering the code.", de: "Mia ist auf der echten Seite von Entra, auf der man den Code eingibt." },
    });
    add({
      phase: "signin",
      from: "user",
      to: "entra",
      via: "phone",
      kind: "user",
      label: { en: "enters the user_code", de: "gibt den user_code ein" },
      carries: "user_code",
      title: { en: `Mia types ${userCode} on the phone.`, de: `Mia tippt ${userCode} auf dem Handy ein.` },
      detail: {
        en: "Entra looks up which waiting device flow this user_code belongs to, and with it which app started the flow and which permissions it asked for.",
        de: "Entra sucht, zu welchem wartenden Device-Ablauf dieser user_code gehört, und damit, welche App den Ablauf gestartet hat und welche Berechtigungen sie will.",
      },
      wire: request({ method: "POST", url: "/common/oauth2/deviceauth", host, headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: `otc=${userCode}` }),
      wireNote: { en: "Simplified. The real page uses several internal requests.", de: "Vereinfacht. Die echte Seite verwendet mehrere interne Anfragen." },
      reaction: {
        en: "Entra finds the waiting flow. A mistyped user_code would get an error right here on the code entry page, and Mia could try again.",
        de: "Entra findet den wartenden Ablauf. Ein vertippter user_code ergäbe gleich hier auf der Eingabeseite einen Fehler, und Mia könnte es nochmals versuchen.",
      },
      achieved: pick(
        { en: "Mia's phone is now tied to the [[cli|CLI]]'s flow.", de: "Mias Handy ist jetzt mit dem Ablauf des [[cli|CLI]] verbunden." },
        { en: "Mia's phone is now tied to the attacker's flow.", de: "Mias Handy ist jetzt mit dem Ablauf des Angreifers verbunden." }
      ),
    });
    add({
      phase: "signin",
      from: dev,
      to: "entra",
      kind: "request",
      channel: "back",
      label: { en: "POST /token (poll 2)", de: "POST /token (Abfrage 2)" },
      carries: "device_code",
      title: {
        en: `${devName.en} polls again while Mia is still busy on the phone.`,
        de: `${devName.de} fragt wieder nach, während Mia noch auf dem Handy beschäftigt ist.`,
      },
      detail: {
        en: `${INTERVAL} seconds have passed. The answer is the same as before: authorization_pending (not yet).`,
        de: `${INTERVAL} Sekunden sind vergangen. Die Antwort ist dieselbe wie vorher: authorization_pending (noch nicht).`,
      },
      wire: pollRequest(),
      wireNote: lineBreaks,
      achieved: { en: "Still waiting.", de: "Es wartet weiter." },
    });
    add({
      phase: "signin",
      from: "entra",
      to: "user",
      via: "phone",
      kind: "response",
      label: { en: "Signing in to Expenses CLI?", de: "Anmeldung bei Expenses CLI?" },
      title: { en: `Entra asks: are you trying to sign in to ${CLI.name}?`, de: `Entra fragt: Versuchen Sie, sich bei ${CLI.name} anzumelden?` },
      detail: pick(
        {
          en: "Entra names the app that started the flow. Mia started it herself a minute ago in her terminal, so she continues.",
          de: "Entra nennt die App, die den Ablauf gestartet hat. Mia hat ihn vor einer Minute selbst im Terminal gestartet, also macht sie weiter.",
        },
        {
          en: "This is the moment to stop: no device in front of Mia is showing her this code. But the question sounds reasonable, the page is genuine, and she does use the expense system, so she continues.",
          de: "Das wäre der Moment, aufzuhören: Kein Gerät vor Mia zeigt ihr diesen Code. Aber die Frage klingt vernünftig, die Seite ist echt, und Mia nutzt das Spesensystem tatsächlich, also macht sie weiter.",
        }
      ),
      wire: response({ status: "200 OK", headers: { "Content-Type": "text/html" }, body: `<!-- Entra ID: "Are you trying to sign in to ${CLI.name}?" Continue / Cancel -->` }),
      wireNote: {
        en: "Simplified. Depending on the account and session, Entra may ask this before or after the sign-in.",
        de: "Vereinfacht. Je nach Konto und Sitzung stellt Entra diese Frage vor oder nach der Anmeldung.",
      },
      achieved: { en: "Mia sees which app is asking for her account.", de: "Mia sieht, welche App ihr Konto haben will." },
      terms: phishing ? ["device-code-phishing"] : undefined,
      outcome: phishing ? "error" : undefined,
    });

    if (scenario === SCENARIOS.declined) {
      add({
        phase: "signin",
        from: "user",
        to: "entra",
        via: "phone",
        kind: "user",
        label: { en: "Cancel", de: "Abbrechen" },
        title: { en: "Mia changes her mind and taps Cancel.", de: "Mia überlegt es sich anders und tippt auf Abbrechen." },
        detail: {
          en: "Perhaps she typed the command on the wrong server. Entra marks the waiting flow as declined.",
          de: "Vielleicht hat sie den Befehl auf dem falschen Server eingegeben. Entra markiert den wartenden Ablauf als abgelehnt.",
        },
        achieved: { en: "Entra knows the person with the code said no.", de: "Entra weiss, dass die Person mit dem Code abgelehnt hat." },
      });
      add({
        phase: "tokens",
        from: "cli",
        to: "entra",
        kind: "request",
        channel: "back",
        label: { en: "POST /token (poll 3)", de: "POST /token (Abfrage 3)" },
        carries: "device_code",
        title: { en: "The [[cli|CLI]] polls again.", de: "Das [[cli|CLI]] fragt wieder nach." },
        detail: { en: "It does not know yet what happened on the phone.", de: "Es weiss noch nicht, was auf dem Handy passiert ist." },
        wire: pollRequest(),
        wireNote: lineBreaks,
        achieved: { en: "Entra has an answer this time.", de: "Diesmal hat Entra eine Antwort." },
      });
      add({
        phase: "tokens",
        from: "entra",
        to: "cli",
        kind: "response",
        channel: "back",
        label: "400 authorization_declined",
        title: { en: "Entra answers authorization_declined. The [[cli|CLI]] stops polling and reports that the sign-in was cancelled.", de: "Entra antwortet authorization_declined. Das [[cli|CLI]] hört auf nachzufragen und meldet, dass die Anmeldung abgebrochen wurde." },
        detail: {
          en: "authorization_declined means: the person said no. The device_code is now worthless. [[rfc|RFC]] 8628 calls this error access_denied; Entra uses authorization_declined.",
          de: "authorization_declined heisst: Die Person hat abgelehnt. Der device_code ist jetzt wertlos. [[rfc|RFC]] 8628 nennt diesen Fehler access_denied; Entra verwendet authorization_declined.",
        },
        wire: errorResponse("authorization_declined", "The end user denied the authorization request."),
        wireNote: { en: "error_description simplified.", de: "error_description vereinfacht." },
        achieved: { en: "The flow ended without tokens, by Mia's decision.", de: "Der Ablauf endete ohne Tokens, auf Mias Entscheid." },
        outcome: "error",
        end: true,
      });
      return steps;
    }

    add({
      phase: "signin",
      from: "user",
      to: "entra",
      via: "phone",
      kind: "user",
      label: { en: "credentials + MFA", de: "Anmeldedaten + MFA" },
      carries: { en: "password or passkey", de: "Passwort oder Passkey" },
      title: { en: "Mia signs in on her phone, with [[mfa|MFA]].", de: "Mia meldet sich auf ihrem Handy an, mit [[mfa|MFA]]." },
      detail: pick(
        {
          en: "Password, passkey or authenticator app, as Entra's rules demand ([[mfa|MFA]], [[conditional-access|Conditional Access]]). Often the phone already has a session at Entra and this is just a tap.",
          de: "Passwort, Passkey oder Authenticator-App, wie es die Regeln von Entra verlangen ([[mfa|MFA]], [[conditional-access|Conditional Access]]). Oft hat das Handy schon eine Sitzung bei Entra, und es braucht nur einen Tipp.",
        },
        {
          en: "[[mfa|MFA]] does not help here: Mia passes it herself, on the genuine page. The attacker never needs her password or her second factor.",
          de: "[[mfa|MFA]] hilft hier nicht: Mia besteht sie selbst, auf der echten Seite. Der Angreifer braucht weder ihr Passwort noch ihren zweiten Faktor.",
        }
      ),
      wire: request({ method: "POST", url: "/common/login", host, headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: `login=${enc(mia.upn)}\n&passwd=••••••••` }),
      wireNote: { en: "Simplified. The real sign-in page uses several internal requests.", de: "Vereinfacht. Die echte Anmeldeseite verwendet mehrere interne Anfragen." },
      achieved: pick(
        { en: "Mia proved who she is, on a device with a real browser.", de: "Mia hat bewiesen, wer sie ist, auf einem Gerät mit echtem Browser." },
        { en: "Mia proved who she is, on the genuine page, for the attacker's flow.", de: "Mia hat bewiesen, wer sie ist, auf der echten Seite, für den Ablauf des Angreifers." }
      ),
      terms: ["mfa", "conditional-access"],
      secures: ["pw"],
    });

    if (scenario === SCENARIOS.blocked) {
      add({
        phase: "signin",
        from: "entra",
        to: "entra",
        kind: "internal",
        label: { en: "Conditional Access: block", de: "Conditional Access: sperren" },
        title: { en: "Entra checks its Conditional Access rules. One of them blocks the device code flow.", de: "Entra prüft seine Conditional-Access-Regeln. Eine davon sperrt den Device-Code-Ablauf." },
        detail: {
          en: "Example Corp has a policy with the condition \"Authentication flows → Device code flow\" and the action Block. Mia's credentials are fine; the flow itself is not allowed.",
          de: "Example Corp hat eine Richtlinie mit der Bedingung \"Authentication flows → Device code flow\" und der Aktion Block. Mias Anmeldedaten sind in Ordnung; der Ablauf selbst ist nicht erlaubt.",
        },
        achieved: { en: "Entra has verified Mia, and refuses anyway.", de: "Entra hat Mia geprüft und lehnt trotzdem ab." },
        terms: ["conditional-access"],
        secures: ["authn"],
        outcome: "error",
      });
      add({
        phase: "signin",
        from: "entra",
        to: "user",
        via: "phone",
        kind: "response",
        label: { en: "error AADSTS53003", de: "Fehler AADSTS53003" },
        title: { en: "Mia sees an error on her phone. The [[cli|CLI]] never gets tokens.", de: "Mia sieht auf dem Handy einen Fehler. Das [[cli|CLI]] erhält nie Tokens." },
        detail: {
          en: "[[aadsts|AADSTS53003]] (blocked by Conditional Access). The rule blocks the flow for every attacker too, which is why companies use it. Exceptions go to the few people and devices that really need the device code flow. The [[cli|CLI]]'s polling ends with an error or when the code expires. If such a session was allowed earlier and the rule came later, a later refresh of that session fails with [[aadsts|AADSTS530036]] (refresh refused by the same rule).",
          de: "[[aadsts|AADSTS53003]] (durch Conditional Access gesperrt). Die Regel sperrt den Ablauf auch für jeden Angreifer, darum setzen Firmen sie ein. Ausnahmen gibt es nur für die wenigen Personen und Geräte, die den Device-Code-Ablauf wirklich brauchen. Die Abfragen des [[cli|CLI]] enden mit einem Fehler oder wenn der Code verfällt. Wurde eine solche Sitzung früher erlaubt und kam die Regel später, scheitert eine spätere Erneuerung dieser Sitzung mit [[aadsts|AADSTS530036]] (Erneuerung von derselben Regel abgelehnt).",
        },
        wire: response({ status: "200 OK", headers: { "Content-Type": "text/html" }, body: "AADSTS53003: Access has been blocked by Conditional Access policies." }),
        wireNote: { en: "Error text simplified.", de: "Fehlertext vereinfacht." },
        achieved: { en: "The device code flow is closed for this [[tenant|tenant]], for Mia and for any attacker.", de: "Der Device-Code-Ablauf ist für diesen [[tenant|Tenant]] geschlossen, für Mia und für jeden Angreifer." },
        terms: ["aadsts"],
        outcome: "error",
        end: true,
      });
      return steps;
    }

    add({
      phase: "signin",
      from: "entra",
      to: "entra",
      kind: "internal",
      label: { en: "approve the device_code", de: "device_code freigeben" },
      holds: { entra: [{ en: "session: Mia", de: "Sitzung: Mia" }, { en: "device_code approved", de: "device_code freigegeben" }] },
      title: { en: "Entra checks the sign-in and marks the waiting device_code as approved for Mia.", de: "Entra prüft die Anmeldung und markiert den wartenden device_code als für Mia freigegeben." },
      detail: {
        en: "From now on, the next poll with this device_code gets tokens for Mia. Entra has no idea which physical device holds the device_code; it only knows the code.",
        de: "Ab jetzt erhält die nächste Abfrage mit diesem device_code Tokens für Mia. Entra hat keine Ahnung, welches Gerät den device_code hält; es kennt nur den Code.",
      },
      achieved: pick(
        { en: "The [[cli|CLI]]'s device_code is now worth tokens for Mia.", de: "Der device_code des [[cli|CLI]] ist jetzt Tokens für Mia wert." },
        { en: "The attacker's device_code is now worth tokens for Mia.", de: "Der device_code des Angreifers ist jetzt Tokens für Mia wert." }
      ),
      secures: ["authn"],
      outcome: phishing ? "error" : undefined,
    });
    add({
      phase: "signin",
      from: "entra",
      to: "user",
      via: "phone",
      kind: "response",
      label: { en: "you may close this window", de: "Fenster kann geschlossen werden" },
      title: pick(
        { en: "The phone confirms the sign-in. Mia goes back to her terminal.", de: "Das Handy bestätigt die Anmeldung. Mia geht zurück zu ihrem Terminal." },
        { en: "Mia's phone says she signed in to Expenses [[cli|CLI]]. She closes it and forgets about it.", de: "Mias Handy meldet, sie habe sich bei Expenses [[cli|CLI]] angemeldet. Sie schliesst es und denkt nicht mehr daran." }
      ),
      detail: pick(
        { en: "The phone has done its job. Nothing reaches the [[cli|CLI]] from here: it has to collect the tokens itself.", de: "Das Handy hat seine Arbeit getan. Von hier kommt nichts beim [[cli|CLI]] an: Es muss die Tokens selbst abholen." },
        { en: "Nothing on her side looks wrong.", de: "Auf ihrer Seite sieht nichts falsch aus." }
      ),
      achieved: pick(
        { en: "Mia is signed in and has confirmed the code.", de: "Mia ist angemeldet und hat den Code bestätigt." },
        { en: "Mia believes she confirmed her own access.", de: "Mia glaubt, sie habe ihren eigenen Zugang bestätigt." }
      ),
    });

    // Phase 3: collect the tokens.
    add({
      phase: "tokens",
      from: dev,
      to: "entra",
      kind: "request",
      channel: "back",
      label: { en: "POST /token (poll 3)", de: "POST /token (Abfrage 3)" },
      carries: "device_code",
      title: { en: `${devName.en} polls again, with the same request as before.`, de: `${devName.de} fragt wieder nach, mit derselben Anfrage wie zuvor.` },
      detail: { en: "Only the device_code links this request to Mia's sign-in on the phone.", de: "Nur der device_code verbindet diese Anfrage mit Mias Anmeldung auf dem Handy." },
      wire: pollRequest(),
      wireNote: lineBreaks,
      achieved: { en: "Entra receives the approved device_code.", de: "Entra erhält den freigegebenen device_code." },
    });
    add({
      phase: "tokens",
      from: "entra",
      to: dev,
      kind: "response",
      channel: "back",
      label: { en: "200: tokens", de: "200: Tokens" },
      holds: { [dev]: [{ en: "access token (Mia)", de: "Access Token (Mia)" }, { en: "refresh token (Mia)", de: "Refresh Token (Mia)" }] },
      carries: "access_token, refresh_token",
      title: pick(
        { en: "This time Entra answers with tokens.", de: "Diesmal antwortet Entra mit Tokens." },
        { en: "Entra hands the attacker an access token and a refresh token for Mia.", de: "Entra übergibt dem Angreifer ein Access Token und ein Refresh Token für Mia." }
      ),
      detail: pick(
        {
          en: "An [[access-token|access token]] for the Expenses API and, because of offline_access, a [[refresh-token|refresh token]], so Mia does not have to repeat this every hour. The device_code is used up.",
          de: "Ein [[access-token|Access Token]] für die Expenses API und, wegen offline_access, ein [[refresh-token|Refresh Token]], damit Mia das nicht jede Stunde wiederholen muss. Der device_code ist verbraucht.",
        },
        {
          en: "Everything worked exactly as designed: whoever holds the device_code gets the tokens. With the [[refresh-token|refresh token]] the attacker can get new access tokens for a long time without Mia noticing.",
          de: "Alles hat genau wie vorgesehen funktioniert: Wer den device_code hält, erhält die Tokens. Mit dem [[refresh-token|Refresh Token]] kann der Angreifer lange neue Access Tokens holen, ohne dass Mia es merkt.",
        }
      ),
      wire: response({
        status: "200 OK",
        headers: { "Content-Type": "application/json" },
        body: json({
          token_type: "Bearer",
          scope: `${api.appIdUri}/${api.scope}`,
          expires_in: at.expiresIn,
          ext_expires_in: at.expiresIn,
          access_token: short(at.token, 32),
          refresh_token: short(rt, 32),
        }),
      }),
      wireNote: { en: "Tokens shortened here; open them in full below.", de: "Tokens hier gekürzt; unten vollständig." },
      fields: [
        { name: "token_type=Bearer", text: { en: "Use the access token as a [[bearer|bearer token]].", de: "Das Access Token als [[bearer|Bearer Token]] verwenden." } },
        { name: "expires_in", text: { en: "Seconds until the access token expires (60 to 90 minutes at Entra).", de: "Sekunden, bis das Access Token abläuft (bei Entra 60 bis 90 Minuten)." } },
        { name: "refresh_token", text: { en: "Comes because offline_access was requested. Lets the holder get new access tokens without another sign-in.", de: "Kommt, weil offline_access verlangt wurde. Damit holt der Besitzer neue Access Tokens ohne erneute Anmeldung." } },
      ],
      achieved: pick(
        { en: "The [[cli|CLI]] holds tokens for Mia.", de: "Das [[cli|CLI]] hält Tokens für Mia." },
        { en: "The attacker holds Mia's tokens.", de: "Der Angreifer hält Mias Tokens." }
      ),
      terms: ["access-token", "refresh-token", "jwt"],
      secures: ["holder"],
      outcome: phishing ? "error" : undefined,
      tokens: [
        { label: "Access token", kind: "jwt", value: at.token, audience: { en: "for the Expenses API", de: "für die Expenses API" }, notes: ACCESS_TOKEN_NOTES, highlight: ["aud", "azp", "azpacr", "oid"] },
        { label: "Refresh token", kind: "opaque", value: rt, note: { en: "Opaque: not meant to be read. Lets the holder get new access tokens without another sign-in.", de: "Undurchsichtig: nicht zum Lesen gedacht. Damit holt der Besitzer neue Access Tokens ohne erneute Anmeldung." } },
      ],
    });

    // Phase 4: call the API.
    add({
      phase: "call",
      from: dev,
      to: "api",
      kind: "request",
      channel: "back",
      label: "GET /reports + Bearer",
      holds: { api: ["access token"] },
      carries: "access_token",
      title: pick(
        { en: "The [[cli|CLI]] calls the Expenses API as Mia.", de: "Das [[cli|CLI]] ruft die Expenses API als Mia auf." },
        { en: "The attacker calls the Expenses API as Mia.", de: "Der Angreifer ruft die Expenses API als Mia auf." }
      ),
      detail: {
        en: "The [[api|API]] checks the token as in every other flow ([[validation]]): [[signature]], [[issuer]], [[audience]], lifetime, [[scope|scope]]. It cannot see how the token was obtained.",
        de: "Die [[api|API]] prüft das Token wie in jedem anderen Ablauf ([[validation|Token-Prüfung]]): [[signature|Signatur]], [[issuer|Aussteller]], [[audience|Empfänger]], Laufzeit, [[scope|Scope]]. Wie das Token zustande kam, sieht sie nicht.",
      },
      wire: request({ url: "/reports", host: "api.expenses.example.com", headers: { Authorization: `Bearer ${short(at.token, 40)}` } }),
      achieved: { en: "The [[api|API]] has a request with a valid token for Mia.", de: "Die [[api|API]] hat eine Anfrage mit einem gültigen Token für Mia." },
      terms: ["bearer", "validation"],
      secures: ["valid"],
      widget: "verify",
      verifyToken: at.token,
    });
    add({
      phase: "call",
      from: "api",
      to: dev,
      kind: "response",
      channel: "back",
      label: "200 OK",
      title: pick(
        { en: "The [[api|API]] returns Mia's reports to the terminal.", de: "Die [[api|API]] liefert Mias Spesenberichte ans Terminal." },
        { en: "The [[api|API]] returns Mia's reports to the attacker. Every check passed.", de: "Die [[api|API]] liefert Mias Spesenberichte an den Angreifer. Jede Prüfung war erfolgreich." }
      ),
      detail: pick(
        {
          en: "From now on the [[cli|CLI]] uses the access token, and the refresh token when it expires.",
          de: "Ab jetzt verwendet das [[cli|CLI]] das Access Token und, wenn es abläuft, das Refresh Token.",
        },
        {
          en: "Nothing failed: a genuine page, a real sign-in with [[mfa|MFA]], a valid token. The only defence is not to offer this flow where it is not needed ([[conditional-access|Conditional Access]]) and to teach people: only enter a code that a device in front of you is showing.",
          de: "Nichts ist schiefgegangen: eine echte Seite, eine echte Anmeldung mit [[mfa|MFA]], ein gültiges Token. Die einzige Abwehr: diesen Ablauf nicht anbieten, wo er nicht nötig ist ([[conditional-access|Conditional Access]]), und den Leuten beibringen: Gib nur einen Code ein, den dir ein Gerät vor dir anzeigt.",
        }
      ),
      wire: response({ status: "200 OK", headers: { "Content-Type": "application/json" }, body: json([{ id: 4711, title: "Conference travel", amount: 1280, status: "pending" }]) }),
      achieved: pick(
        { en: "Mia works with the [[api|API]] from a terminal without a browser.", de: "Mia arbeitet von einem Terminal ohne Browser aus mit der [[api|API]]." },
        { en: "The attacker reads Mia's data, with Mia's own sign-in.", de: "Der Angreifer liest Mias Daten, mit Mias eigener Anmeldung." }
      ),
      outcome: phishing ? undefined : "success",
      end: true,
    });
    return steps;
  },
};

export default flow;
