import { createPkce, randomString } from "../engine/crypto";
import { WORLD, nowSeconds } from "../engine/world";
import { userAccessToken, opaqueRefreshToken, authorizationCode } from "../engine/tokens";
import { urlWithParams, formBody, request, response, json, short, enc } from "../engine/http";

const { spa, api, users, group } = WORLD;
const SCOPES = `${api.appIdUri}/${api.scope} openid profile offline_access`;
const MIN = 60;
const HOUR = 3600;

const fmt = (s) => new Date(s * 1000).toISOString().replace("T", " ").slice(0, 16) + " UTC";
const httpDate = (s) => new Date(s * 1000).toUTCString();

const OLD_AT_NOTES = (minsAgo) => ({
  exp: `Expired ${minsAgo} minutes ago. Every receiver must reject the token from this moment on, however genuine its signature.`,
  iat: "Issued 95 minutes ago, when the SPA last got tokens.",
});
const NEW_AT_NOTES = (roles) => ({
  iat: "Just now: this token comes from the renewal.",
  exp: "A new random lifetime between 60 and 90 minutes starts now.",
  roles: "Recalculated at renewal from Mia's current group membership.",
  ...(roles ? {} : { scp: "Still there: the SPA may still call the API for Mia. What she may do there is a separate question (roles), and that answer has changed." }),
});
const RT_NOTE = "Encrypted by Microsoft and opaque to the app: never parse it. Replaces the previous one; the client deletes the old one.";

