import { createPkce, createSigningKey, randomString, sha256B64url, signJwt } from "../engine/crypto";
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
  aud: "The BFF's client ID. The ID token is for the backend that signed Mia in; the browser never sees it.",
  sub: "Mia's ID as seen by the BFF only (pairwise). It differs from the sub the SPA got in flow 1, because the BFF is a different app registration.",
};
const ACCESS_TOKEN_NOTES = {
  aud: "The Expenses API's client ID, as in flow 1.",
  azp: "The BFF's client ID: the app that asked for the token on Mia's behalf.",
  azpacr: "2: the BFF proved who it is with a certificate. In flow 1 this was 0, because the SPA could not prove anything. An API can require 1 or 2 if it only wants callers that authenticate.",
  roles: "Granted because Mia is in the group sg-expenses-approvers, assigned to the app role Expenses.Approver.",
  scp: "The delegated permission: the BFF may call the API as Mia.",
};
const ASSERTION_NOTES = {
  iss: "The BFF's client ID: the BFF issued this assertion itself.",
  sub: "Again the BFF's client ID: the assertion is about the BFF, not about a user.",
  aud: "Entra's token endpoint. The assertion is only valid there and cannot be replayed elsewhere.",
  exp: "Expires after ten minutes. Entra accepts assertions only for a short time.",
  jti: "A fresh random ID for every assertion, so a captured one cannot be sent a second time.",
};

const GLOSSARY = {
  bff: ["Backend for Frontend (BFF)", "A small server that belongs to one web app. It runs the sign-in, keeps the tokens and calls APIs for the browser, which only gets a session cookie."],
  httponly: ["HttpOnly", "A cookie attribute: the browser sends the cookie with requests, but JavaScript on the page cannot read it (document.cookie does not show it)."],
  samesite: ["SameSite", "A cookie attribute: the browser leaves the cookie off requests that other sites trigger. Strict: never from another site; Lax: only on top-level links."],
  xss: ["XSS (cross-site scripting)", "Foreign JavaScript running inside your page, for example through an unescaped comment or a compromised npm package. It can do anything the page can do."],
  csrf: ["CSRF (cross-site request forgery)", "Another site makes the user's browser send a request to your app, and the browser adds the user's cookie. SameSite cookies and a custom request header stop it."],
  "client-assertion": ["Client assertion", "A short-lived JWT a confidential client signs with its private key to prove its identity at the token endpoint. Safer than a client secret: the private key never leaves the client."],
};

