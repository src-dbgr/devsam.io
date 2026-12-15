import { createSigningKey, signJwt, sha256B64url } from "../engine/crypto";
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
    { typ: "JWT", alg: "RS256", x5t: key.kid },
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
async function clientAssertion(certKey, thumbprint, now) {
  return signJwt(
    { typ: "JWT", alg: "RS256", "x5t#S256": thumbprint },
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
  aud: "The Expenses API. Graph would reject this token: it is not addressed to Graph. That is why the API cannot simply forward it.",
  iss: "v2.0 issuer, because the Expenses API asked for v2.0 tokens in its registration.",
  azp: "The SPA: the app Mia signed in to.",
  scp: "What the SPA may do in the Expenses API on Mia's behalf. Nothing about Graph.",
  ver: "2.0: the Expenses API chose this format for its own tokens.",
};

const TOKEN_B_NOTES = {
  aud: "Microsoft Graph. Only Graph accepts this token, and the Expenses API cannot use it against itself.",
  iss: "The v1.0 issuer (sts.windows.net). Graph only takes v1.0 tokens: the API a token is for decides its format.",
  appid: "The Expenses API: the app that asks Graph for Mia's data. In token A this place was taken by the SPA (azp).",
  appidacr: "2: the Expenses API proved its identity with a certificate when it asked for this token.",
  app_displayname: "Display name of the app acting for the user.",
  scp: "Only User.Read: what an admin allowed the Expenses API to do in Graph on behalf of a user.",
  oid: "Still Mia. The token was exchanged, the person stayed the same.",
  upn: "Mia's sign-in name, in v1.0 format. Display and lookup only, never for access decisions.",
  sub: "Pairwise again, so different from token A: this is Mia as Graph sees her.",
  acr: "Authentication context class: 1 = the user signed in with more than nothing.",
  amr: "How Mia signed in at the start: password and MFA. Carried over from token A's sign-in.",
  given_name: "Mia's first name, display only.",
  family_name: "Mia's last name, display only.",
  idtyp: "user: a token for a person, not for an app on its own.",
  ver: "1.0: Graph's format.",
};

const ASSERTION_NOTES = {
  aud: "Entra's token endpoint. The assertion is only valid there, so it cannot be replayed elsewhere.",
  iss: "The Expenses API's client ID: the API vouches for itself.",
  sub: "Also the API's client ID: the API is talking about itself.",
  jti: "A unique ID, so Entra can refuse the same assertion twice.",
  exp: "Valid ten minutes at most. A leaked assertion is useless soon after.",
};

const GRAPH_VERIFY_NOTE =
  "Checking is greyed out on purpose. Microsoft says Graph tokens are meant for Graph alone: their format may change, and third parties should not validate them. The Expenses API just passes token B on. Only Graph checks it.";

const ERRORS = {
  consent: {
    label: "no consent: stop",
    title: "Entra finds that nobody has consented to Graph User.Read for the Expenses API.",
    reply: {
      error: "invalid_grant",
      error_description: `AADSTS65001: The user or administrator has not consented to use the application with ID '${api.clientId}' named '${api.name}'. Send an interactive authorization request for this user and resource.`,
      error_codes: [65001],
      suberror: "consent_required",
    },
    detail: "Mia never sees the Expenses API, so she cannot consent here. The admin skipped the consent step in the setup. Entra does not issue a token.",
    fix: "An admin grants consent for User.Read to the Expenses API once for the whole company. Alternatively Mia is asked at her next sign-in to the SPA, if the SPA is registered as a known client of the API.",
    // Token A is fine; the API's own grant for Graph is missing. So no scope hint for
    // the SPA: asking Entra for Graph scopes itself would not fix the API's grant.
    status: "403 Forbidden",
    wwwAuth: `Bearer error="insufficient_scope", error_description="The Expenses API lacks consent for Graph User.Read"`,
  },
  ca: {
    label: "MFA required: stop",
    title: "A Conditional Access policy on Graph demands MFA, and this time Mia signed in with her password only.",
    reply: {
      error: "interaction_required",
      error_description: "AADSTS50076: Due to a configuration change made by your administrator, or because you moved to a new location, you must use multi-factor authentication to access 'https://graph.microsoft.com'.",
      error_codes: [50076],
      suberror: "basic_action",
      claims: '{"access_token":{"capolids":{"essential":true,"values":["7d1c9e2a-3b4f-4a6d-8e5c-0f2b9a7d6c41"]}}}',
    },
    detail: "Assume a variant of the first flow: the Expenses app itself does not require MFA, so Mia used only her password. The policy applies to Graph, not to the Expenses API, so it only shows up now. The API cannot do MFA for Mia: only Mia can, in her browser. Entra returns a claims challenge that says what is missing.",
    fix: "MSAL in the SPA sends Mia back to Entra with the claims challenge. She completes MFA, the SPA gets a new token A, and the call is retried.",
    status: "401 Unauthorized",
  },
};

const flow = {
  id: "on-behalf-of",
  title: "On-Behalf-Of",
  subtitle: "Expenses API calls Graph as Mia",
  tagline: "An API that received a user's token asks for a token for another API, for the same user.",
  status: "Special case",

  options: [
    {
      id: "result",
      label: "What Entra finds at the exchange",
      choices: [
        { value: "ok", label: "All in place" },
        { value: "consent", label: "Consent missing" },
        { value: "ca", label: "MFA required for Graph" },
      ],
      default: "ok",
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
    what: "A middle-tier API receives a user's access token and needs to call a further API in that user's name. It may not forward the token, because the token is addressed to itself. Instead it hands the token to Entra and gets a new one for the further API, for the same user, without asking the user again.",
    when: "An API that has to call Microsoft Graph or another downstream API as the signed-in user, so that the user's own permissions apply there. Only for confidential clients: the API needs a certificate or secret.",
    today: "Backends that read the user's profile, mail, calendar or files from Graph; APIs that call other internal APIs with the user's identity. Related to the standard Token Exchange (RFC 8693), but Microsoft's own variant with its own parameters.",
    crypto: "Token A and token B are RS256 JWTs signed by Entra. The API proves its identity with a client assertion: a JWT signed with the private key of its certificate (RFC 7523).",
    libraries: "Microsoft.Identity.Web (.NET, EnableTokenAcquisitionToCallDownstreamApi), @azure/msal-node (acquireTokenOnBehalfOf), MSAL4J and MSAL Python.",
  },

  setup: [
    ["Expenses API: certificate", "A certificate (public key) uploaded to the API's app registration. The private key stays with the API, ideally in a key vault. A client secret would also work, but is a shared password."],
    ["Expenses API: Graph permission", "Delegated permission User.Read on Microsoft Graph, with admin consent granted for Example Corp."],
    ["Everything from the first flow", "Mia signed in to the SPA, which holds token A for the Expenses API."],
  ],

  phases: [
    {
      id: "call",
      title: "Receive Mia's token",
      checkpoint: {
        have: "The Expenses API holds Mia's token A and has checked it.",
        secured: ["Token A is genuine and meant for the Expenses API, and for nobody else."],
        missing: "Token A is useless at Graph. The API needs a token addressed to Graph.",
      },
    },
    {
      id: "exchange",
      title: "Exchange the token",
      checkpoint: {
        have: "The API holds token B for Graph, still in Mia's name.",
        secured: [
          "Only the real Expenses API could exchange the token: it had to prove its identity.",
          "Token B allows no more than Mia's sign-in and the admin's consent together.",
        ],
        missing: "Graph has not seen anything yet.",
      },
    },
    {
      // Same phase as "exchange", for runs where Entra refuses (options consent, ca).
      id: "refused",
      title: "Exchange the token",
      checkpoint: {
        have: "No token for Graph exists. The SPA has been told what is missing.",
        secured: ["A valid token A alone is not enough: without consent, or the extra proof a policy demands, Entra issues nothing for Graph."],
        missing: "",
      },
    },
    {
      id: "graph",
      title: "Call Graph",
      checkpoint: {
        have: "Graph has returned Mia's photo, and the SPA shows it.",
        secured: ["Graph knows that Mia is behind the request and which app asks in her name."],
        missing: "",
      },
    },
  ],

  checklist: [
    { id: "aud", label: "Each API only gets tokens meant for it" },
    { id: "client", label: "The API proved its own identity to Entra" },
    { id: "limit", label: "The API can do no more than Mia and the admin allowed" },
    { id: "both", label: "Graph sees Mia and the app acting for her" },
  ],

  summary: {
    achieved: "The Expenses API called Graph as Mia without asking her again. Each API got a token addressed to itself; Graph knows that Mia is behind the request and that the Expenses API asks in her name.",
    protects: [
      "Tokens replayed against the wrong API (aud: token A only works at the Expenses API, token B only at Graph)",
      "Strangers exchanging a stolen token A (the exchange needs the API's certificate)",
      "An API getting more than intended (token B holds only what Mia's sign-in and the admin's consent both allow)",
    ],
    doesNot: "Within those permissions the API can ask Graph for Mia's data without her knowing, for as long as token A lets it exchange. Grant the API only the scopes it really needs.",
  },

  glossary: {
    "on-behalf-of": ["On-Behalf-Of (OBO)", "An API that received a user's token exchanges it at Entra for a token for another API, for the same user. The user is not asked again."],
    "client-assertion": ["Client assertion", "A short JWT a confidential client signs with its certificate's private key, instead of sending a client secret. Entra checks it against the registered certificate."],
    "delegated-permission": ["Delegated permission", "A permission an app uses in a user's name, such as Graph User.Read. The app can never do more than the user may do."],
    "token-version": ["v1.0 and v2.0 tokens", "Two formats of Entra access tokens with different issuers and claim names (appid vs. azp, upn). The API a token is for decides which one it gets."],
    "claims-challenge": ["Claims challenge", "An answer that says which extra proof is missing, for example MFA. The app passes it on to Entra at the next sign-in, and the user completes it."],
  },

  async build(ctx, o) {
    const user = users.mia;
    const result = ERRORS[o.result] ? o.result : "ok";
    const err = ERRORS[result];
    const now = nowSeconds();
    const key = ctx.keys.entra;
    const certKey = await createSigningKey();
    const thumbprint = await sha256B64url(certKey.jwk.n);
    const a = await userAccessToken(key, { user, now: now - 300 });
    const b = await graphAccessToken(key, { user, now, lifetime: accessTokenLifetime() });
    const assertion = await clientAssertion(certKey, thumbprint, now);
    const first = user.name.split(" ")[0];
    const exchangePhase = err ? "refused" : "exchange";

    const tokenA = { label: "Token A", kind: "jwt", value: a.token, audience: "for the Expenses API", notes: TOKEN_A_NOTES };
    const tokenB = { label: "Token B", kind: "jwt", value: b.token, audience: "for Microsoft Graph", notes: TOKEN_B_NOTES, verifyNote: GRAPH_VERIFY_NOTE };
    const assertionToken = { label: "Client assertion", kind: "jwt", value: assertion, audience: "for Entra's token endpoint", notes: ASSERTION_NOTES, key: certKey, issuer: "the API certificate" };

    const steps = [];
    const add = (s) => steps.push(s);

    add({
      phase: "call",
      from: "spa",
      to: "api",
      kind: "request",
      channel: "back",
      label: "GET /profile + Bearer A",
      holds: { spa: ["token A"], api: ["token A"] },
      carries: "token A",
      title: "The SPA asks the Expenses API for Mia's profile, with Mia's access token.",
      detail: "This is where the first flow ended: Mia is signed in and the SPA holds token A for the Expenses API. The profile page should show Mia's photo, and that photo is stored in Microsoft Graph, not in the Expenses API.",
      wire: request({ url: "/profile", host: "api.expenses.example.com", headers: { Authorization: `Bearer ${short(a.token, 40)}`, Origin: spa.origin } }),
      achieved: "The API has Mia's token.",
      terms: ["resource-server"],
      tokens: [tokenA],
    });
    add({
      phase: "call",
      from: "api",
      to: "api",
      kind: "internal",
      label: "check A; needs Graph",
      holds: { api: [`caller: ${first}`] },
      title: "The API checks token A and realises it cannot simply pass it on to Graph.",
      detail: `Token A is fine for the Expenses API: genuine, unexpired, aud is the API's own ID. But aud is exactly the problem: Graph checks that a token is addressed to Graph and would reject this one with 401. That is deliberate. If APIs accepted each other's tokens, any API Mia ever called could use her token anywhere. So the API asks Entra to exchange the token: "This is the token Mia gave me; give me one for Graph, for the same Mia."`,
      tokens: [{ ...tokenA, highlight: ["aud", "scp"] }],
      achieved: "The API knows the caller is Mia, and that it needs a token addressed to Graph.",
      terms: ["audience", "on-behalf-of"],
      secures: ["aud"],
    });
    add({
      phase: exchangePhase,
      from: "api",
      to: "entra",
      kind: "request",
      channel: "back",
      label: "POST /token: exchange A",
      holds: { entra: ["token A"] },
      carries: "token A + client assertion",
      title: "The API hands token A to Entra's token endpoint, proves who it is, and asks for a Graph token.",
      detail: "Three things travel together: Mia's token A as assertion, the scope the API wants in Graph, and proof of the API's own identity. requested_token_use=on_behalf_of tells Entra what is asked: a token for the same user, not one for the API itself. The API proves its identity with a client assertion signed by its certificate, so nobody who merely stole token A can exchange it.",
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
      wireNote: "Line breaks added for readability; tokens shortened. Both are open below.",
      achieved: "The API has asked Entra for the exchange and identified itself.",
      terms: ["client-assertion", "delegated-permission", "confidential-client", "token-endpoint"],
      tokens: [tokenA, assertionToken],
    });
    add({
      phase: exchangePhase,
      from: "entra",
      to: "entra",
      kind: "internal",
      label: err ? err.label : "check A, API, consent",
      title: err ? err.title : "Entra checks token A, the API's identity and what the API may do in Graph.",
      detail: `Is token A genuine, unexpired and addressed to the API that asks (aud = client_id)? Only then may this API exchange it. Is the client assertion signed with the certificate registered for the API? Does the API have the delegated permission User.Read on Graph, and has someone consented to it? Do Conditional Access policies for Graph allow this sign-in? OBO works only with a user's token, never with an app-only token. ${err ? err.detail : "Everything is in place."}`,
      reaction: err ? "Entra refuses the exchange." : "Entra issues a new token for Graph, in Mia's name.",
      achieved: err
        ? "The exchange is refused before any token for Graph exists."
        : "Entra knows the request comes from the real Expenses API, for Mia, within what was granted.",
      terms: err ? ["consent", ...(result === "ca" ? ["conditional-access"] : [])] : ["consent"],
      // Entra checks the client assertion before consent and policies.
      secures: err ? ["client"] : ["client", "limit"],
      outcome: err ? "error" : undefined,
    });

    if (err) {
      add({
        phase: "refused",
        from: "entra",
        to: "api",
        kind: "response",
        channel: "back",
        label: `400 ${err.reply.error}`,
        title: result === "ca" ? "Entra answers interaction_required, with a claims challenge." : "Entra answers invalid_grant with AADSTS65001.",
        detail: result === "ca"
          ? "The claims value says what Mia's next sign-in must deliver. The API cannot satisfy it: only Mia can, in her browser. So the API must pass it on to the SPA."
          : "The answer says the API must have someone consent. A middle-tier API cannot show a consent page itself: it has no browser and no user in front of it.",
        wire: response({ status: "400 Bad Request", headers: { "Content-Type": "application/json" }, body: json(err.reply) }),
        achieved: "The API knows why the exchange failed.",
        terms: result === "ca" ? ["claims-challenge"] : [],
        outcome: "error",
      });
      const challenge = result === "ca" ? btoa(err.reply.claims) : null;
      add({
        phase: "refused",
        from: "api",
        to: "spa",
        kind: "response",
        channel: "back",
        label: `${err.status.slice(0, 3)} + WWW-Authenticate`,
        title: result === "ca"
          ? "The API relays the challenge to the SPA, because only the SPA can bring Mia back to Entra."
          : "The API tells the SPA that a permission is missing. Mia sees an error instead of her photo.",
        detail: result === "ca"
          ? `The API answers 401 with a WWW-Authenticate header that carries the claims challenge, base64-encoded, as Microsoft's libraries expect it. ${err.fix}`
          : `The API answers 403 with a WWW-Authenticate header that names the missing permission. ${err.fix}`,
        wire: response({
          status: err.status,
          headers: {
            "WWW-Authenticate": challenge
              ? `Bearer realm="", authorization_uri="${WORLD.authority}/oauth2/v2.0/authorize", error="insufficient_claims", claims="${challenge}"`
              : err.wwwAuth,
          },
        }),
        achieved: result === "ca"
          ? "The SPA knows Mia must sign in again with MFA before the profile works."
          : "The SPA knows consent is missing. Nothing reached Graph.",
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
      label: "200: token B",
      holds: { api: ["token B (for Graph)"] },
      carries: "token B",
      title: "Entra returns token B: addressed to Graph, still in Mia's name.",
      detail: "There is no refresh token for the browser and nothing goes back to Mia. The API may cache token B until it expires, keyed by Mia, so the next request does not need another exchange.",
      wire: response({
        status: "200 OK",
        headers: { "Content-Type": "application/json" },
        body: json({ token_type: "Bearer", scope: "User.Read", expires_in: b.expiresIn, ext_expires_in: b.expiresIn, access_token: short(b.token, 32) }),
      }),
      wireNote: "Token shortened here; compare it with token A in the next step.",
      achieved: "The API holds a token for Graph on behalf of Mia.",
      tokens: [tokenB],
    });
    add({
      phase: "exchange",
      from: "api",
      to: "api",
      kind: "internal",
      label: "compare A and B",
      title: "Token A and token B side by side: same person, different audience, different app, fewer permissions.",
      detail: "Highlighted claims differ. aud: each token works only at its own API. azp / appid: in A the SPA asked, in B the Expenses API asks. scp: B carries only what the admin granted for Graph. oid stays the same: it is still Mia. B even comes in another format (v1.0), because Graph decides the format of its tokens, not whoever asks for them.",
      wire: [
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
      wireNote: "A = token A, B = token B. Both are open below; click any claim to see what it means.",
      compareTokens: true,
      tokens: [
        { ...tokenA, highlight: ["aud", "iss", "azp", "azpacr", "scp", "ver", "oid"] },
        { ...tokenB, highlight: ["aud", "iss", "appid", "appidacr", "scp", "ver", "oid"] },
      ],
      achieved: "It is visible what the exchange changed, and what it kept: Mia.",
      terms: ["token-version"],
    });
    add({
      phase: "graph",
      from: "api",
      to: "graph",
      kind: "request",
      channel: "back",
      label: "GET /v1.0/me/photo/$value",
      holds: { graph: ["token B"] },
      carries: "token B",
      title: "The API calls Microsoft Graph with token B and asks for Mia's photo.",
      detail: "/me means the user in the token, so the API cannot ask for someone else here. The API does not check token B itself: it is for Graph, not for the API.",
      wire: request({ url: "/v1.0/me/photo/$value", host: "graph.microsoft.com", headers: { Authorization: `Bearer ${short(b.token, 40)}` } }),
      reaction: "Graph checks signature, issuer, aud = Graph, expiry, and that scp contains User.Read. It finds the user by oid and sees from appid which app asks in her name.",
      achieved: "Graph has a request from the Expenses API on behalf of Mia.",
      tokens: [{ ...tokenB, highlight: ["aud", "scp", "oid", "appid"] }],
      secures: ["both"],
    });
    add({
      phase: "graph",
      from: "graph",
      to: "api",
      kind: "response",
      channel: "back",
      label: "200: photo",
      holds: { api: [`${first}'s photo`] },
      carries: "image/jpeg",
      title: "Graph returns Mia's photo.",
      detail: "Graph only checked what token B says: who the user is, which app asks, and that User.Read was granted. The Expenses API itself never needed a permission of its own in Graph beyond acting for Mia.",
      wire: response({ status: "200 OK", headers: { "Content-Type": "image/jpeg", "Content-Length": "18734" }, body: "<binary JPEG data>" }),
      achieved: "Graph has handed out Mia's photo to the Expenses API.",
      outcome: "success",
    });
    add({
      phase: "graph",
      from: "api",
      to: "spa",
      kind: "response",
      channel: "back",
      label: "200: profile",
      holds: { spa: [`${first}'s profile`] },
      carries: "name + photo",
      title: "The Expenses API answers the SPA, which shows Mia's profile with her photo.",
      detail: "The SPA never saw token B and never talked to Graph. From its point of view, it asked one API and got one answer.",
      wire: response({
        status: "200 OK",
        headers: { "Content-Type": "application/json" },
        body: json({ name: user.name, email: user.upn, photo: `data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ…` }),
      }),
      achieved: "The SPA shows Mia's photo.",
      outcome: "success",
      end: true,
    });
    return steps;
  },
};

export default flow;
