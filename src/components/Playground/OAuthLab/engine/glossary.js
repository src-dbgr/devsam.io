// Terms are explained where they first appear in a flow (step.terms) and collected
// in the glossary at the end of the lab. Keep each to one or two plain sentences.

export const GLOSSARY = {
  "resource-owner": ["Resource owner", "The person the data belongs to, who signs in and consents. Here: Mia."],
  "user-agent": ["User agent", "The browser. It carries out redirects between the app and the identity provider and can see everything in a URL."],
  "public-client": ["Public client", "An app that cannot keep a secret, because its code runs on the user's device (SPA, mobile app, CLI)."],
  "confidential-client": ["Confidential client", "An app that runs on a server and can keep a secret or a private key safe (web backend, BFF, daemon)."],
  "authorization-server": ["Authorization server", "Issues tokens after checking who the user is and what the app may do. Entra ID plays this role."],
  idp: ["Identity provider (IdP)", "The system that knows the users and signs them in. In OpenID Connect it is called the OpenID Provider. Here: Microsoft Entra ID."],
  "resource-server": ["Resource server", "An API that accepts access tokens and protects data. Here: the Expenses API."],
  oauth: ["OAuth 2.0", "A framework for delegating access: an app gets a token to call an API, without seeing the user's password."],
  oidc: ["OpenID Connect", "A layer on top of OAuth 2.0 that adds sign-in: the ID token tells the app who the user is."],
  scope: ["Scope", "A named permission the app asks for, such as Expenses.ReadWrite. The user or an admin consents to it."],
  "redirect-uri": ["Redirect URI", "The address Entra sends the browser back to. It must be registered in advance, so codes and tokens only go to the real app."],
  pkce: ["PKCE", "Proof Key for Code Exchange (\"pixie\"). The app invents a secret (verifier), sends only its hash (challenge) at the start and proves it knows the secret when redeeming the code. A stolen code is useless without it."],
  state: ["state", "A random value the app sends and expects back unchanged. It proves the response belongs to a request this app started (CSRF protection)."],
  nonce: ["nonce", "A random value the app sends at sign-in and finds again inside the ID token. It ties the ID token to this sign-in."],
  sso: ["Single sign-on (SSO)", "The sign-in session lives at Entra (a cookie on login.microsoftonline.com). Every app that sends the user there gets in without a new password prompt."],
  mfa: ["MFA", "Multi-factor authentication: a second proof besides the password, such as an authenticator app or passkey."],
  "conditional-access": ["Conditional Access", "Entra policies that decide at sign-in whether to allow, block or require more (MFA, compliant device, location)."],
  consent: ["Consent", "Approval that an app may use a permission. Users can consent to low-risk scopes; admins consent for the whole organization."],
  "enterprise-app": ["Enterprise application", "The app's instance in a tenant (service principal). Assignments, roles and \"assignment required\" are configured here."],
  "authorization-code": ["Authorization code", "A one-time, short-lived voucher that travels through the browser. On its own it is worthless; it must be redeemed at the token endpoint."],
  "token-endpoint": ["Token endpoint", "The URL where apps exchange codes, refresh tokens or credentials for tokens. Called directly, not via the browser."],
  "front-channel": ["Front channel", "Messages that travel through the browser via redirects. Visible in history, logs and to browser extensions, so nothing valuable should travel here."],
  "back-channel": ["Back channel", "A direct HTTPS request from one system to another, not via the browser."],
  "id-token": ["ID token", "Tells the app who signed in. It is for the app (aud = the app) and must never be sent to an API."],
  "access-token": ["Access token", "The key card for an API. It is for the API (aud = the API); the client just passes it along."],
  "refresh-token": ["Refresh token", "Lets the app get new access tokens without the user signing in again. Opaque to the app."],
  jwt: ["JWT", "JSON Web Token: header.payload.signature, each part base64url-encoded. Anyone can read it; only the issuer can sign it."],
  claim: ["Claim", "A single statement inside a token, such as \"oid\": the user's ID."],
  issuer: ["Issuer", "Who created and signed a token (iss)."],
  audience: ["Audience", "Who a token is for (aud). Receivers reject tokens for someone else."],
  jwks: ["JWKS", "JSON Web Key Set: the identity provider's public keys, published at a URL. Receivers use them to check signatures."],
  "key-rotation": ["Key rotation", "Identity providers replace their signing keys regularly. Receivers refetch the JWKS when they see an unknown kid."],
  bearer: ["Bearer token", "Whoever holds the token can use it, like cash. That is why tokens must be short-lived and kept out of logs."],
  "app-role": ["App role", "A role an API defines (here Expenses.Approver). Admins assign it to users, groups or apps; it arrives in the roles claim."],
  "authn-authz": ["Authentication vs. authorization", "Authentication answers \"who are you?\" (the token is valid and names Mia). Authorization answers \"what may you do?\" (Mia has the role)."],
  validation: ["Token validation", "Checking signature, issuer, audience, lifetime and scope before trusting a token."],
};

// Flows may bring their own terms (flow.glossary, same shape); shared terms win on a clash.
export const glossaryEntry = (id, extra = {}) => GLOSSARY[id] || extra[id] || [id, ""];