const flow = {
  id: "bff",
  title: "Backend for Frontend",
  subtitle: "Tokens stay on the server",
  tagline: "The same sign-in as flow 1, but the tokens never reach the browser: it only gets a session cookie.",
  status: "Recommended",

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
    what: "A small server-side backend that belongs to the app, the Backend for Frontend, runs the sign-in, keeps the tokens and calls the API. The browser only gets a session cookie that JavaScript cannot read, so a malicious script in the page finds no token to steal.",
    when: "Browser apps that handle sensitive data. RFC 10017 (OAuth 2.0 for Browser-Based Applications, August 2026) recommends it first, ahead of a backend that only fetches tokens for the browser and ahead of a pure browser client as in flow 1.",
    today: "Web apps with their own server (ASP.NET Core, Spring Boot, Node.js) that sign users in with a cookie session, and dedicated BFF components in front of single-page apps.",
    crypto: "As in flow 1: PKCE with SHA-256, tokens signed with RS256. New: the BFF proves who it is with a client assertion, a JWT signed with its certificate's private key (RS256). The cookie holds only a random session ID.",
    libraries: "@azure/msal-node (Node.js), Microsoft.Identity.Web (.NET), Spring Security OAuth2 Client (Java), Duende BFF (.NET), openid-client (Node.js).",
  },

  compare: {
    title: "What changes compared with flow 1",
    items: [
      "A new party: the BFF, a server that belongs to the app. In Entra it is registered with the platform \"Web\" instead of \"Single-page application\", as a confidential client.",
      "The BFF creates PKCE, state and nonce. The browser only follows redirects.",
      "The BFF redeems the code server to server, with client authentication (a certificate) and PKCE.",
      "New step: the BFF sets an HttpOnly session cookie. The tokens stay in the BFF's server-side cache.",
      "The browser calls the BFF with the cookie; the BFF calls the API with the bearer token.",
      "The BFF refreshes tokens itself. As a confidential client it gets refresh tokens that last 90 days instead of 24 hours.",
    ],
  },

  setup: [
    ["Expenses API", "As in flow 1: scope Expenses.ReadWrite, app role Expenses.Approver, v2.0 tokens."],
    [BFF.name, `App registration, platform "Web", redirect URI ${BFF.redirectUri}, permission Expenses.ReadWrite with admin consent. A certificate is uploaded: Entra stores only its public key; the private key stays on the server, ideally in a key vault.`],
    ["Group sg-expenses-approvers", "As in flow 1: assigned to the app role Expenses.Approver. Mia is a member."],
  ],

  phases: [
    {
      id: "signin",
      title: "Sign in",
      checkpoint: {
        have: "Entra knows who is at the keyboard. The BFF holds the PKCE secret; the browser holds nothing of value.",
        secured: ["The app never saw the password: the user typed it at Entra."],
        missing: "The BFF needs proof of the sign-in and a token for the API.",
      },
    },
    {
      id: "tokens",
      title: "Get tokens",
      checkpoint: {
        have: "The BFF holds the ID, access and refresh tokens. The browser has seen only the one-time code.",
        secured: [
          "An intercepted code is useless: it needs the PKCE secret and the BFF's private key.",
          "Entra knows the tokens went to the real BFF (client authentication).",
          "The ID token comes from this sign-in (nonce) and is signed by Entra.",
        ],
        missing: "The browser has no way yet to show that it belongs to Mia's sign-in.",
      },
    },
    {
      id: "session",
      title: "Start the session",
      checkpoint: {
        have: "The browser holds a session cookie; the BFF holds the tokens, filed under that session.",
        secured: [
          "No token reached the browser, so a script in the page has none to steal.",
          "JavaScript cannot read the cookie (HttpOnly), it travels only over HTTPS (Secure), and other sites cannot make the browser send it (SameSite).",
        ],
        missing: "The API has not been called yet.",
      },
    },
    {
      id: "call",
      title: "Call the API",
      checkpoint: {
        have: "Mia sees her reports. The API checked a token, the browser only showed a cookie.",
        secured: ["The API accepts only genuine tokens meant for it, and only approvers get in."],
        missing: "",
      },
    },
  ],

  checklist: [
    { id: "pw", label: "The app never sees the password" },
    { id: "authn", label: "Entra has verified who the user is" },
    { id: "state", label: "The response belongs to the BFF's own request" },
    { id: "pkce", label: "A stolen code is useless" },
    { id: "client", label: "Entra knows the tokens go to the real BFF" },
    { id: "idtoken", label: "The BFF knows who signed in" },
    { id: "notoken", label: "No token ever reaches the browser" },
    { id: "cookie", label: "Scripts cannot read the cookie, other sites cannot send it" },
    { id: "valid", label: "The API only accepts genuine tokens meant for it" },
    { id: "role", label: "Only approvers get access" },
  ],

  summary: {
    achieved: "The same sign-in and identity as in flow 1, but no token in the browser. The BFF holds the tokens; the browser holds a cookie it cannot even read.",
    protects: [
      "Token theft through XSS: there is no token in the browser to steal",
      "Reading or sending the session cookie from scripts or other sites (HttpOnly, Secure, SameSite)",
      "Stolen authorization codes (PKCE and client authentication)",
      "Tokens issued to an impostor app (client authentication with a certificate)",
      "Forged sign-in responses, CSRF (state); replayed ID tokens (nonce)",
      "Forged, altered or misdirected tokens (signature, aud)",
    ],
    doesNot: "Script injected into the open tab (XSS) can still send requests through the BFF as long as the session lasts, because the browser adds the cookie. It cannot take a token away, but it can act as Mia while she has the page open. Preventing XSS (Content Security Policy, escaping) stays necessary.",
  },

  glossary: GLOSSARY,

  async build(ctx) {
    const user = users.mia;
    const first = user.name.split(" ")[0];
    const now = nowSeconds();
    const pkce = await createPkce();
    const state = randomString(16);
    const nonce = randomString(16);
    const code = authorizationCode();
    const sessionId = randomString(32);
    const key = ctx.keys.entra;

    // The BFF's certificate. Only the key pair is real; the thumbprint stands in for the
    // SHA-256 hash of the certificate, which Entra knows from the upload.
    const certKey = await createSigningKey();
    const thumbprint = await sha256B64url(certKey.jwk.n);
    // Signed without kid: Entra finds the certificate through x5t#S256.
    const assertion = await signJwt(
      { typ: "JWT", alg: "RS256", "x5t#S256": thumbprint },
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

    const steps = [];
    const add = (s) => steps.push(s);

    add({
      phase: "signin",
      from: "user",
      to: "browser",
      kind: "user",
      label: "opens expenses.example.com",
      title: `${first} types the app's address into the browser.`,
      detail: "The same start as in flow 1. What differs is behind the address: not just static files, but a server that belongs to the app.",
      achieved: "Starting point: someone wants to use the app, and nobody knows who yet.",
      terms: ["resource-owner", "user-agent"],
    });
    add({
      phase: "signin",
      from: "browser",
      to: "bff",
      kind: "request",
      channel: "back",
      label: "GET / (no cookie)",
      title: "The browser asks the app's own backend, the BFF, for the page.",
      detail: "The BFF serves the app and answers its API calls under the same address. The request carries no session cookie, so the BFF knows nobody is signed in in this browser.",
      wire: request({ url: "/", host: "expenses.example.com", headers: { Accept: "text/html" } }),
      reaction: "The BFF finds no session and starts the sign-in itself.",
      achieved: "The BFF knows it has to sign someone in.",
      terms: ["bff", "confidential-client"],
    });
    add({
      phase: "signin",
      from: "bff",
      to: "bff",
      kind: "internal",
      label: "create PKCE, state, nonce",
      holds: { bff: ["code_verifier", "state", "nonce"] },
      title: "The BFF, not the browser, invents the PKCE secret and the two random values.",
      detail: "Exactly what the SPA did in flow 1, but on the server. The code_verifier never leaves the BFF until it redeems the code; the BFF files verifier and nonce under the value of state, to find them again when the browser returns.",
      widget: "pkce",
      pkce,
      pkceHolder: "the BFF",
      wire: json({ code_verifier: pkce.verifier, code_challenge: pkce.challenge, code_challenge_method: "S256", state, nonce }),
      wireNote: "Kept in the BFF's server-side store. Generated in your browser just now.",
      achieved: "The BFF holds a secret that never touches the browser. Entra will only see its hash.",
      terms: ["pkce", "state", "nonce"],
    });
    add({
      phase: "signin",
      from: "bff",
      to: "entra",
      via: "browser",
      kind: "request",
      channel: "front",
      label: "redirect to /authorize",
      holds: { entra: ["code_challenge"], browser: ["URL with challenge"] },
      carries: "client_id, scope, code_challenge",
      title: "The BFF answers with a redirect that sends the browser to Entra ID.",
      detail: "The browser only follows the redirect. The URL holds the BFF's client ID and its redirect URI on the server. response_mode=query is the default for web apps: the code will come back in the URL to the BFF.",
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
      wireNote: "Line breaks added for readability.",
      reaction: "Entra checks the client, the registered redirect URI and the scopes, and stores the challenge.",
      achieved: "Entra knows which app wants which permissions and remembers the hash of the BFF's secret.",
      terms: ["authorization-server", "idp", "scope", "redirect-uri", "front-channel"],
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
      detail: "Unchanged from flow 1. With an existing Entra session (single sign-on) this step is skipped.",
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
      title: `${first} proves her identity to Entra, not to the app.`,
      detail: "Password, passkey or authenticator app, as Entra's policies demand. Conditional Access applies as in flow 1.",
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
      label: "check user and consent",
      holds: { entra: [`session: ${first}`] },
      title: "Entra checks the credentials and that the BFF may act for her.",
      detail: "Admin consent for Expenses.ReadWrite was granted to the BFF's app registration, so Mia is not asked.",
      reaction: "Entra will issue a code.",
      achieved: "Entra has verified who the user is and that the BFF may act for her.",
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
      label: "redirect with code",
      holds: { browser: ["URL with code"], bff: ["code"] },
      carries: "code, state",
      title: "Entra sends the browser back to the BFF's callback with a one-time code.",
      detail: "The browser passes the code on to the server. The BFF looks up the verifier and nonce it filed under state; an unknown state means the response does not belong to a sign-in it started.",
      wire: response({
        status: "302 Found",
        headers: { Location: `${BFF.redirectUri}?code=${short(code, 40)}&state=${state}&session_state=${randomString(8)}` },
      }),
      reaction: "The BFF finds its own stored state and accepts the response.",
      achieved: "The BFF holds a voucher and knows the response answers its own request.",
      terms: ["authorization-code"],
      secures: ["state"],
      tokens: [{ label: "Authorization code", kind: "opaque", value: code, note: "Opaque. Valid about a minute, once. Without the verifier and the BFF's private key it is worthless." }],
    });
    add({
      phase: "tokens",
      from: "bff",
      to: "entra",
      kind: "request",
      channel: "back",
      label: "POST /token + client assertion",
      carries: "code, code_verifier, client_assertion",
      title: "The BFF redeems the code server to server and proves who it is.",
      detail: "Two proofs instead of one. code_verifier shows that this is the party that started the sign-in (PKCE). client_assertion shows that this is the real BFF: a JWT the BFF has just signed with its certificate's private key. No Origin header and no CORS: the browser is not involved.",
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
      wireNote: "Line breaks added for readability. The assertion is shortened; open it in full below.",
      achieved: "Entra receives the code with both proofs: the PKCE secret and a signed assertion.",
      terms: ["token-endpoint", "back-channel", "client-assertion"],
      tokens: [{ label: "Client assertion", kind: "jwt", value: assertion, audience: "for Entra's token endpoint", notes: ASSERTION_NOTES, key: certKey, issuer: "the BFF certificate" }],
    });
    add({
      phase: "tokens",
      from: "entra",
      to: "entra",
      kind: "internal",
      label: "check assertion and PKCE",
      title: "Entra checks the assertion against the uploaded certificate, then the PKCE secret.",
      detail: "x5t#S256 names the certificate. Entra verifies the signature with its public key and checks aud, exp and that jti is new. Then it hashes the verifier and compares it with the challenge from step 4. A client secret would also work (azpacr 1), but it is a password that can leak; the private key never leaves the BFF.",
      widget: "pkce-verify",
      pkce,
      pkceHolder: "the BFF",
      tokens: [{ label: "Client assertion", kind: "jwt", value: assertion, audience: "for Entra's token endpoint", notes: ASSERTION_NOTES, key: certKey, issuer: "the BFF certificate", highlight: ["iss", "aud", "exp", "jti"] }],
      achieved: "Entra knows the redeemer started the sign-in and is the registered BFF.",
      secures: ["pkce", "client"],
    });
    add({
      phase: "tokens",
      from: "entra",
      to: "bff",
      kind: "response",
      channel: "back",
      label: "200: three tokens",
      holds: { bff: ["ID token", "access token", "refresh token"] },
      carries: "id_token, access_token, refresh_token",
      title: "Entra returns the three tokens to the BFF, not to the browser.",
      detail: "Same three tokens as in flow 1. Two differences: the access token records that the client authenticated with a certificate (azpacr 2), and the refresh token of a confidential client lasts 90 days instead of 24 hours.",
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
      wireNote: "Tokens shortened here; open them in full below.",
      achieved: "The BFF holds an ID token, an access token and a refresh token. The browser holds none of them.",
      terms: ["id-token", "access-token", "refresh-token", "jwt"],
      tokens: [
        { label: "ID token", kind: "jwt", value: id, audience: "for the BFF", notes: ID_TOKEN_NOTES },
        { label: "Access token", kind: "jwt", value: at.token, audience: "for the Expenses API", notes: ACCESS_TOKEN_NOTES, highlight: ["azp", "azpacr"] },
        { label: "Refresh token", kind: "opaque", value: rt, note: "Opaque, never parse it. For a confidential client it is valid for 90 days and is replaced at every use." },
      ],
    });
    add({
      phase: "session",
      from: "bff",
      to: "bff",
      kind: "internal",
      label: "validate ID token, open session",
      holds: { bff: [`session → ${first}'s tokens`] },
      title: `The BFF checks the ID token and opens a server-side session for ${first}.`,
      detail: "Signature, issuer, audience (the BFF's own client ID), expiry and nonce, as the SPA did in flow 1. Then the BFF stores the tokens in its cache under a new random session ID.",
      widget: "verify",
      verifyToken: id,
      tokens: [{ label: "ID token", kind: "jwt", value: id, audience: "for the BFF", notes: ID_TOKEN_NOTES, highlight: ["iss", "aud", "exp", "nonce", "oid"] }],
      achieved: "The BFF knows reliably who signed in and keeps her tokens on the server.",
      terms: ["claim", "issuer", "audience"],
      secures: ["idtoken"],
    });
    add({
      phase: "session",
      from: "bff",
      to: "browser",
      kind: "response",
      channel: "back",
      label: "Set-Cookie __Host-session",
      holds: { browser: ["session cookie (HttpOnly)"] },
      carries: "session ID, no token",
      title: "The browser gets a session cookie, and nothing else.",
      detail: "The cookie holds a random ID that means nothing outside the BFF. HttpOnly: JavaScript cannot read it. Secure: only sent over HTTPS. SameSite=Strict: not sent when another site triggers the request (Strict also leaves it off when Mia follows a link from another site, so many apps choose Lax plus a request header check). The __Host- prefix makes the browser enforce Secure, Path=/ and no Domain, so only this exact host gets it.",
      wire: response({
        status: "302 Found",
        headers: {
          Location: "/",
          "Set-Cookie": `__Host-session=${sessionId}; Path=/; Secure; HttpOnly; SameSite=Strict`,
        },
      }),
      reaction: "The browser stores the cookie and loads the app. A script calling document.cookie sees nothing of it.",
      achieved: "Mia's browser holds a session, not a token.",
      terms: ["httponly", "samesite", "xss"],
      secures: ["notoken", "cookie"],
    });

    add({
      phase: "call",
      from: "browser",
      to: "bff",
      kind: "request",
      channel: "back",
      label: "GET /api/reports + cookie",
      carries: "session cookie",
      title: "The app's JavaScript asks its own BFF for the reports; the browser adds the cookie.",
      detail: "The page calls the BFF on its own origin, without an Authorization header. The custom header X-CSRF is a second guard: other sites cannot send custom headers without CORS permission, which the BFF never grants.",
      wire: request({ url: "/api/reports", host: "expenses.example.com", headers: { Cookie: `__Host-session=${short(sessionId, 16)}`, "X-CSRF": "1" } }),
      reaction: "The BFF looks up the session and finds Mia's access token in its cache.",
      achieved: "The BFF knows which session is asking and holds the matching token.",
      terms: ["csrf"],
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
      title: "The BFF calls the API and attaches the access token.",
      detail: "From the API's point of view nothing changes: a request with a bearer token, as in flow 1. The token now travels only between two servers. When it expires, the BFF uses the refresh token without involving the browser.",
      wire: request({ url: "/reports", host: "api.expenses.example.com", headers: { Authorization: `Bearer ${short(at.token, 40)}` } }),
      achieved: "The API has a request and a token. It trusts neither yet.",
      terms: ["bearer", "resource-server"],
      tokens: [{ label: "Access token", kind: "jwt", value: at.token, audience: "for the Expenses API", notes: ACCESS_TOKEN_NOTES }],
    });
    add({
      phase: "call",
      from: "api",
      to: "api",
      kind: "internal",
      label: "validate token, check role",
      holds: { api: [`caller: ${first} via BFF`] },
      title: "The API validates the token and finds the role Expenses.Approver.",
      detail: `Signature with Entra's published key (fetched once from the JWKS, as in flow 1), iss, aud, exp, nbf and scp ${api.scope}. Then the decision: ${api.userRole} in roles. azp and azpacr tell the API which app is asking and that it authenticated.`,
      widget: "verify",
      verifyToken: at.token,
      tokens: [{ label: "Access token", kind: "jwt", value: at.token, audience: "for the Expenses API", notes: ACCESS_TOKEN_NOTES, highlight: ["iss", "aud", "exp", "scp", "roles", "azp", "azpacr"] }],
      achieved: "The token is genuine and meant for this API, and Mia may approve expenses.",
      terms: ["validation", "app-role"],
      secures: ["valid", "role"],
    });
    add({
      phase: "call",
      from: "api",
      to: "bff",
      kind: "response",
      channel: "back",
      label: "200 OK",
      carries: "reports",
      title: "The API returns Mia's reports to the BFF.",
      detail: "The answer goes to the server that asked, not to the browser.",
      wire: response({ status: "200 OK", headers: { "Content-Type": "application/json" }, body: json([{ id: 4711, title: "Conference travel", amount: 1280, status: "pending" }]) }),
      achieved: "The BFF has the data.",
    });
    add({
      phase: "call",
      from: "bff",
      to: "browser",
      kind: "response",
      channel: "back",
      label: "200 OK: data, no token",
      carries: "reports",
      title: "The BFF passes the data on to the browser.",
      detail: "The browser receives the reports, nothing more. Look at the map: the browser holds a cookie and a few spent URLs, while every token sits in the BFF.",
      wire: response({ status: "200 OK", headers: { "Content-Type": "application/json" }, body: json([{ id: 4711, title: "Conference travel", amount: 1280, status: "pending" }]) }),
      achieved: "Mia sees her data, and her browser never held a token.",
      outcome: "success",
      end: true,
    });
    return steps;
  },
};

export default flow;
