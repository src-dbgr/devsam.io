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
  aud: "The Expenses API's client ID. The API rejects tokens with any other audience.",
  azp: "The client ID of the Expenses CLI: the app that started the device flow. Whoever started the device flow with this client ID receives this token.",
  azpacr: "0: the CLI is a public client and proved nothing about itself. Holding the device_code was enough.",
  scp: "The delegated permission: call the API as Mia.",
  roles: "Mia is in the approvers group, so the API will let her (and whoever holds this token) approve.",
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
  subtitle: "CLI, TV and other devices without a browser",
  tagline: "A device shows a short code; the person signs in on their phone and the device gets the tokens.",
  status: "Special case",

  options: [
    {
      id: "scenario",
      label: "What happens",
      choices: [
        { value: SCENARIOS.success, label: "Mia signs in" },
        { value: SCENARIOS.declined, label: "Mia declines" },
        { value: SCENARIOS.expired, label: "Nobody enters the code" },
        { value: SCENARIOS.blocked, label: "Blocked by Conditional Access" },
        { value: SCENARIOS.phishing, label: "Phishing: an attacker sends the code" },
      ],
      default: SCENARIOS.success,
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
    what: "For devices without a usable browser or keyboard. The device asks Entra for a short code and shows it. The person opens a web page on their phone or laptop, types the code and signs in there. Meanwhile the device keeps asking Entra whether the sign-in is done, and then collects the tokens.",
    when: "A terminal over SSH, a smart TV, an IoT device, a CLI on a server. Anywhere a browser redirect back to the app is not possible. If a browser is available, use authorization code + PKCE instead.",
    today: "az login --use-device-code, GitHub CLI and many TV apps (\"go to … and enter this code\"). Watch out: device code phishing is a popular attack, and many companies block this flow with Conditional Access except where they really need it.",
    crypto: "No PKCE and no client secret: the CLI is a public client. The long device_code is the only proof that the CLI is the one that started the flow. Tokens are JWTs signed with RS256; every connection uses TLS.",
    libraries: "MSAL (acquire_token_by_device_flow in Python, AcquireTokenWithDeviceCode in .NET, acquireTokenByDeviceCode in Node.js). Defined in RFC 8628.",
  },

  setup: [
    [CLI.name, `App registration for the command-line tool, client ID ${CLI.clientId.slice(0, 8)}…, permission Expenses.ReadWrite. \"Allow public client flows\" is switched on: Entra only accepts the device flow for apps that allow it.`],
    ["Expenses API", "The same API as in the other flows. It does not care which flow produced a token, as long as the token is valid and meant for it."],
    ["Conditional Access (optional)", "A policy under Authentication flows can block the device code flow for everyone except the people and apps that need it."],
  ],

  glossary: {
    "device-flow": ["Device authorization grant", "OAuth for devices without a browser (RFC 8628). The device gets a code to show, the person signs in elsewhere, and the device collects the tokens by polling."],
    "user-code": ["user_code vs. device_code", "The user_code is short and meant for a human to type on another device. The device_code is long and secret and stays on the device: it is the ticket for collecting the tokens."],
    polling: ["Polling", "The device asks the token endpoint again and again, waiting interval seconds between attempts, until the sign-in is done, declined or expired."],
    "public-client-flows": ["Allow public client flows", "A switch on an app registration. Only apps with it switched on may use the device code flow."],
    "device-code-phishing": ["Device code phishing", "An attacker starts the flow and talks someone into entering the user_code. The victim signs in on the real Entra page, with MFA, and the attacker's device receives the tokens."],
  },

  phases: [
    {
      id: "code",
      title: "Get a code",
      checkpoint: {
        have: "The device that started the flow holds a secret pickup ticket (device_code) and a short code for a human (user_code).",
        secured: [
          "Neither code is worth anything yet: nobody has signed in.",
          "The codes expire after 15 minutes if nobody uses them.",
        ],
        missing: "A person has to enter the user_code and sign in.",
      },
    },
    {
      id: "signin",
      title: "Sign in on another device",
      checkpoint: {
        have: "The code has reached a person. What she does on her phone decides whether the waiting device ever gets tokens.",
        secured: [
          "A password is only ever typed on a device with a real browser, never on the waiting device.",
          "The waiting device gets nothing until someone signs in and confirms the code.",
        ],
        missing: "Tokens for the waiting device.",
      },
    },
    {
      id: "tokens",
      title: "Get tokens",
      checkpoint: {
        have: "The waiting device got Entra's final answer: tokens if the sign-in was confirmed, an error otherwise.",
        secured: ["Tokens only ever go to whoever holds the secret device_code."],
        missing: "The API call. And one gap remains: nothing proves that the person who entered the code started the flow herself.",
      },
    },
    {
      id: "call",
      title: "Call the API",
      checkpoint: {
        have: "The API answered a request made with Mia's token.",
        secured: ["The token is genuine, unexpired and issued for this API."],
        missing: "",
      },
    },
  ],

  checklist: [
    { id: "expiry", label: "An unused code expires after 15 minutes" },
    { id: "pw", label: "The password is never typed on the device" },
    { id: "authn", label: "Entra has verified who signed in" },
    { id: "holder", label: "Only the holder of the device_code gets tokens" },
    { id: "valid", label: "The API only accepts genuine tokens meant for it" },
  ],

  summary: {
    achieved: "Whoever started the flow received tokens for the person who entered the code, and that person never typed a password into the device. With Mia at the terminal, that is exactly what she wanted. In the phishing run, the attacker got them.",
    protects: [
      "Passwords typed into devices that are hard to trust or awkward to type on",
      "Someone else collecting the tokens without the secret device_code",
      "Codes lying around forever (they expire after 15 minutes)",
    ],
    doesNot: "Phishing. Nothing proves that the person who enters the user_code started the flow herself. An attacker can start it and send the code to a victim, who then signs the attacker in. That is why many companies block the device code flow with Conditional Access wherever they do not need it.",
  },

  async build(ctx, o) {
    const scenario = SCENARIOS[o.scenario] || SCENARIOS.success;
    const phishing = scenario === SCENARIOS.phishing;
    const dev = phishing ? "phisher" : "cli";
    const devName = phishing ? "The attacker" : "The CLI";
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

    const steps = [];
    const add = (s) => steps.push(s);

    const pollRequest = () =>
      request({
        method: "POST",
        url: tokenUrl,
        host,
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formBody({ grant_type: enc(GRANT), client_id: CLI.clientId, device_code: short(deviceCode, 40) }),
      });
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
        title: "An attacker starts a device code sign-in on their own machine.",
        detail: `The attacker uses the client ID of the ${CLI.name}. A public client's ID is no secret: it is in every request, so anyone can start a device flow for it. Attackers often pick well-known apps whose name looks trustworthy.`,
        wire: request({
          method: "POST",
          url: `/${WORLD.tenantId}/oauth2/v2.0/devicecode`,
          host,
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: formBody({ client_id: CLI.clientId, scope: enc(SCOPES) }),
        }),
        wireNote: "Line breaks added for readability.",
        reaction: "Entra cannot tell an attacker from a real user here: nobody has signed in yet.",
        achieved: "The attacker has started a perfectly normal flow.",
        terms: ["device-flow", "device-code-phishing"],
        outcome: "error",
      });
    } else {
      add({
        phase: "code",
        from: "user",
        to: "cli",
        kind: "user",
        label: `runs ${CLI.command}`,
        title: `Mia types "${CLI.command}" into a terminal on a remote server.`,
        detail: "She is connected over SSH. There is no browser on that server that could show Entra's sign-in page or receive a redirect, so authorization code + PKCE is not an option.",
        achieved: "Starting point: a tool without a browser wants to act for Mia.",
        terms: ["resource-owner", "public-client"],
      });
      add({
        phase: "code",
        from: "cli",
        to: "entra",
        kind: "request",
        channel: "back",
        label: "POST /devicecode",
        carries: "client_id, scope",
        title: "The CLI asks Entra for a code.",
        detail: "A direct HTTPS request to the device authorization endpoint. It names only the app (client_id) and the permissions it wants (scope). There is no secret: the CLI is a public client.",
        wire: request({
          method: "POST",
          url: `/${WORLD.tenantId}/oauth2/v2.0/devicecode`,
          host,
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: formBody({ client_id: CLI.clientId, scope: enc(SCOPES) }),
        }),
        wireNote: "Line breaks added for readability.",
        reaction: "Entra checks that the app exists and may ask for these scopes. That the app allows public client flows is enforced when the code is redeemed at the token endpoint.",
        achieved: "Entra knows which app wants which permissions, for whoever will sign in.",
        terms: ["device-flow", "public-client-flows", "scope"],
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
      title: "Entra answers with two codes: a long secret one and a short one for a human.",
      detail: `device_code stays on the device and is the ticket for collecting the tokens later. user_code is meant to be read and typed by a person. verification_uri is where to type it. Both codes expire after expires_in (900 seconds = 15 minutes), and interval says how many seconds to wait between polls.`,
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
      wireNote: `interval ${INTERVAL} and the address ${VERIFICATION_URI} are typical values from Entra. A client must use whatever the response says, not hard-code them.`,
      achieved: phishing
        ? "The attacker holds the secret device_code and a short code to pass on."
        : "The CLI holds a secret pickup ticket (device_code) and a short code for the human (user_code).",
      terms: ["user-code"],
      secures: ["expiry"],
      tokens: [
        { label: "device_code", kind: "opaque", value: deviceCode, note: "Secret. Never shown to the user. Whoever holds it can collect the tokens." },
        { label: "user_code", kind: "opaque", value: userCode, note: "Short and meant for a human. On its own it gets nobody any tokens." },
      ],
    });

    if (phishing) {
      add({
        phase: "code",
        from: "phisher",
        to: "user",
        kind: "user",
        label: "email with the user_code",
        holds: { user: ["user_code"] },
        carries: "user_code, verification_uri",
        title: "The attacker emails Mia: \"Please confirm your sign-in\".",
        detail: `The mail looks like an IT notice: \"Please confirm your access to the expense system. Open ${VERIFICATION_URI} and enter ${userCode}.\" The link is genuine. That is what makes this attack work: there is no fake page to spot. The attacker has 15 minutes before the code expires, so the mail urges her to act now.`,
        achieved: "Mia holds the attacker's user_code and believes it is hers.",
        outcome: "error",
      });
    } else {
      add({
        phase: "code",
        from: "cli",
        to: "user",
        kind: "user",
        label: "shows URL and code",
        holds: { user: ["user_code"] },
        carries: "user_code, verification_uri",
        title: "The CLI prints Entra's message: which address to open and which code to type.",
        detail: "Only the user_code is shown. The device_code never leaves the CLI. Mia reads the code from the terminal she is sitting at, so she knows exactly which sign-in it belongs to.",
        wire: `$ ${CLI.command}\n${message}`,
        wireNote: "What Mia sees in her terminal.",
        achieved: "Mia knows where to go and which code to type.",
      });
    }

    // Phase 2: poll and sign in on the phone.
    add({
      phase: "signin",
      from: dev,
      to: "entra",
      kind: "request",
      channel: "back",
      label: "POST /token (poll 1)",
      carries: "device_code",
      title: `${devName} starts asking the token endpoint whether the sign-in is done.`,
      detail: `It sends the device_code with the device code grant type, then waits interval (${INTERVAL}) seconds before asking again. This is called polling.`,
      wire: pollRequest(),
      wireNote: "Line breaks added for readability.",
      achieved: `${devName} is waiting.`,
      terms: ["polling", "token-endpoint"],
    });
    add({
      phase: "signin",
      from: "entra",
      to: dev,
      kind: "response",
      channel: "back",
      label: "400 authorization_pending",
      title: "Entra answers: not yet.",
      detail: `authorization_pending means nobody has entered the code yet; keep waiting. RFC 8628 also defines slow_down: the client polls too often and must add 5 seconds to its interval.`,
      wire: errorResponse("authorization_pending", "AADSTS70016: OAuth 2.0 device flow error. Authorization is pending. Continue polling."),
      achieved: `${devName} keeps waiting, ${INTERVAL} seconds between polls.`,
    });

    if (scenario === SCENARIOS.expired) {
      add({
        phase: "signin",
        from: "cli",
        to: "cli",
        kind: "internal",
        label: "keeps polling for 15 min",
        title: "Nobody enters the code. The CLI keeps polling and gets authorization_pending every time.",
        detail: "Maybe Mia went to lunch. The codes are only valid for expires_in seconds, so this cannot go on forever.",
        achieved: "15 minutes pass without a sign-in.",
      });
      add({
        phase: "signin",
        from: "cli",
        to: "entra",
        kind: "request",
        channel: "back",
        label: "POST /token (poll n)",
        carries: "device_code",
        title: "After 15 minutes the CLI polls one last time.",
        detail: "Same request as before.",
        wire: pollRequest(),
        wireNote: "Line breaks added for readability.",
        achieved: "Entra checks the age of the device_code.",
      });
      add({
        phase: "signin",
        from: "entra",
        to: "cli",
        kind: "response",
        channel: "back",
        label: "400 expired_token",
        title: "Entra answers expired_token: the codes are dead. The CLI stops and must start over.",
        detail: "Both the device_code and the user_code are now worthless. The short lifetime also limits phishing: an attacker's code must be used within 15 minutes.",
        wire: errorResponse("expired_token", "AADSTS70019: Verification code expired."),
        achieved: "Entra turned the expired code away; the flow ended without tokens.",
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
      label: "opens microsoft.com/devicelogin",
      title: phishing
        ? "Mia opens the link from the mail on her phone."
        : "Mia picks up her phone and opens the address the CLI showed.",
      detail: "A second device with a real browser. It has its own session with Entra, independent of the terminal.",
      achieved: "Mia is on Entra's genuine code entry page.",
    });
    add({
      phase: "signin",
      from: "user",
      to: "entra",
      via: "phone",
      kind: "user",
      label: "enters the user_code",
      carries: "user_code",
      title: `Mia types ${userCode} on the phone.`,
      detail: "Entra looks up which pending device flow this user_code belongs to, and with it which app started the flow and which permissions it asked for.",
      wire: request({ method: "POST", url: "/common/oauth2/deviceauth", host, headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: `otc=${userCode}` }),
      wireNote: "Simplified. The real page uses several internal requests.",
      reaction: "Entra finds the pending flow. A wrong code would get bad_verification_code.",
      achieved: phishing ? "Mia's phone is now tied to the attacker's flow." : "Mia's phone is now tied to the CLI's flow.",
    });
    add({
      phase: "signin",
      from: dev,
      to: "entra",
      kind: "request",
      channel: "back",
      label: "POST /token (poll 2)",
      carries: "device_code",
      title: `${devName} polls again while Mia is still busy on the phone.`,
      detail: `${INTERVAL} seconds have passed. The answer is the same as before: authorization_pending.`,
      wire: pollRequest(),
      wireNote: "Line breaks added for readability.",
      achieved: "Still waiting.",
    });
    add({
      phase: "signin",
      from: "entra",
      to: "user",
      via: "phone",
      kind: "response",
      label: "Signing in to Expenses CLI?",
      title: `Entra asks: are you trying to sign in to ${CLI.name}?`,
      detail: phishing
        ? `This is the moment to stop: Mia is not sitting at any device that showed her this code. But the question is reasonable, the page is genuine, and she does use the expense system, so she continues.`
        : "Entra names the app that started the flow. Mia did start it herself a minute ago in her terminal, so she continues and signs in.",
      wire: response({ status: "200 OK", headers: { "Content-Type": "text/html" }, body: `<!-- Entra ID: \"Are you trying to sign in to ${CLI.name}?\" Continue / Cancel -->` }),
      wireNote: "Simplified. Depending on the account and session, Entra may show this question before or after the sign-in.",
      achieved: "Mia sees which app is asking for her account.",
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
        label: "Cancel",
        title: "Mia changes her mind and taps Cancel.",
        detail: "Perhaps she typed the command on the wrong server. Entra marks the pending flow as declined.",
        achieved: "Entra knows the person with the code refused.",
      });
      add({
        phase: "tokens",
        from: "cli",
        to: "entra",
        kind: "request",
        channel: "back",
        label: "POST /token (poll 3)",
        carries: "device_code",
        title: "The CLI polls again.",
        detail: "It does not know yet what happened on the phone.",
        wire: pollRequest(),
        wireNote: "Line breaks added for readability.",
        achieved: "Entra has an answer this time.",
      });
      add({
        phase: "tokens",
        from: "entra",
        to: "cli",
        kind: "response",
        channel: "back",
        label: "400 authorization_declined",
        title: "Entra answers authorization_declined. The CLI stops polling and reports that the sign-in was cancelled.",
        detail: "The device_code is now worthless. RFC 8628 calls this error access_denied; Entra uses authorization_declined.",
        wire: errorResponse("authorization_declined", "The end user denied the authorization request."),
        wireNote: "error_description simplified.",
        achieved: "The flow ended without tokens, by Mia's decision.",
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
      label: "credentials + MFA",
      carries: "password or passkey",
      title: "Mia signs in on her phone, with MFA.",
      detail: phishing
        ? "MFA does not help here: Mia passes it herself, on the genuine page. The attacker never needs her password or her second factor."
        : "Password, passkey or authenticator app, as Entra's policies demand. Often the phone already has a session at Entra and this is just a tap.",
      wire: request({ method: "POST", url: "/common/login", host, headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: `login=${enc(mia.upn)}\n&passwd=••••••••` }),
      wireNote: "Simplified. The real sign-in page uses several internal requests.",
      achieved: phishing ? "Mia proved who she is, on the genuine page, for the attacker's flow." : "Mia proved who she is, on a device with a real browser.",
      terms: ["mfa", "conditional-access"],
      secures: ["pw"],
    });

    if (scenario === SCENARIOS.blocked) {
      add({
        phase: "signin",
        from: "entra",
        to: "entra",
        kind: "internal",
        label: "Conditional Access: block",
        title: "Entra evaluates Conditional Access. A policy blocks the device code flow.",
        detail: "Example Corp has a policy with the condition Authentication flows → Device code flow and the grant control Block. Mia's credentials are fine; the flow itself is not allowed.",
        achieved: "Entra has verified Mia, and refuses anyway.",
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
        label: "error AADSTS530036",
        title: "Mia sees an error on her phone. The CLI never gets tokens.",
        detail: "The policy blocks the flow for every attacker too, which is why companies use it. Exceptions go to the few people and devices that really need the device code flow. The CLI's polling ends with an error or when the code expires.",
        wire: response({ status: "200 OK", headers: { "Content-Type": "text/html" }, body: "AADSTS530036: Access has been blocked by Conditional Access policies." }),
        wireNote: "Error text simplified.",
        achieved: "The device code flow is closed for this tenant, for Mia and for any attacker.",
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
      label: "approve the device_code",
      holds: { entra: ["session: Mia", "device_code approved"] },
      title: "Entra checks the sign-in and marks the pending device_code as approved for Mia.",
      detail: "From now on, the next poll with this device_code gets tokens for Mia. Entra has no idea which physical device holds the device_code; it only knows the code.",
      achieved: phishing ? "The attacker's device_code is now worth tokens for Mia." : "The CLI's device_code is now worth tokens for Mia.",
      secures: ["authn"],
      outcome: phishing ? "error" : undefined,
    });
    add({
      phase: "signin",
      from: "entra",
      to: "user",
      via: "phone",
      kind: "response",
      label: "you may close this window",
      title: phishing ? "Mia's phone says she signed in to Expenses CLI. She closes it and forgets about it." : "The phone confirms the sign-in. Mia goes back to her terminal.",
      detail: phishing ? "Nothing on her side looks wrong." : "The phone has done its job. Nothing reaches the CLI from here: it has to collect the tokens itself.",
      achieved: phishing ? "Mia believes she confirmed her own access." : "Mia is signed in and has confirmed the code.",
    });

    // Phase 3: collect the tokens.
    add({
      phase: "tokens",
      from: dev,
      to: "entra",
      kind: "request",
      channel: "back",
      label: "POST /token (poll 3)",
      carries: "device_code",
      title: `${devName} polls again, with the same request as before.`,
      detail: "Only the device_code connects this request with Mia's sign-in on the phone.",
      wire: pollRequest(),
      wireNote: "Line breaks added for readability.",
      achieved: "Entra receives the approved device_code.",
    });
    add({
      phase: "tokens",
      from: "entra",
      to: dev,
      kind: "response",
      channel: "back",
      label: "200: tokens",
      holds: { [dev]: ["access token (Mia)", "refresh token (Mia)"] },
      carries: "access_token, refresh_token",
      title: phishing ? "Entra hands the attacker an access token and a refresh token for Mia." : "This time Entra answers with tokens.",
      detail: phishing
        ? "Everything worked exactly as designed: the holder of the device_code gets the tokens. The refresh token lets the attacker get new access tokens for a long time without Mia noticing."
        : "An access token for the Expenses API and, because of offline_access, a refresh token, so Mia does not have to repeat this every hour. The device_code is used up.",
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
      wireNote: "Tokens shortened here; open them in full below.",
      achieved: phishing ? "The attacker holds Mia's tokens." : "The CLI holds tokens for Mia.",
      terms: ["access-token", "refresh-token"],
      secures: ["holder"],
      outcome: phishing ? "error" : undefined,
      tokens: [
        { label: "Access token", kind: "jwt", value: at.token, audience: "for the Expenses API", notes: ACCESS_TOKEN_NOTES, highlight: ["aud", "azp", "azpacr", "oid"] },
        { label: "Refresh token", kind: "opaque", value: rt, note: "Opaque. Lets the holder get new access tokens without another sign-in." },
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
      title: phishing ? "The attacker calls the Expenses API as Mia." : "The CLI calls the Expenses API as Mia.",
      detail: "The API validates the token as in every other flow: signature, issuer, audience, lifetime, scope. It cannot see how the token was obtained.",
      wire: request({ url: "/reports", host: "api.expenses.example.com", headers: { Authorization: `Bearer ${short(at.token, 40)}` } }),
      achieved: "The API has a request with a valid token for Mia.",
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
      title: phishing ? "The API returns Mia's reports to the attacker. Every check passed." : "The API returns Mia's reports to the terminal.",
      detail: phishing
        ? "Nothing failed: a genuine page, a real sign-in with MFA, a valid token. The only defense is to not offer this flow where it is not needed (Conditional Access) and to teach people: only enter a code that a device in front of you is showing."
        : "From here on the CLI uses the access token, and the refresh token when it expires.",
      wire: response({ status: "200 OK", headers: { "Content-Type": "application/json" }, body: json([{ id: 4711, title: "Conference travel", amount: 1280, status: "pending" }]) }),
      achieved: phishing ? "The attacker reads Mia's data, with Mia's own sign-in." : "Mia works with the API from a terminal without a browser.",
      outcome: phishing ? undefined : "success",
      end: true,
    });
    return steps;
  },
};

export default flow;
