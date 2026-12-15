import { createPkce, randomString } from "../engine/crypto";
import { WORLD, nowSeconds } from "../engine/world";
import { idToken, userAccessToken, opaqueRefreshToken, authorizationCode } from "../engine/tokens";
import { urlWithParams, formBody, request, response, json, short, enc } from "../engine/http";

const { spa, api, users } = WORLD;
const SCOPES = `${api.appIdUri}/${api.scope} openid profile offline_access`;

const ID_TOKEN_NOTES = {
  aud: "The SPA's client ID. An ID token is always for the app that signed the user in, never for an API.",
  sub: "Mia's ID as seen by this app only (pairwise).",
};
const ACCESS_TOKEN_NOTES = {
  aud: "The Expenses API's client ID. The API rejects tokens with any other audience. The SPA should treat this token as opaque and just pass it on.",
  azp: "The SPA's client ID: the app that asked for the token on Mia's behalf.",
  azpacr: "0: the SPA is a public client and could not authenticate with a secret. PKCE stands in for that.",
  roles: "Granted because Mia is in the group sg-expenses-approvers, which an admin assigned to the app role Expenses.Approver. The API decides on this claim.",
  scp: "The delegated permission Mia's sign-in granted to the SPA: call the API as Mia.",
};

const flow = {
  id: "auth-code-pkce",
  title: "Authorization Code + PKCE",
  subtitle: "SPA and API with Entra ID",
  tagline: "A person signs in to a web app, and the app calls its API as that person.",
  status: "Recommended",

  options: [
    {
      id: "user",
      label: "Who signs in",
      choices: [
        { value: "mia", label: "Mia (in the approvers group)" },
        { value: "leo", label: "Leo (not in the group)" },
      ],
      default: "mia",
    },
    {
      id: "assignment",
      label: "Assignment required on the app",
      choices: [
        { value: "off", label: "Off: the API decides" },
        { value: "on", label: "On: Entra decides at sign-in" },
      ],
      default: "off",
    },
    {
      id: "attack",
      label: "Attack",
      choices: [
        { value: "off", label: "None" },
        { value: "on", label: "Someone steals the code" },
      ],
      default: "off",
    },
  ],

  parties: (o) =>
    o.attack === "on"
      ? ["user", "browser", "spa", "attacker", "entra", "api"]
      : ["user", "browser", "spa", "entra", "api"],

  intro: {
    what: "The standard way for a person to sign in to an app and for that app to call an API in their name. The app never sees the password. PKCE makes the one-time code that travels through the browser useless to anyone who intercepts it.",
    when: "Every app with a user: single-page apps, mobile and desktop apps, server-rendered web apps. OAuth 2.1 makes PKCE mandatory for all of them.",
    today: "\"Sign in with Microsoft\" in nearly every company app connected to Entra ID. The same pattern runs at Google, Okta, Auth0 and Keycloak.",
    crypto: "PKCE uses SHA-256 (method S256). Tokens are JWTs signed with RS256 (RSA 2048 + SHA-256); the public keys are published as a JWKS. Every connection uses TLS.",
    libraries: "SPA: @azure/msal-browser, @azure/msal-react (vendor-neutral: oidc-client-ts). API: Microsoft.Identity.Web (.NET), Spring Security Resource Server (Java), jose (Node.js).",
  },

  setup: [
    ["Expenses API", "App registration. Exposes the scope api://…/Expenses.ReadWrite, defines the app role Expenses.Approver, issues v2.0 tokens (requestedAccessTokenVersion = 2; the default would be v1)."],
    ["Example Expenses (SPA)", "App registration, platform \"Single-page application\", redirect URI https://expenses.example.com/auth/callback, permission Expenses.ReadWrite with admin consent. No secret: it could not keep one."],
    ["Group sg-expenses-approvers", "Assigned to the app role Expenses.Approver on the API's enterprise application (needs Entra ID P1; nested groups do not count). Mia is a member, Leo is not."],
    ["Assignment required", "Optional switch on the SPA's enterprise application. When on, only assigned users can sign in at all."],
  ],

  phases: [
    {
      id: "signin",
      title: "Sign in",
      checkpoint: {
        have: "Entra knows who is at the keyboard. The app still knows nothing about it.",
        secured: ["The app never saw the password: the user typed it at Entra, not into the app."],
        missing: "The app needs proof of the sign-in, and a token for the API.",
      },
    },
    {
      id: "tokens",
      title: "Get tokens",
      checkpoint: {
        have: "The SPA knows who signed in and holds an access token for the API.",
        secured: [
          "An intercepted code is useless (PKCE).",
          "The response belongs to the SPA's own request (state).",
          "The ID token comes from this sign-in (nonce) and is signed by Entra.",
        ],
        missing: "The API has not seen anything yet.",
      },
    },
    {
      id: "call",
      title: "Call the API",
      checkpoint: {
        have: "The API holds a token it has checked.",
        secured: ["The token is genuine, unchanged, unexpired and issued for this API. A token for another app would be rejected (aud)."],
        missing: "Being signed in is not the same as being allowed: the API still has to decide.",
      },
    },
    {
      id: "decide",
      title: "Decide",
      checkpoint: {
        have: "A decision based on a role managed centrally in Entra.",
        secured: ["Only members of the approvers group get in. Access is managed in Entra, not in the app."],
        missing: "",
      },
    },
  ],

  checklist: [
    { id: "pw", label: "The app never sees the password" },
    { id: "authn", label: "Entra has verified who the user is" },
    { id: "state", label: "The response belongs to the app's own request" },
    { id: "pkce", label: "A stolen code is useless" },
    { id: "idtoken", label: "The app knows who signed in" },
    { id: "valid", label: "The API only accepts genuine tokens meant for it" },
    { id: "role", label: "Only approvers get access" },
  ],

  summary: {
    achieved: "Mia is signed in without giving the app her password. The SPA knows who she is, and the API knows who she is and what she may do.",
    protects: [
      "Stolen authorization codes (PKCE)",
      "Forged sign-in responses, CSRF (state)",
      "Replayed ID tokens (nonce)",
      "Forged or altered tokens (signature)",
      "Tokens meant for another app (aud)",
    ],
    doesNot: "Malicious script inside the SPA itself (XSS) can read tokens held in the browser. The Backend for Frontend pattern moves them out of the browser.",
  },

  async build(ctx, o) {
    const user = users[o.user] || users.mia;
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
    const authorizeBase = `${WORLD.authority}/oauth2/v2.0/authorize`;
    const tokenUrl = `/${WORLD.tenantId}/oauth2/v2.0/token`;

    const steps = [];
    const add = (s) => steps.push(s);

    add({
      phase: "signin",
      from: "user",
      to: "browser",
      kind: "user",
      label: "opens expenses.example.com",
      title: `${user.name.split(" ")[0]} types the app's address into the browser.`,
      detail: "Nobody is signed in yet. The browser is the go-between for everything that follows: it carries redirects between the app and Entra ID.",
      achieved: "Starting point: someone wants to use the app, and nobody knows who yet.",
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
      title: "The browser loads the single-page app.",
      detail: "The SPA is JavaScript running in the browser. MSAL, Microsoft's sign-in library, looks for a cached account and finds none.",
      wire: request({ url: "/", host: "expenses.example.com", headers: { Accept: "text/html" } }),
      reaction: "The SPA starts and decides that the user must sign in.",
      achieved: "The app runs, but it does not know who is using it.",
      terms: ["public-client"],
    });
    add({
      phase: "signin",
      from: "spa",
      to: "spa",
      kind: "internal",
      label: "create PKCE, state, nonce",
      holds: { spa: ["code_verifier", "state", "nonce"] },
      title: "The SPA invents a secret and two random values before it sends the user away.",
      detail: "code_verifier is a random secret that stays in the browser (sessionStorage). Only its SHA-256 hash, the code_challenge, leaves the app now. state and nonce are random values the SPA will expect back later.",
      widget: "pkce",
      wire: json({ code_verifier: pkce.verifier, code_challenge: pkce.challenge, code_challenge_method: "S256", state, nonce }),
      wireNote: "Kept in the browser's sessionStorage. Generated in your browser just now.",
      achieved: "The SPA holds a secret only it knows. Entra will only ever see its hash.",
      terms: ["pkce", "state", "nonce"],
      pkce,
    });
    add({
      phase: "signin",
      from: "spa",
      to: "entra",
      via: "browser",
      kind: "request",
      channel: "front",
      label: "redirect to /authorize",
      holds: { entra: ["code_challenge"], browser: ["URL with challenge"] },
      carries: "client_id, scope, code_challenge",
      title: "The SPA sends the browser to Entra ID with its request.",
      detail: "Everything is in the URL, so the browser, its history and extensions can see it. That is why it contains nothing secret: the challenge is only a hash. response_mode=fragment keeps the code that comes back out of server logs.",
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
      wireNote: "Line breaks added for readability.",
      reaction: "Entra checks that the client is known, the redirect URI is registered for it exactly (otherwise AADSTS50011) and the scopes exist. It stores the challenge.",
      achieved: "Entra knows which app wants which permissions for whoever signs in, and remembers the hash of the secret.",
      terms: ["authorization-server", "idp", "scope", "redirect-uri", "oidc", "front-channel"],
      authorizeUrl: authorizeBase,
    });
    add({
      phase: "signin",
      from: "entra",
      to: "user",
      via: "browser",
      kind: "response",
      channel: "front",
      label: "sign-in page",
      title: "Entra shows its own sign-in page.",
      detail: "The page belongs to login.microsoftonline.com, not to the app. If the user already has a session there (a cookie from an earlier sign-in), this step is skipped: that is single sign-on.",
      wire: response({ status: "200 OK", headers: { "Content-Type": "text/html" }, body: "<!-- Entra ID sign-in page: email, then password or passkey -->" }),
      achieved: "The user is talking to Entra directly.",
      terms: ["sso"],
    });
    add({
      phase: "signin",
      from: "user",
      to: "entra",
      via: "browser",
      kind: "request",
      channel: "front",
      label: "credentials + MFA",
      carries: "password or passkey",
      title: `${user.name.split(" ")[0]} proves their identity to Entra, not to the app.`,
      detail: "Password, passkey or authenticator app, as Entra's policies demand. Conditional Access can require MFA, a managed device or a trusted location here.",
      wire: request({ method: "POST", url: "/common/login", host: "login.microsoftonline.com", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: `login=${enc(user.upn)}\n&passwd=••••••••` }),
      wireNote: "Simplified. The real sign-in page uses several internal requests.",
      achieved: "The password went only to Entra.",
      terms: ["mfa", "conditional-access"],
      secures: ["pw"],
    });
    add({
      phase: "signin",
      from: "entra",
      to: "entra",
      kind: "internal",
      label: blockedAtSignIn ? "not assigned: stop" : "check user and assignment",
      holds: { entra: [`session: ${user.name.split(" ")[0]}`] },
      title: blockedAtSignIn
        ? "Entra finds that Leo is not assigned to the app and stops here."
        : "Entra checks the credentials, consent and, if required, the assignment.",
      detail: assignmentOn
        ? "Assignment required is on: Entra checks whether the user is assigned to the app, directly or through a group. Leo is not."
        : "Assignment required is off: anyone in the tenant may sign in. Whether they may do anything is left to the API.",
      reaction: blockedAtSignIn ? "Entra will show an error instead of issuing a code." : "Entra will issue a code.",
      achieved: blockedAtSignIn ? "Leo is authenticated, but not allowed to use the app." : "Entra has verified who the user is and that the app may act for them.",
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
        label: "error AADSTS50105",
        title: "Leo sees an error page from Entra. The app never receives a code.",
        detail: "AADSTS50105: the signed-in user is not assigned to a role for the application. The app does not even learn that Leo tried.",
        wire: response({ status: "200 OK", headers: { "Content-Type": "text/html" }, body: "AADSTS50105: Your administrator has configured the application Example Expenses to block users unless they are specifically granted ('assigned') access to the application." }),
        achieved: "Access was refused centrally, before the app was involved.",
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
      label: "redirect with code",
      holds: { spa: ["code"], browser: ["URL with code"] },
      carries: "code, state",
      title: "Entra sends the browser back to the app with a one-time code.",
      detail: "The code travels through the browser, so it may leak (history, extensions, a malicious app on a phone claiming the redirect). That is acceptable only because the code is short-lived (about a minute at Entra), single-use and useless without the PKCE secret. The SPA checks that state matches what it sent.",
      wire: response({
        status: "302 Found",
        headers: { Location: `${spa.redirectUri}#code=${short(code, 40)}&state=${state}&session_state=${randomString(8)}` },
      }),
      reaction: "The SPA compares state with the value it stored. A mismatch would mean the response belongs to someone else's request.",
      achieved: "The SPA holds a voucher and knows the response answers its own request.",
      terms: ["authorization-code"],
      secures: ["state"],
      tokens: [{ label: "Authorization code", kind: "opaque", value: code, note: "Opaque to the app. Valid about a minute, once." }],
    });

    if (o.attack === "on") {
      add({
        phase: "tokens",
        from: "browser",
        to: "attacker",
        kind: "request",
        channel: "front",
        label: "code leaks",
        holds: { attacker: ["code"] },
        carries: "code",
        title: "A malicious browser extension copies the code from the address bar.",
        detail: "Front-channel data can leak. The attacker now has a valid, unused code, but not the code_verifier, which never left the SPA.",
        achieved: "The attacker holds the code.",
        outcome: "error",
      });
      add({
        phase: "tokens",
        from: "attacker",
        to: "entra",
        kind: "request",
        channel: "back",
        label: "POST /token without verifier",
        carries: "code",
        title: "The attacker tries to redeem the code.",
        detail: "Without the verifier the attacker can only guess. Entra hashes whatever it gets and compares it with the stored challenge.",
        wire: request({
          method: "POST",
          url: tokenUrl,
          host: "login.microsoftonline.com",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: formBody({ client_id: spa.clientId, grant_type: "authorization_code", code: short(code, 40), redirect_uri: enc(spa.redirectUri), code_verifier: randomString(32) }),
        }),
        achieved: "The attempt reaches Entra.",
      });
      add({
        phase: "tokens",
        from: "entra",
        to: "attacker",
        kind: "response",
        channel: "back",
        label: "400 invalid_grant",
        title: "Entra refuses: the hash of the attacker's verifier does not match the challenge.",
        detail: "This is exactly what PKCE is for. Before PKCE, the stolen code alone would have been enough for a public client.",
        wire: response({
          status: "400 Bad Request",
          headers: { "Content-Type": "application/json" },
          body: json({ error: "invalid_grant", error_description: "AADSTS501481: The Code_Verifier does not match the code_challenge supplied in the authorization request." }),
        }),
        achieved: "The stolen code is worthless.",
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
      title: "The SPA redeems the code directly at Entra's token endpoint and reveals the secret.",
      detail: "A direct HTTPS request from the browser (CORS), not a redirect. There is no client secret: a public client cannot keep one. The code_verifier proves this is the same app that started the sign-in.",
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
      wireNote: "Line breaks added for readability.",
      achieved: "Entra receives the code together with the secret behind the hash.",
      terms: ["token-endpoint", "back-channel"],
    });
    add({
      phase: "tokens",
      from: "entra",
      to: "entra",
      kind: "internal",
      label: "SHA-256(verifier) = challenge?",
      title: "Entra hashes the verifier and compares it with the challenge it stored at the start.",
      detail: "It also checks that the code is unused and unexpired and that client_id and redirect_uri match the original request. Any mismatch ends the flow with invalid_grant.",
      widget: "pkce-verify",
      pkce,
      achieved: "Entra knows the redeemer is the app that started the sign-in.",
      secures: ["pkce"],
    });
    add({
      phase: "tokens",
      from: "entra",
      to: "spa",
      kind: "response",
      channel: "back",
      label: "200: three tokens",
      holds: { spa: ["ID token", "access token", "refresh token"] },
      carries: "id_token, access_token, refresh_token",
      title: "Entra returns three tokens, each with its own job.",
      detail: "ID token: who signed in, for the SPA. Access token: the key card, for the API. Refresh token: to get new access tokens later without asking Mia again. Entra picks a random access token lifetime between 60 and 90 minutes.",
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
      wireNote: "Tokens shortened here; open them in full below.",
      achieved: "The SPA holds an ID token, an access token and a refresh token.",
      terms: ["id-token", "access-token", "refresh-token", "jwt"],
      tokens: [
        { label: "ID token", kind: "jwt", value: id, audience: "for the SPA", notes: ID_TOKEN_NOTES },
        { label: "Access token", kind: "jwt", value: at.token, audience: "for the Expenses API", notes: ACCESS_TOKEN_NOTES },
        { label: "Refresh token", kind: "opaque", value: rt, note: "Encrypted by Microsoft and opaque to the app. Never parse it. In a SPA it lives 24 hours at most." },
      ],
    });
    add({
      phase: "tokens",
      from: "spa",
      to: "spa",
      kind: "internal",
      label: "validate ID token",
      holds: { spa: [`signed in: ${user.name.split(" ")[0]}`] },
      title: `The SPA checks the ID token and greets ${user.name.split(" ")[0]}.`,
      detail: "MSAL checks the signature, the issuer (this tenant), that the audience is the SPA's own client ID, that it has not expired, and that nonce matches the value from step 3. Then the app can show the user's name.",
      widget: "verify",
      verifyToken: id,
      tokens: [{ label: "ID token", kind: "jwt", value: id, audience: "for the SPA", notes: ID_TOKEN_NOTES, highlight: ["iss", "aud", "exp", "nonce", "oid"] }],
      achieved: `The SPA knows reliably who signed in: signed by Entra, for this app, from this sign-in.`,
      terms: ["claim", "issuer", "audience"],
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
      title: "The SPA calls the API and attaches the access token.",
      detail: "Only the access token goes to the API, never the ID token. Whoever holds a bearer token can use it, which is why it is short-lived.",
      wire: request({ url: "/reports", host: "api.expenses.example.com", headers: { Authorization: `Bearer ${short(at.token, 40)}`, Origin: spa.origin } }),
      achieved: "The API has a request and a token. It trusts neither yet.",
      terms: ["bearer", "resource-server"],
      tokens: [{ label: "Access token", kind: "jwt", value: at.token, audience: "for the Expenses API", notes: ACCESS_TOKEN_NOTES }],
    });
    add({
      phase: "call",
      from: "api",
      to: "entra",
      kind: "request",
      channel: "back",
      label: "GET /discovery/v2.0/keys",
      title: "The API fetches Entra's public signing keys, once, then caches them.",
      detail: "The token header names its key (kid). The API looks it up in the JWKS. It refetches only when it meets an unknown kid, which happens when Entra rotates keys.",
      wire: request({ url: `/${WORLD.tenantId}/discovery/v2.0/keys`, host: "login.microsoftonline.com" }),
      achieved: "The API asks for the keys it needs to check signatures.",
      terms: ["jwks", "key-rotation"],
    });
    add({
      phase: "call",
      from: "entra",
      to: "api",
      kind: "response",
      channel: "back",
      label: "200: JWKS",
      holds: { api: ["Entra public keys"] },
      carries: "public keys",
      title: "Entra returns its public keys.",
      detail: "Only public keys: anyone may have them. With them the API can check every token offline, without asking Entra about each request.",
      widget: "jwks",
      wire: response({ status: "200 OK", headers: { "Content-Type": "application/json" }, body: json({ keys: [{ ...ctx.keys.entra.jwk, n: short(ctx.keys.entra.jwk.n, 40) }] }) }),
      wireNote: "The modulus n is shortened. This key was generated in your browser and signed every token on this page.",
      achieved: "The API can verify Entra's signatures on its own.",
    });
    add({
      phase: "call",
      from: "api",
      to: "api",
      kind: "internal",
      label: "validate access token",
      holds: { api: [`caller: ${user.name.split(" ")[0]}`] },
      title: "The API validates the token before it trusts a single claim in it.",
      detail: `Signature with the key named by kid; iss is the Example Corp tenant; aud is the API's own client ID; exp and nbf; scp contains ${api.scope}. Any failure returns 401 with WWW-Authenticate: Bearer error="invalid_token".`,
      widget: "verify",
      verifyToken: at.token,
      tokens: [{ label: "Access token", kind: "jwt", value: at.token, audience: "for the Expenses API", notes: ACCESS_TOKEN_NOTES, highlight: ["iss", "aud", "exp", "nbf", "scp"] }],
      achieved: "The token is genuine and meant for this API. The API knows who the user is.",
      terms: ["validation"],
      secures: ["valid"],
    });
    add({
      phase: "decide",
      from: "api",
      to: "api",
      kind: "internal",
      label: user.inGroup ? "roles has Approver: allow" : "no roles: deny",
      title: user.inGroup
        ? "The API finds the role Expenses.Approver in the token and allows the request."
        : "The token has no roles claim: Leo is signed in, but not allowed.",
      detail: `Authentication said who it is; now authorization decides what they may do. The API looks for ${api.userRole} in roles and identifies the user by oid + tid, never by name or email, which can change.`,
      tokens: [{ label: "Access token", kind: "jwt", value: at.token, audience: "for the Expenses API", notes: ACCESS_TOKEN_NOTES, highlight: user.inGroup ? ["roles", "oid", "tid"] : ["oid", "tid"] }],
      achieved: user.inGroup ? "Mia is allowed, based on a role managed in Entra." : "Leo is refused, although his token is perfectly valid.",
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
      title: user.inGroup ? "The API returns Mia's reports." : "The API answers 403 Forbidden.",
      detail: user.inGroup
        ? "From here on, every call carries the same access token until it expires. Then the refresh token takes over."
        : "401 would mean \"I don't know who you are\". 403 means \"I know who you are, and you may not\".",
      wire: user.inGroup
        ? response({ status: "200 OK", headers: { "Content-Type": "application/json" }, body: json([{ id: 4711, title: "Conference travel", amount: 1280, status: "pending" }]) })
        : response({ status: "403 Forbidden", headers: { "Content-Type": "application/json" }, body: json({ error: "forbidden", message: `Role ${api.userRole} required.` }) }),
      achieved: user.inGroup ? "Mia sees her data." : "Leo sees \"no access\".",
      outcome: user.inGroup ? "success" : "error",
      end: true,
    });
    return steps;
  },
};

export default flow;
