import { createSigningKey, signJwt, sha256B64url, randomString } from "../engine/crypto";
import { WORLD, nowSeconds } from "../engine/world";
import { appAccessToken } from "../engine/tokens";
import { formBody, request, response, json, short, enc } from "../engine/http";

const { api } = WORLD;

// The nightly job. Its app registration and service principal exist only in this flow.
const EXPORTER = {
  name: "Expenses Exporter",
  clientId: "e4b8f1a2-6c3d-4e5f-9a7b-8c2d1e0f3a46",
  spObjectId: "7c1f3e5a-2b4d-4a6e-8f0c-9d3b5e7a1c28",
};
const SCOPE = `${api.appIdUri}/.default`;
const TOKEN_ENDPOINT = `${WORLD.authority}/oauth2/v2.0/token`;
const ASSERTION_TYPE = "urn:ietf:params:oauth:client-assertion-type:jwt-bearer";

const ASSERTION_NOTES = {
  iss: "The Exporter's own client ID: the app vouches for itself.",
  sub: "Also the client ID. For a client assertion, iss and sub are both the app that signs it.",
  aud: "Entra's token endpoint for this tenant. The assertion is useless anywhere else.",
  exp: "Ten minutes here; a few minutes is typical. A captured assertion expires before it is worth much.",
  jti: "A fresh unique ID for every assertion. RFC 7523 lets the server reject an ID it has already seen; the short exp limits reuse in any case.",
};
const appTokenNotes = (azpacr) => ({
  aud: "The Expenses API's client ID, as for a user token.",
  azp: "The Expenses Exporter's client ID: the app that asked for the token, for itself.",
  azpacr: azpacr === "2"
    ? "2: the app proved itself with a certificate (a signed assertion)."
    : "1: the app proved itself with a client secret.",
  oid: "Object ID of the Exporter's service principal: the app's identity in this tenant. There is no user.",
  sub: "Same as oid: the subject of an app-only token is the app itself.",
  roles: "Expenses.Export, granted to the app by admin consent. The only source of rights in an app-only token.",
  idtyp: "app: a token for a machine. Optional: Entra only sends it when the API asks for this claim in its token configuration.",
});