const flow = {
  id: "refresh-token",
  title: "Refresh token and token lifetime",
  subtitle: "Staying signed in",
  tagline: "The access token expires, and the app gets a new one without bothering the user.",
  status: "Recommended",

  options: [
    {
      id: "change",
      label: "What happened in the meantime",
      choices: [
        { value: "none", label: "Nothing: Mia keeps working" },
        { value: "role", label: "Mia was removed from the approvers group" },
        { value: "old", label: "Mia signed in more than 24 hours ago" },
      ],
      default: "none",
    },
  ],

  parties: () => ["user", "browser", "spa", "entra", "api"],

  intro: {
    what: "Continues the first flow: Mia is signed in and the SPA holds tokens. Access tokens expire after about an hour, so a stolen one is not useful for long. The refresh token lets the app fetch new ones quietly, without asking Mia to sign in again.",
    when: "Every app with a signed-in user that runs longer than one access token lifetime. Libraries do it for you; you need to know it to understand expiry errors, sign-out and revocation.",
    today: "MSAL renews tokens with acquireTokenSilent, usually shortly before they expire. Hidden iframes used to do this in SPAs; browsers now block the third-party cookies they relied on, so SPAs use refresh tokens and fall back to a top-level redirect.",
    crypto: "Access tokens are JWTs signed with RS256, checked offline by the API. Refresh tokens are encrypted by Microsoft: only Entra can read them.",
    libraries: "SPA: @azure/msal-browser (acquireTokenSilent). API: the same JWT validation as before; expiry is part of every check.",
  },

  setup: [
    ["Nothing new", "Same app registrations as in Authorization Code + PKCE. The scope offline_access is what makes Entra issue a refresh token at all."],
    ["Lifetimes (not configurable)", "Access token: random between 60 and 90 minutes. Refresh token for a SPA: 24 hours from sign-in, fixed. For other clients: 90 days, and it also expires when unused for a long time (AADSTS700082)."],
    ["Revocation", "An admin can revoke a user's sessions in Entra (\"Revoke sessions\"); a password change does the same. Both invalidate refresh tokens, not access tokens already issued."],
  ],

  phases: [
    {
      id: "expire",
      title: "Token expires",
      checkpoint: {
        have: "The SPA still holds an access token, but it is expired, and the API has rejected it.",
        secured: ["A stolen access token is worthless after its exp, at most about 90 minutes after it was issued."],
        missing: "A valid access token, without making Mia sign in again.",
      },
    },
    {
      id: "renew",
      title: "Renew silently",
      checkpoint: {
        have: "Entra has looked at the refresh token and decided.",
        secured: [
          "A refresh token only works for the app it was issued to, and only within its lifetime.",
          "Roles in a new token reflect the user's group membership now, not at sign-in.",
        ],
        missing: "The API has not seen the new token yet.",
      },
    },
    {
      id: "signin",
      title: "Sign in again",
      checkpoint: {
        have: "The SPA holds fresh tokens and a refresh token with a new 24-hour window.",
        secured: ["After 24 hours a SPA must go back to Entra, which applies its current policies (MFA, Conditional Access) again."],
        missing: "The API has not seen the new token yet.",
      },
    },
    {
      id: "retry",
      title: "Call again",
      checkpoint: {
        have: "The API has a valid token and decided on its current roles.",
        secured: ["Permission changes take effect at the next renewal at the latest."],
        missing: "",
      },
    },
  ],

  checklist: [
    { id: "short", label: "A stolen access token expires within about 90 minutes" },
    { id: "bound", label: "A refresh token only works for its own app" },
    { id: "silent", label: "New tokens without bothering the user" },
    { id: "fresh", label: "Roles are recalculated at every renewal" },
  ],

  summary: {
    achieved: "The SPA has a valid access token again without disturbing Mia. A stolen access token is worthless after about 90 minutes at most, and permission changes take effect at the next renewal at the latest, because the new token's roles are recalculated.",
    protects: [
      "Long-term misuse of a stolen access token (short lifetime)",
      "Stale permissions (roles recalculated at renewal)",
      "Refresh tokens redeemed by another app (bound to the client ID)",
      "SPA sessions that never end (fixed 24-hour limit)",
    ],
    doesNot: "Immediately withdrawing an access token already issued: it stays valid until exp, even after \"Revoke sessions\". Continuous Access Evaluation (CAE) closes that gap for apps and APIs that support it: tokens then live up to 28 hours, but Entra can cut them off at once on critical events. Nor does Entra detect reuse of an old refresh token: it is replaced on every use, but not revoked.",
  },

  glossary: {
    "token-lifetime": ["Token lifetime", "How long a token is accepted (exp). Entra gives access tokens a random lifetime between 60 and 90 minutes, so a stolen one is not useful for long."],
    "silent-renewal": ["Silent renewal", "The app gets new tokens in the background, without the user noticing. In SPAs today via the refresh token; the old hidden-iframe method fails because browsers block third-party cookies."],
    rotation: ["Refresh token rotation", "Each use of a refresh token returns a new one, and the client keeps only the newest. Strict rotation (RFC 9700) also invalidates the old token and treats its reuse as theft; Entra replaces but does not revoke."],
    "refresh-token-lifetime": ["Refresh token lifetime", "At Entra: 24 hours for SPAs, fixed from sign-in even across renewals; 90 days for other clients, plus expiry after inactivity. Not configurable."],
    revocation: ["Revocation", "Withdrawing access early. \"Revoke sessions\" or a password change invalidates refresh tokens; access tokens already issued stay valid until exp."],
    cae: ["Continuous Access Evaluation (CAE)", "Entra and supporting APIs agree on critical events (account disabled, sessions revoked, location changed). Such APIs reject tokens at once, so Entra can issue them for up to 28 hours."],
  },

  async build(ctx, o) {
    const change = o.change || "none";
    const old = change === "old";
    const roleChange = change === "role";
    const mia = users.mia;
    const miaNow = roleChange ? { ...mia, inGroup: false } : mia;
    const key = ctx.keys.entra;
    const now = nowSeconds();
    const lastRenewal = now - 95 * MIN;
    const signedInAt = old ? now - 25 * HOUR : lastRenewal;
    const oldAt = await userAccessToken(key, { user: mia, now: lastRenewal });
    const oldExp = lastRenewal + oldAt.expiresIn;
    const minsAgo = Math.round((now - oldExp) / MIN);
    const newAt = await userAccessToken(key, { user: miaNow, now });
    const oldRt = opaqueRefreshToken();
    const newRt = opaqueRefreshToken();
    const tokenUrl = `/${WORLD.tenantId}/oauth2/v2.0/token`;
    const oldAtToken = { label: "Access token #1 (expired)", kind: "jwt", value: oldAt.token, audience: "for the Expenses API", notes: OLD_AT_NOTES(minsAgo) };
    const newAtToken = (highlight) => ({ label: "Access token #2", kind: "jwt", value: newAt.token, audience: "for the Expenses API", notes: NEW_AT_NOTES(miaNow.inGroup), highlight });

    const steps = [];
    const add = (s) => steps.push(s);

    add({
      phase: "expire",
      from: "spa",
      to: "spa",
      kind: "internal",
      label: old ? "fast-forward: +25 hours" : "fast-forward: +95 minutes",
      holds: {
        spa: ["ID token", "access token #1 (expired)", "refresh token #1"],
        entra: ["session: Mia", ...(roleChange ? ["Mia left the group"] : [])],
      },
      title: old
        ? "Fast-forward: Mia signed in yesterday morning and has kept the app open since."
        : "Fast-forward 95 minutes: Mia comes back from a long meeting and clicks Reports.",
      detail: `${old ? "The SPA has renewed its tokens every hour since then, quietly; the last time 95 minutes ago. " : ""}The access token the SPA holds was issued 95 minutes ago with a lifetime of ${Math.round(oldAt.expiresIn / MIN)} minutes. Entra picks a random lifetime between 60 and 90 minutes, so after 95 minutes every access token has expired.${roleChange ? ` Meanwhile an admin removed Mia from ${group.name}. The token the SPA holds still says she is an approver: a token is a snapshot from the moment it was issued.` : ""}`,
      wire: json({
        now: fmt(now),
        signed_in_at: fmt(signedInAt),
        access_token_1: { issued: fmt(lastRenewal), exp: fmt(oldExp), state: `expired ${minsAgo} min ago` },
        refresh_token_1: { valid_until: fmt(signedInAt + 24 * HOUR), note: "24 hours from sign-in, for a SPA" },
      }),
      wireNote: "The SPA's token cache (MSAL keeps it in sessionStorage by default). Times are computed from your clock.",
      tokens: [{ ...oldAtToken, highlight: ["iat", "exp"] }],
      achieved: "The access token's lifetime is over. The refresh token still promises a way back.",
      terms: ["token-lifetime"],
    });
    add({
      phase: "expire",
      from: "spa",
      to: "api",
      kind: "request",
      channel: "back",
      label: "GET /reports + expired token",
      carries: "access_token #1",
      title: "The SPA calls the API with the token it has.",
      detail: "MSAL normally renews a token shortly before it expires, so this call rarely happens. But a laptop waking from sleep or a cached token sent by hand does exactly this, and it shows what the API does.",
      wire: request({ url: "/reports", host: "api.expenses.example.com", headers: { Authorization: `Bearer ${short(oldAt.token, 40)}`, Origin: spa.origin } }),
      achieved: "The API receives a genuine token that has run out.",
    });
    add({
      phase: "expire",
      from: "api",
      to: "spa",
      kind: "response",
      channel: "back",
      label: "401 invalid_token",
      title: "The API answers 401: the signature is fine, but exp has passed.",
      detail: "The API checks exp as part of every validation, with a few minutes of tolerance for clock differences at most. It does not ask Entra: it would reject the token offline even if Entra were down. The WWW-Authenticate header tells the client what went wrong, so it knows a new token will help.",
      wire: response({
        status: "401 Unauthorized",
        headers: { "WWW-Authenticate": `Bearer error="invalid_token", error_description="The token expired at '${httpDate(oldExp)}'"` },
      }),
      reaction: "MSAL sees that the token has expired and asks Entra for a new one.",
      tokens: [{ ...oldAtToken, highlight: ["exp"] }],
      achieved: "The expired token is refused. A thief holding it would be refused just the same.",
      secures: ["short"],
      outcome: "error",
    });
    add({
      phase: "renew",
      from: "spa",
      to: "entra",
      kind: "request",
      channel: "back",
      label: "POST /token: refresh_token",
      holds: { entra: ["refresh token #1"] },
      carries: "refresh_token #1",
      title: "The SPA sends the refresh token to Entra's token endpoint and asks for new tokens.",
      detail: "MSAL's acquireTokenSilent does this on its own. It is a direct request from the browser (CORS), with no client secret, because a SPA cannot keep one. Entra only accepts a SPA's refresh token in such a cross-origin request from the browser. SPAs used to renew in a hidden iframe using the session cookie at login.microsoftonline.com; browsers now block those third-party cookies, so that no longer works.",
      wire: request({
        method: "POST",
        url: tokenUrl,
        host: "login.microsoftonline.com",
        headers: { "Content-Type": "application/x-www-form-urlencoded", Origin: spa.origin },
        body: formBody({
          client_id: spa.clientId,
          grant_type: "refresh_token",
          refresh_token: short(oldRt, 40),
          scope: enc(SCOPES),
        }),
      }),
      wireNote: "Line breaks added for readability.",
      tokens: [{ label: "Refresh token #1", kind: "opaque", value: oldRt, note: "Encrypted by Microsoft and opaque to the app: never parse it. Only Entra can read what is inside." }],
      achieved: "Entra receives the refresh token from the app it was issued to.",
      terms: ["silent-renewal"],
    });
    add({
      phase: "renew",
      from: "entra",
      to: "entra",
      kind: "internal",
      label: old ? "issued > 24 h ago: refuse" : "check refresh token, recompute claims",
      title: old
        ? "Entra decrypts the refresh token and finds that the sign-in behind it is 25 hours old."
        : "Entra decrypts the refresh token, checks it and works out Mia's claims afresh.",
      detail: old
        ? "Refresh tokens issued to a SPA live 24 hours, counted from sign-in. Renewals hand out new refresh tokens, but they inherit that deadline. Other clients get 90 days. Neither is configurable."
        : `It checks that the token is for this client_id, unexpired and not revoked (for example by "Revoke sessions" or a password change). Then it builds the new access token from the current state of the directory, not from a copy of the old token.${roleChange ? ` Mia is no longer in ${group.name}, so ${api.userRole} drops out of roles.` : ` Mia is still in ${group.name}, so roles keeps ${api.userRole}.`}`,
      wire: json(
        old
          ? { client_id: "matches", signed_in_at: fmt(signedInAt), spa_limit: "24 hours from sign-in", valid_until: fmt(signedInAt + 24 * HOUR), result: "expired: invalid_grant" }
          : { client_id: "matches", valid_until: fmt(signedInAt + 24 * HOUR), revoked: false, [`member of ${group.name}`]: miaNow.inGroup, roles: miaNow.inGroup ? [api.userRole] : [] }
      ),
      wireNote: "What Entra checks, shown as data. The real token is encrypted and its content is internal.",
      holds: old ? undefined : { entra: [`roles: ${miaNow.inGroup ? api.userRole : "none"}`] },
      achieved: old ? "Entra will not renew: the 24 hours are up." : "Entra trusts the refresh token and knows Mia's current roles.",
      terms: ["refresh-token-lifetime"],
      secures: ["bound"],
      outcome: old ? "error" : undefined,
    });

    if (old) {
      const pkce = await createPkce();
      const state = randomString(16);
      const nonce = randomString(16);
      const code = authorizationCode();
      add({
        phase: "renew",
        from: "entra",
        to: "spa",
        kind: "response",
        channel: "back",
        label: "400 invalid_grant",
        title: "Entra refuses with invalid_grant: the SPA must send Mia to sign in again.",
        detail: "This is expected, not a fault: every 24 hours a SPA has to go through the authorization code flow again. MSAL recognises the error and switches to an interactive request. Interactive does not have to mean Mia types anything.",
        wire: response({
          status: "400 Bad Request",
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": spa.origin },
          body: json({
            error: "invalid_grant",
            error_description: "AADSTS700084: The refresh token was issued to a single page app (SPA), and therefore has a fixed, limited lifetime of 1.00:00:00, which cannot be extended. It is now expired and a new sign in request must be sent by the SPA to the sign in page.",
          }),
        }),
        achieved: "The SPA knows that silent renewal is over for this sign-in.",
        outcome: "error",
      });
      add({
        phase: "signin",
        from: "spa",
        to: "entra",
        via: "browser",
        kind: "request",
        channel: "front",
        label: "redirect to /authorize",
        holds: { spa: ["code_verifier"], entra: ["code_challenge"], browser: ["URL with challenge"] },
        carries: "client_id, scope, code_challenge",
        title: "The SPA sends the whole page to Entra, as in the first flow, with a new PKCE pair.",
        detail: "A top-level redirect, not an iframe: the browser sends Entra's own session cookie with it, because the page is now on login.microsoftonline.com itself. The SPA has saved its state, so Mia comes back where she was.",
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
            login_hint: enc(mia.upn),
          }),
          host: "login.microsoftonline.com",
        }),
        wireNote: "Line breaks added for readability. login_hint tells Entra which account to use.",
        achieved: "Entra is asked for a fresh sign-in for Mia.",
      });
      add({
        phase: "signin",
        from: "entra",
        to: "entra",
        kind: "internal",
        label: "SSO session found: no prompt",
        title: "Entra finds Mia's sign-in session and needs nothing from her.",
        detail: "Mia's session at Entra outlives the SPA's refresh token: with \"Stay signed in\", or as long as the browser stays open. Entra applies its current policies again; if they now demand MFA, or the session has ended, Mia sees the sign-in page and proves who she is.",
        achieved: "Mia is signed in again, usually without noticing.",
        terms: ["sso"],
      });
      add({
        phase: "signin",
        from: "entra",
        to: "spa",
        via: "browser",
        kind: "response",
        channel: "front",
        label: "redirect with code",
        holds: { spa: ["code"], browser: ["URL with code"] },
        carries: "code, state",
        title: "Entra sends the browser back to the SPA with a one-time code.",
        detail: "Exactly as in the first flow: short-lived, single use, and useless without the code_verifier. The SPA checks state.",
        wire: response({ status: "302 Found", headers: { Location: `${spa.redirectUri}#code=${short(code, 40)}&state=${state}` } }),
        achieved: "The SPA holds a fresh code.",
        tokens: [{ label: "Authorization code", kind: "opaque", value: code, note: "Opaque to the app. Valid about a minute, once." }],
      });
      add({
        phase: "signin",
        from: "spa",
        to: "entra",
        kind: "request",
        channel: "back",
        label: "POST /token: code + verifier",
        carries: "code + code_verifier",
        title: "The SPA redeems the code with its verifier.",
        detail: "The same request as in the first flow. Entra checks the PKCE hash, then issues tokens.",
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
        achieved: "Entra can check that the redeemer started this sign-in.",
      });
      add({
        phase: "signin",
        from: "entra",
        to: "spa",
        kind: "response",
        channel: "back",
        label: "200: new tokens",
        holds: { spa: ["access token #2", "refresh token #2 (new 24 h)"] },
        carries: "access_token, refresh_token, id_token",
        title: "Entra issues fresh tokens, and the refresh token starts a new 24-hour window.",
        detail: "The new sign-in resets the clock. The roles in the access token are worked out now, from the directory as it is today.",
        wire: response({
          status: "200 OK",
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": spa.origin },
          body: json({
            token_type: "Bearer",
            scope: `${api.appIdUri}/${api.scope} openid profile`,
            expires_in: newAt.expiresIn,
            ext_expires_in: newAt.expiresIn,
            access_token: short(newAt.token, 32),
            refresh_token: short(newRt, 32),
            id_token: "eyJ0eXAiOiJKV1QiLCJhbGci…",
          }),
        }),
        wireNote: "Tokens shortened here; open them in full below.",
        tokens: [newAtToken(["iat", "exp"]), { label: "Refresh token #2", kind: "opaque", value: newRt, note: "A new 24-hour window from this sign-in." }],
        achieved: "The SPA has valid tokens again, and Mia most likely noticed nothing.",
        secures: ["silent", "fresh"],
      });
    } else {
      add({
        phase: "renew",
        from: "entra",
        to: "spa",
        kind: "response",
        channel: "back",
        label: "200: new access + refresh token",
        holds: { spa: ["access token #2", "refresh token #2"] },
        carries: "access_token, refresh_token",
        title: "Entra returns a new access token and a new refresh token.",
        detail: `The SPA replaces refresh token #1 with #2 and deletes the old one. Honest caveat: Entra does not revoke #1. It stays usable until it expires or the sessions are revoked. RFC 9700 describes strict rotation, where reusing an old refresh token is treated as theft and kills the whole chain; Entra does not do that. The new refresh token keeps the old deadline: 24 hours from sign-in, at ${fmt(signedInAt + 24 * HOUR)}.${roleChange ? " The new access token has no roles claim: Mia is no longer an approver." : ""}`,
        wire: response({
          status: "200 OK",
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": spa.origin },
          body: json({
            token_type: "Bearer",
            scope: `${api.appIdUri}/${api.scope} openid profile`,
            expires_in: newAt.expiresIn,
            ext_expires_in: newAt.expiresIn,
            access_token: short(newAt.token, 32),
            refresh_token: short(newRt, 32),
            id_token: "eyJ0eXAiOiJKV1QiLCJhbGci…",
          }),
        }),
        wireNote: "Tokens shortened here; open them in full below. A fresh ID token comes along because MSAL always asks for openid.",
        tokens: [
          newAtToken(roleChange ? ["iat", "exp", "scp"] : ["iat", "exp", "roles"]),
          { label: "Refresh token #2", kind: "opaque", value: newRt, note: RT_NOTE },
        ],
        achieved: "The SPA has a valid access token again, without disturbing Mia.",
        terms: ["rotation"],
        secures: ["silent", "fresh"],
      });
    }

    add({
      phase: "retry",
      from: "spa",
      to: "api",
      kind: "request",
      channel: "back",
      label: "GET /reports + new token",
      holds: { api: ["access token #2"] },
      carries: "access_token #2",
      title: "The SPA repeats the call with the new token.",
      detail: "MSAL hands the app the new token; the app retries the request that failed. Mia only saw a short delay.",
      wire: request({ url: "/reports", host: "api.expenses.example.com", headers: { Authorization: `Bearer ${short(newAt.token, 40)}`, Origin: spa.origin } }),
      achieved: "The API receives a fresh token.",
    });
    add({
      phase: "retry",
      from: "api",
      to: "api",
      kind: "internal",
      label: miaNow.inGroup ? "valid, roles has Approver: allow" : "valid, but no roles: deny",
      holds: { api: ["caller: Mia"] },
      title: miaNow.inGroup
        ? "The API validates the new token and finds the approver role."
        : "The token is valid, but it no longer carries the approver role.",
      detail: `Same checks as always: signature, iss, aud, exp, scp, then roles. The API checks offline with Entra's public keys; it never asks Entra whether a token was revoked. That is why access tokens are short-lived: revoking Mia's sessions would stop the refresh token at once, but an access token already issued stays valid until exp. APIs that support Continuous Access Evaluation (CAE) hear about such events and can reject tokens at once.${roleChange ? " Here the change has arrived: the token issued before the change would still have been accepted until it expired; the renewed one is not." : ""}`,
      tokens: [newAtToken(miaNow.inGroup ? ["exp", "roles"] : ["exp", "oid"])],
      achieved: miaNow.inGroup ? "Mia is allowed, on a token that is at most a few seconds old." : "The removal from the group took effect at the renewal.",
      terms: ["revocation", "cae"],
      outcome: miaNow.inGroup ? "success" : "error",
    });
    add({
      phase: "retry",
      from: "api",
      to: "spa",
      kind: "response",
      channel: "back",
      label: miaNow.inGroup ? "200 OK" : "403 Forbidden",
      title: miaNow.inGroup ? "The API returns Mia's reports." : "The API answers 403 Forbidden.",
      detail: miaNow.inGroup
        ? "The cycle repeats about every hour, quietly, until the refresh token runs out or the sessions are revoked."
        : "Mia is still signed in and still known to the API, but she may no longer approve. The change took effect at the first renewal after it, not the moment the admin made it.",
      wire: miaNow.inGroup
        ? response({ status: "200 OK", headers: { "Content-Type": "application/json" }, body: json([{ id: 4711, title: "Conference travel", amount: 1280, status: "pending" }]) })
        : response({ status: "403 Forbidden", headers: { "Content-Type": "application/json" }, body: json({ error: "forbidden", message: `Role ${api.userRole} required.` }) }),
      achieved: miaNow.inGroup ? "Mia sees her data and never had to sign in again." : "Mia's lost permission is enforced.",
      outcome: miaNow.inGroup ? "success" : "error",
      end: true,
    });
    return steps;
  },
};

export default flow;
