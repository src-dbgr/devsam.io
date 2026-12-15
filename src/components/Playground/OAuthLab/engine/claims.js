// One sentence per claim: what it is, then why it matters. Shown when a reader clicks a
// claim in the token viewer. Flows can override an explanation per token where the
// meaning differs (for example aud in an ID token vs. an access token).

export const HEADER_CLAIMS = {
  typ: "Type of the object: a JSON Web Token.",
  alg: "Signature algorithm. RS256 = RSA signature over a SHA-256 hash. Validators must only accept the algorithms they expect.",
  kid: "Key ID: which of the issuer's published keys signed this token. The receiver looks it up in the JWKS.",
  x5t: "Thumbprint of the signing certificate (v1 tokens only). Same purpose as kid.",
  "x5t#S256": "SHA-256 thumbprint of the certificate whose private key signed this assertion. Tells Entra which registered certificate to check against.",
};

export const CLAIMS = {
  iss: "Issuer: who created and signed the token. The receiver only accepts tokens from issuers it trusts.",
  aud: "Audience: who the token is for. A receiver must reject tokens addressed to someone else, which stops a token for one app being replayed against another.",
  sub: "Subject: a stable ID of the user, but pairwise: the same person has a different sub in every app, so apps cannot correlate users through it.",
  oid: "Object ID of the user (or app) in the tenant. The same in every app. Together with tid, the right key to find a user in your own database.",
  tid: "Tenant ID: which organization the user signed in from.",
  iat: "Issued at (Unix time).",
  nbf: "Not before: the token is not valid before this time.",
  exp: "Expires: the token must be rejected after this time. Short lifetimes limit the damage of a stolen token.",
  nonce: "The random value the app sent at sign-in, echoed back. The app checks it matches, which binds this ID token to this sign-in and blocks replays.",
  name: "Display name. For greeting the user, never for access decisions: users or admins can change it.",
  preferred_username: "Sign-in name, usually the email. Display only: it can change and is not unique over time.",
  email: "Email address, if requested. Display only.",
  ver: "Token format version. 2.0 here; v1.0 tokens use different claim names (appid, upn).",
  aio: "Internal Microsoft data for token reuse. Opaque: do not parse or rely on it.",
  rh: "Internal Microsoft refresh hint. Opaque.",
  uti: "Unique token identifier, used internally for revocation and diagnostics. Opaque.",
  sid: "Session ID of the sign-in session at Entra. Used for single sign-out.",
  azp: "Authorized party: the client ID of the app that requested this token (here the SPA).",
  azpacr: "How that app authenticated: 0 = public client (no secret), 1 = client secret, 2 = certificate or federated assertion.",
  appid: "v1 name for azp: the app that requested the token.",
  appidacr: "v1 name for azpacr.",
  scp: "Scopes: what the app may do on behalf of the signed-in user (delegated permissions). Space-separated.",
  roles: "App roles granted for this API: to the user directly or through a group (delegated tokens), or to the app itself (app-only tokens). This is what the API authorizes on.",
  groups: "Object IDs of the user's groups, only if the app asked for them. Above 200 groups Entra sends a link to Microsoft Graph instead (overage).",
  idtyp: "Optional claim: app for app-only tokens. Lets an API tell a token for a machine from a token for a person.",
  upn: "User principal name (sign-in name).",
  unique_name: "v1 display name of the user.",
  amr: "Authentication methods used, for example pwd and mfa.",
  jti: "Unique ID of this assertion, so it cannot be used twice.",
  // GitHub Actions OIDC token
  repository: "Repository the workflow runs in.",
  repository_owner: "Owner (user or organization) of the repository.",
  ref: "Git ref the workflow runs on.",
  sha: "Commit the workflow runs on.",
  workflow: "Name of the workflow.",
  job_workflow_ref: "Exact workflow file and ref that runs the job.",
  run_id: "ID of this workflow run.",
  environment: "Deployment environment of the job, if any.",
  event_name: "Event that triggered the workflow.",
  actor: "GitHub user who triggered the run.",
  runner_environment: "github-hosted or self-hosted.",
};

export function explainClaim(name, overrides = {}, isHeader = false) {
  if (overrides[name]) return overrides[name];
  return (isHeader ? HEADER_CLAIMS[name] : CLAIMS[name]) || null;
}

export const TIME_CLAIMS = new Set(["iat", "nbf", "exp", "auth_time"]);