const flow = {
  id: "client-credentials",
  title: "Client Credentials",
  subtitle: "Service to service, no user",
  tagline: "A nightly job proves who it is and gets a token for itself. No person signs in.",
  status: "Recommended",

  options: [
    {
      id: "credential",
      label: "How the job proves itself",
      choices: [
        { value: "cert", label: "Certificate: signed assertion" },
        { value: "secret", label: "Client secret" },
      ],
      default: "cert",
    },
    {
      id: "failure",
      label: "Error case",
      choices: [
        { value: "off", label: "None" },
        { value: "on", label: "Wrong credential" },
      ],
      default: "off",
    },
  ],

  parties: () => ["daemon", "entra", "api"],

  layout: {
    daemon: { x: 190, y: 290 },
    entra: { x: 770, y: 120 },
    api: { x: 770, y: 440 },
  },

  intro: {
    what: "Service to service, with nobody signed in. The Expenses Exporter, a nightly job, proves its own identity to Entra ID with a certificate (or a secret) and gets a token for itself. What it may do was decided beforehand by an admin.",
    when: "Batch jobs, integrations, background services and microservices that act on their own behalf, not for a person.",
    today: "Nightly exports and syncs, services calling Microsoft Graph with application permissions, calls between microservices. Inside Azure usually through a managed identity (see below).",
    crypto: "With a certificate, the job signs a short-lived JWT (client assertion, RFC 7523) with its private key, RS256 or PS256; Entra checks it against the public certificate registered for the app. With a secret, the secret itself travels in the request, protected only by TLS. Entra's access token is a JWT signed with RS256.",
    libraries: "MSAL confidential client (@azure/msal-node, MSAL.NET, MSAL Java, MSAL Python); Azure Identity (ClientCertificateCredential, ManagedIdentityCredential). Vendor-neutral: any OAuth client that supports private_key_jwt.",
    box: {
      title: "Variant: managed identity",
      text: "If the job runs in Azure (App Service, Functions, Container Apps, a VM), it needs no secret or certificate of its own. It asks the platform's local identity endpoint for a token, and Azure creates, stores and rotates the key behind it. Nothing to leak from a config file, nothing to renew by hand.",
    },
  },

  setup: [
    ["Expenses API", "App registration as in flow 1. Defines a second app role, Expenses.Export, with allowed member type Applications."],
    ["Expenses Exporter", `App registration for the nightly job, client ID ${EXPORTER.clientId.slice(0, 4)}…. Only the public certificate is uploaded; the private key stays with the job. A client secret is the weaker alternative.`],
    ["API permission", "Expenses Exporter → Expenses API → application permission Expenses.Export, with admin consent. Without consent the token would carry no roles."],
  ],

  phases: [
    {
      id: "prove",
      title: "Prepare proof",
      checkpoint: {
        have: "The job has its proof of identity ready. Nothing has left the machine yet.",
        secured: ["With a certificate, the private key never leaves the job: it sends a signature, not the key. A secret, by contrast, is about to travel as it is."],
        missing: "Entra has not seen anything; the job has no token.",
      },
    },
    {
      id: "tokens",
      title: "Get a token",
      checkpoint: {
        have: "The job holds an access token for the Expenses API, issued to the app itself.",
        secured: [
          "Only the holder of the registered credential gets tokens.",
          "The token carries exactly the app permissions an admin consented to, no more.",
        ],
        missing: "The API has not seen the token yet.",
      },
    },
    {
      id: "refused",
      title: "Refused",
      checkpoint: {
        have: "No token. The job stops here, and so does the export.",
        secured: ["Without a valid credential, Entra issues nothing: not to a misconfigured job, and not to an impostor."],
        missing: "",
      },
    },
    {
      id: "call",
      title: "Call the API",
      checkpoint: {
        have: "The API holds a token it has checked.",
        secured: ["The token is genuine, unchanged, unexpired and issued for this API."],
        missing: "The API still has to tell a machine from a person, and decide.",
      },
    },
    {
      id: "decide",
      title: "Decide",
      checkpoint: {
        have: "A decision based on an app role that an admin granted to the app.",
        secured: ["The API tells app tokens from user tokens.", "Only the Exporter may export."],
        missing: "",
      },
    },
  ],

  checklist: [
    { id: "nokey", label: "The credential itself never crosses the wire" },
    { id: "replay", label: "A captured proof expires in minutes and only works at Entra" },
    { id: "client", label: "Only the holder of the credential gets tokens" },
    { id: "consent", label: "Rights come only from admin consent" },
    { id: "valid", label: "The API only accepts genuine tokens meant for it" },
    { id: "apponly", label: "The API tells app tokens from user tokens" },
    { id: "role", label: "Only the Exporter may export" },
  ],

  summary: {
    achieved: "The Expenses Exporter got a token for itself, without any user. The API knows: this is the Exporter, not a person, and it may export.",
    protects: [
      "Impostor apps: only the holder of the private key (or secret) gets tokens",
      "Captured assertions used elsewhere or later (aud, short exp), with a certificate",
      "Apps granting themselves rights: application permissions need admin consent",
      "User tokens passed off as app tokens (roles without scp, idtyp)",
    ],
    doesNot: "A stolen certificate or secret works for whoever holds it, with everything the app may do, until it is revoked. Workload identity federation and managed identities remove the stored credential altogether.",
  },

  glossary: {
    "client-credentials": ["Client credentials grant", "The OAuth flow without a user: an app authenticates as itself and gets a token for itself (grant_type=client_credentials)."],
    "client-assertion": ["Client assertion", "A short JWT the app signs with its own private key to prove who it is. Entra checks the signature against the app's registered certificate. The key itself is never sent."],
    "private-key-jwt": ["private_key_jwt", "The standard name (OpenID Connect, RFC 7523) for authenticating a client with a client assertion signed by its private key."],
    "client-secret": ["Client secret", "A password for an app. It is sent with every token request and can be copied from wherever it is stored. The portal allows two years at most; tenant policies can enforce less."],
    "dot-default": [".default", "Scope suffix meaning \"all permissions already granted to this app for this resource\". Client credentials always use <App ID URI>/.default, for exactly one resource per request."],
    "application-permission": ["Application permission", "A permission an app holds on its own, without a user, such as Expenses.Export. Technically an app role whose allowed member type is Applications."],
    "admin-consent": ["Admin consent", "An administrator approves a permission for the whole organization. Application permissions always need it: no user is around to consent."],
    "service-principal": ["Service principal", "The app's identity inside a tenant, created from its app registration. App-only tokens name it in oid and sub."],
    "app-only-token": ["App-only token", "An access token for an app acting as itself: roles but no scp, no user claims. idtyp=app marks it, if the API asks for that claim."],
    "managed-identity": ["Managed identity", "An identity Azure provides for a resource such as a VM or a function app. The code gets tokens from a local platform endpoint; Azure manages the key, so there is no secret to store."],
  },

  async build(ctx, o) {
    const useCert = o.credential !== "secret";
    const failing = o.failure === "on";
    const now = nowSeconds();
    const entraKey = ctx.keys.entra;
    const tokenPath = `/${WORLD.tenantId}/oauth2/v2.0/token`;
    const azpacr = useCert ? "2" : "1";
    const notes = appTokenNotes(azpacr);

    // The certificate registered with Entra (public part) and the key pair the job
    // actually signs with. In the error case the job signs with a renewed key whose
    // certificate was never uploaded, so Entra's check genuinely fails.
    const registered = await createSigningKey();
    const signer = useCert && failing ? await createSigningKey() : registered;
    const thumbprint = await sha256B64url(signer.jwk.n);
    const assertionHeader = { alg: "RS256", typ: "JWT", "x5t#S256": thumbprint };
    const assertionPayload = {
      aud: TOKEN_ENDPOINT,
      exp: now + 600,
      iss: EXPORTER.clientId,
      jti: crypto.randomUUID(),
      nbf: now,
      sub: EXPORTER.clientId,
      iat: now,
    };
    // kid: undefined drops the key ID signJwt would add: Entra finds the certificate by x5t#S256.
    const assertion = useCert ? await signJwt(assertionHeader, assertionPayload, { ...signer, kid: undefined }) : null;
    // Shaped like an Entra secret: 40 characters with "8Q~" after the first three.
    const sentSecret = `${randomString(3).slice(0, 3)}8Q~${randomString(26).slice(0, 34)}`;

    const at = await appAccessToken(entraKey, {
      aud: api.clientId,
      clientId: EXPORTER.clientId,
      spOid: EXPORTER.spObjectId,
      roles: [api.appRole],
      azpacr,
      now,
    });

    const steps = [];
    const add = (s) => steps.push(s);

    if (useCert) {
      add({
        phase: "prove",
        from: "daemon",
        to: "daemon",
        kind: "internal",
        label: "sign client assertion",
        holds: { daemon: ["private key", "client assertion"] },
        title: "At 2 a.m. the Exporter wakes up and signs a short note: \"I am the Expenses Exporter\".",
        detail: `Nobody signs in; the job has to prove who it is by itself. It builds a JWT with its client ID as issuer and subject, Entra's token endpoint as audience, a fresh jti and a lifetime of ten minutes, and signs it with the private key of its certificate. The header names the certificate by its SHA-256 thumbprint (x5t#S256).${failing ? " Here the job already uses a renewed certificate that nobody has uploaded to the app registration yet." : ""}`,
        wire: json({ header: assertionHeader, payload: assertionPayload }),
        wireNote: "The thumbprint is computed from the public key generated in your browser; a real one hashes the whole certificate.",
        tokens: [{
          label: "Client assertion",
          kind: "jwt",
          value: assertion,
          audience: "for Entra's token endpoint",
          notes: ASSERTION_NOTES,
          highlight: ["iss", "sub", "aud", "jti", "exp"],
          key: signer,
          issuer: "the Exporter",
        }],
        achieved: "The Exporter holds a freshly signed proof of identity and has not given away its key.",
        terms: ["client-credentials", "confidential-client", "client-assertion", "private-key-jwt"],
        secures: ["nokey"],
      });
    } else {
      add({
        phase: "prove",
        from: "daemon",
        to: "daemon",
        kind: "internal",
        label: "load client secret",
        holds: { daemon: ["client secret"] },
        title: "At 2 a.m. the Exporter wakes up and reads its client secret from configuration.",
        detail: `Nobody signs in; the job has to prove who it is by itself. With a secret, that proof is simply a long password, read from a vault or an environment variable. Unlike a signature it is the same in every request, and it is only as safe as every place it is stored.${failing ? " Here the job still has an old secret that has since been replaced." : ""}`,
        wire: json({ client_id: EXPORTER.clientId, client_secret: sentSecret }),
        wireNote: "Generated in your browser just now. Real secrets look the same: a random string with a ~.",
        achieved: "The Exporter has its password ready. It will have to send it as it is.",
        terms: ["client-credentials", "confidential-client", "client-secret"],
      });
    }

    add({
      phase: "tokens",
      from: "daemon",
      to: "entra",
      kind: "request",
      channel: "back",
      label: "POST /token",
      holds: { entra: [useCert ? "client assertion" : "client secret"] },
      carries: useCert ? "signed assertion, .default scope" : "the secret itself, .default scope",
      title: "The Exporter asks Entra's token endpoint for a token for the Expenses API.",
      detail: `grant_type=client_credentials: no code, no user, no redirect. The scope is always <App ID URI>/.default, meaning "whatever this app has been granted on that API", for exactly one resource. ${useCert ? "The proof is the signed assertion; the private key stays home." : "The proof is the secret itself, in the body of the request. Anyone who can read this request, or the config it came from, can impersonate the job."}`,
      wire: request({
        method: "POST",
        url: tokenPath,
        host: "login.microsoftonline.com",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formBody(useCert
          ? {
            client_id: EXPORTER.clientId,
            scope: enc(SCOPE),
            client_assertion_type: enc(ASSERTION_TYPE),
            client_assertion: short(assertion, 40),
            grant_type: "client_credentials",
          }
          : {
            client_id: EXPORTER.clientId,
            scope: enc(SCOPE),
            client_secret: enc(sentSecret),
            grant_type: "client_credentials",
          }),
      }),
      wireNote: "Line breaks added for readability.",
      achieved: useCert ? "Entra has the request and a proof it can check. The key never left the job." : "Entra has the request and the secret, which has now crossed the network.",
      terms: ["token-endpoint", "dot-default", "application-permission", "admin-consent"],
    });

    const check = useCert
      ? {
        label: failing ? "signature invalid: stop" : "check signature, collect roles",
        title: failing
          ? "Entra cannot verify the assertion with any certificate registered for the Exporter, and stops."
          : "Entra checks the assertion against the registered certificate and collects the app's permissions.",
        detail: `Entra looks up the app by client_id, picks the certificate by its thumbprint and verifies the signature with its public key. It checks aud (its own token endpoint), nbf and exp. ${failing ? "The job signed with a key whose certificate is not registered, so the check fails. An impostor signing with its own key fails the same way: the client ID and the thumbprint are public, the private key is not." : `Then it collects the application permissions admin consent granted on the Expenses API: ${api.appRole}.`}`,
        widget: "verify",
        verifyToken: assertion,
        key: registered,
        issuer: "the registered certificate",
        secures: failing ? undefined : ["replay", "client", "consent"],
      }
      : {
        label: failing ? "secret unknown: stop" : "compare secret, collect roles",
        title: failing
          ? "Entra does not recognise the secret and stops."
          : "Entra compares the secret with the ones registered for the app and collects its permissions.",
        detail: failing
          ? "The secret matches none registered for the Exporter: someone replaced it in the app registration but not in the job. (An expired secret fails similarly, with AADSTS7000222; expiring secrets are a classic cause of a 2 a.m. outage.)"
          : `The secret matches. Then Entra collects the application permissions admin consent granted on the Expenses API: ${api.appRole}. Note what is missing: nothing ties this request to a moment or to Entra. A copied secret would work just as well tomorrow, from anywhere.`,
        secures: failing ? undefined : ["client", "consent"],
      };
    add({
      phase: "tokens",
      from: "entra",
      to: "entra",
      kind: "internal",
      achieved: failing ? "Entra refuses to issue a token." : "Entra has recognised the Exporter and knows exactly what it may do.",
      outcome: failing ? "error" : undefined,
      ...check,
    });

    if (failing) {
      const description = useCert
        ? "AADSTS700027: Client assertion contains an invalid signature. [Reason - The key was not found.]"
        : `AADSTS7000215: Invalid client secret provided. Ensure the secret being sent in the request is the client secret value, not the client secret ID, for a secret added to app '${EXPORTER.clientId}'.`;
      add({
        phase: "refused",
        from: "entra",
        to: "daemon",
        kind: "response",
        channel: "back",
        label: `401 ${useCert ? "AADSTS700027" : "AADSTS7000215"}`,
        title: "Entra answers invalid_client. The job gets no token and the export fails.",
        detail: useCert
          ? "The fix is to upload the renewed certificate to the app registration, ideally before the old one expires: an app can have several certificates at once, which allows a rotation without downtime."
          : "The fix is a new secret in the app registration and in the job's configuration. Certificates or, better, a managed identity or federated credential avoid this chore.",
        wire: response({
          status: "401 Unauthorized",
          headers: { "Content-Type": "application/json" },
          body: json({ error: "invalid_client", error_description: description }),
        }),
        achieved: "Without a valid credential, no token. That is the point.",
        outcome: "error",
        end: true,
      });
      return steps;
    }

    add({
      phase: "tokens",
      from: "entra",
      to: "daemon",
      kind: "response",
      channel: "back",
      label: "200: access token",
      holds: { daemon: ["access token"] },
      carries: "access_token",
      title: "Entra returns an access token, and only that.",
      detail: "No ID token, because nobody signed in. No refresh token, because the job can simply prove itself again when the token expires. The token names the app's service principal instead of a person, and carries roles but no scp.",
      wire: response({
        status: "200 OK",
        headers: { "Content-Type": "application/json" },
        body: json({ token_type: "Bearer", expires_in: at.expiresIn, ext_expires_in: at.expiresIn, access_token: short(at.token, 32) }),
      }),
      wireNote: "Token shortened here; open it in full below.",
      tokens: [{
        label: "Access token (app-only)",
        kind: "jwt",
        value: at.token,
        audience: "for the Expenses API",
        notes,
        highlight: ["azp", "azpacr", "idtyp", "oid", "roles"],
      }],
      achieved: "Entra has issued a token with exactly the app permissions the admin approved.",
      terms: ["service-principal", "app-only-token"],
    });
    add({
      phase: "call",
      from: "daemon",
      to: "api",
      kind: "request",
      channel: "back",
      label: "GET /export + Bearer",
      holds: { api: ["access token"] },
      carries: "access_token",
      title: "The Exporter calls the API and attaches the token.",
      detail: "Exactly like a call from the SPA: a bearer token in the Authorization header. Nothing in the request itself says whether a person or a machine is behind it; only the token does.",
      wire: request({ url: "/export?since=2026-12-14", host: "api.expenses.example.com", headers: { Authorization: `Bearer ${short(at.token, 40)}` } }),
      achieved: "The API has a request and a token. It trusts neither yet.",
      terms: ["bearer"],
    });
    add({
      phase: "call",
      from: "api",
      to: "api",
      kind: "internal",
      label: "validate access token",
      title: "The API validates the token exactly as it does for user tokens.",
      detail: "Signature with Entra's public key (from the cached JWKS), iss is the Example Corp tenant, aud is the API's own client ID, exp and nbf. An app-only token passes the same checks as any other.",
      tokens: [{ label: "Access token (app-only)", kind: "jwt", value: at.token, audience: "for the Expenses API", notes, highlight: ["iss", "aud", "exp", "nbf"] }],
      achieved: "The token is genuine and meant for this API.",
      terms: ["validation"],
      secures: ["valid"],
    });
    add({
      phase: "decide",
      from: "api",
      to: "api",
      kind: "internal",
      label: "roles has Export, no scp: allow",
      holds: { api: ["caller: Expenses Exporter"] },
      title: `The API sees an app token with the role ${api.appRole} and allows the export.`,
      detail: `Two checks: roles contains ${api.appRole}, and there is no scp. A token with scp would be a user token, and a person must not reach the bulk export through some app's delegated permission. idtyp=app, if configured, confirms the same. The API can additionally allow only known callers by azp.`,
      tokens: [{ label: "Access token (app-only)", kind: "jwt", value: at.token, audience: "for the Expenses API", notes, highlight: ["roles", "idtyp", "azp", "oid"] }],
      achieved: "The API knows: this is the Exporter, not a person, and it may export.",
      terms: ["app-role"],
      secures: ["apponly", "role"],
      outcome: "success",
    });
    add({
      phase: "decide",
      from: "api",
      to: "daemon",
      kind: "response",
      channel: "back",
      label: "200 OK",
      carries: "CSV export",
      title: "The API returns yesterday's expenses, and the job goes back to sleep.",
      detail: "Until the token expires, further calls reuse it. MSAL caches app tokens and fetches a new one with a fresh assertion when needed.",
      wire: response({
        status: "200 OK",
        headers: { "Content-Type": "text/csv" },
        body: "id,employee,title,amount,status\n4711,3d7e1a9c,Conference travel,1280,approved",
      }),
      achieved: "The export ran without any person involved.",
      outcome: "success",
      end: true,
    });
    return steps;
  },
};

export default flow;
