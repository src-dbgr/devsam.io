// What each claim stands for and why it matters. Shown in a popup when a reader
// clicks a claim. Entry: { full, text }, each a string or { en, de }.
// Flows can override the text per token (token.notes[claim]) where the meaning
// differs, for example aud in an ID token vs. an access token.

export const HEADER_CLAIMS = {
  typ: { full: "type", text: { en: "What kind of object this is: a [[json|JSON]] Web Token.", de: "Um welche Art Objekt es sich handelt: ein [[json|JSON]] Web Token." } },
  alg: { full: "algorithm", text: { en: "How the token is signed. [[rs256|RS256]] = [[rsa|RSA]] signature over a [[sha256|SHA-256]] [[hash|hash]]; [[ps256|PS256]] is the same with the newer PSS scheme. A receiver accepts only the algorithms it expects, so nobody can switch to a weaker one.", de: "Wie das Token signiert ist. [[rs256|RS256]] = [[rsa|RSA]]-Signatur über einen [[sha256|SHA-256]]-Hash; [[ps256|PS256]] dasselbe mit dem neueren PSS-Verfahren. Ein Empfänger akzeptiert nur die erwarteten Verfahren, damit niemand auf ein schwächeres wechseln kann." } },
  nonce: { full: "number used once", text: { en: "Only in tokens for Microsoft's own services such as Graph. Graph treats this header specially when it checks the signature, so nobody else can validate such a token with a standard library. Not the same as the nonce [[claim|claim]] in an ID token.", de: "Nur in Tokens für Microsofts eigene Dienste wie Graph. Graph behandelt diesen Header bei der Signaturprüfung speziell, darum kann sonst niemand ein solches Token mit einer gewöhnlichen Bibliothek prüfen. Nicht dasselbe wie der [[claim|Claim]] nonce im ID-Token." } },
  kid: { full: "key ID", text: { en: "Which of the issuer's published keys signed this token. The receiver looks it up in the issuer's [[jwks|JWKS]].", de: "Welcher der veröffentlichten Schlüssel des Ausstellers dieses Token signiert hat. Der Empfänger sucht ihn in der [[jwks|JWKS]] des Ausstellers." } },
  x5t: { full: "X.509 thumbprint (SHA-1)", text: { en: "SHA-1 [[hash|fingerprint]] of the signing certificate. In Entra's own tokens only in v1. Older client assertion examples also use it; SHA-1 is outdated, so new ones use x5t#S256.", de: "SHA-1-Fingerabdruck des Signaturzertifikats. In Entras eigenen Tokens nur bei v1. Ältere Beispiele für Client Assertions verwenden ihn auch; SHA-1 ist veraltet, neue verwenden deshalb x5t#S256." } },
  "x5t#S256": { full: "X.509 thumbprint, SHA-256", text: { en: "[[sha256|SHA-256]] [[hash|fingerprint]] of the certificate. In a client assertion it tells Entra which uploaded certificate to check the [[ps256|PS256]] signature against.", de: "[[sha256|SHA-256]]-Fingerabdruck des Zertifikats. In einer Client Assertion sagt er Entra, gegen welches hochgeladene Zertifikat es die [[ps256|PS256]]-Signatur prüfen soll." } },
};

export const CLAIMS = {
  iss: { full: "issuer", text: { en: "Who created and signed the token. The receiver only accepts issuers it trusts, here the Example Corp [[tenant|tenant]] in Entra.", de: "Wer das Token erstellt und signiert hat. Der Empfänger akzeptiert nur Aussteller, denen er vertraut, hier den Example-Corp-Tenant in Entra." } },
  aud: { full: "audience", text: { en: "Who the token is meant for. A receiver must reject tokens addressed to someone else, so a token for one app cannot be used against another.", de: "Für wen das Token bestimmt ist. Ein Empfänger muss Tokens für jemand anderen ablehnen, damit ein Token für eine App nicht bei einer anderen benutzt werden kann." } },
  sub: { full: "subject", text: { en: "A stable ID of the user, but pairwise: the same person has a different sub in every app, so apps cannot track users across each other through it.", de: "Eine stabile ID der Person, aber paarweise: Dieselbe Person hat in jeder App einen anderen sub, damit Apps Benutzer darüber nicht untereinander verfolgen können." } },
  oid: { full: "object ID", text: { en: "The user's (or app's) ID, a [[guid|GUID]], in the [[tenant|tenant]], the same in every app. Together with tid it is the right key to find a user in your own database.", de: "Die ID der Person (oder App), eine [[guid|GUID]], im [[tenant|Tenant]], in jeder App gleich. Zusammen mit tid der richtige Schlüssel, um eine Person in der eigenen Datenbank zu finden." } },
  tid: { full: "tenant ID", text: { en: "Which organization the user signed in from, as the [[tenant]]'s [[guid|GUID]].", de: "Aus welcher Organisation sich die Person angemeldet hat, als [[guid|GUID]] des [[tenant|Tenants]]." } },
  iat: { full: "issued at", text: { en: "When the token was issued, in seconds since 1 January 1970 (Unix time).", de: "Wann das Token ausgestellt wurde, in Sekunden seit dem 1. Januar 1970 (Unix-Zeit)." } },
  nbf: { full: "not before", text: { en: "The token is not valid before this time.", de: "Vor diesem Zeitpunkt ist das Token nicht gültig." } },
  exp: { full: "expiration time", text: { en: "After this time the token must be rejected. Short lifetimes limit the damage a stolen token can do.", de: "Nach diesem Zeitpunkt muss das Token abgelehnt werden. Kurze Laufzeiten begrenzen den Schaden eines gestohlenen Tokens." } },
  nonce: { full: "number used once", text: { en: "The random value the app sent at sign-in, echoed back. The app checks it matches; this binds the ID token to this sign-in and blocks replays.", de: "Der Zufallswert, den die App bei der Anmeldung mitschickte, zurückgegeben. Die App prüft, ob er passt; das bindet das ID-Token an diese Anmeldung und verhindert Wiederverwendung." } },
  name: { full: "name", text: { en: "Display name. For greeting the user, never for access decisions: users or admins can change it.", de: "Anzeigename. Zum Begrüssen, nie für Zugriffsentscheide: Benutzer oder Admins können ihn ändern." } },
  preferred_username: { full: "preferred username", text: { en: "The sign-in name, usually the email address. Display only: it can change and can be given to someone else later.", de: "Der Anmeldename, meist die E-Mail-Adresse. Nur zur Anzeige: Er kann sich ändern und später an jemand anderen vergeben werden." } },
  email: { full: "email", text: { en: "Email address, if requested. Display only.", de: "E-Mail-Adresse, falls angefordert. Nur zur Anzeige." } },
  ver: { full: "version", text: { en: "Token format version. 2.0 here; v1.0 tokens use some other [[claim|claim]] names (appid, upn).", de: "Version des Token-Formats. Hier 2.0; v1.0-Tokens verwenden teils andere [[claim|Claim]]-Namen (appid, upn)." } },
  aio: { full: { en: "(internal)", de: "(intern)" }, text: { en: "Internal Microsoft data for reusing tokens. Opaque: do not read or rely on it.", de: "Interne Microsoft-Daten zur Wiederverwendung von Tokens. Undurchsichtig: nicht auswerten, nicht darauf verlassen." } },
  rh: { full: "refresh hint", text: { en: "Internal Microsoft value. Opaque.", de: "Interner Microsoft-Wert. Undurchsichtig." } },
  uti: { full: "unique token identifier", text: { en: "Internal ID of this token, used by Microsoft for revocation and diagnostics. Opaque.", de: "Interne ID dieses Tokens, von Microsoft für Widerruf und Diagnose verwendet. Undurchsichtig." } },
  sid: { full: "session ID", text: { en: "ID of the sign-in session at Entra. Used to [[sign-out|sign out]] of all apps at once.", de: "ID der Anmeldesitzung bei Entra. Dient dazu, sich in allen Apps gleichzeitig [[sign-out|abzumelden]]." } },
  azp: { full: "authorized party", text: { en: "The client ID (a [[guid|GUID]]) of the app that requested this token.", de: "Die Client-ID (eine [[guid|GUID]]) der App, die dieses Token angefordert hat." } },
  azpacr: { full: "authorized party authentication context class reference", text: { en: "How that app proved its identity: 0 = not at all (public client), 1 = client secret, 2 = client certificate (Microsoft's docs name only the certificate; federated assertions are observed with 2 as well).", de: "Wie sich diese App ausgewiesen hat: 0 = gar nicht (Public Client), 1 = Client Secret, 2 = Client-Zertifikat (Microsofts Doku nennt nur das Zertifikat; föderierte Assertions zeigen in der Praxis ebenfalls 2)." } },
  appid: { full: "application ID", text: { en: "v1 name for azp: the app that requested the token.", de: "v1-Name für azp: die App, die das Token angefordert hat." } },
  appidacr: { full: "application authentication context class reference", text: { en: "v1 name for azpacr.", de: "v1-Name für azpacr." } },
  scp: { full: "scope", text: { en: "What the app may do on behalf of the signed-in user (delegated permissions), separated by spaces.", de: "Was die App im Namen der angemeldeten Person tun darf (delegierte Berechtigungen), durch Leerzeichen getrennt." } },
  roles: { full: "roles", text: { en: "App roles granted for this [[api|API]]: to the user directly or through a group (user tokens), or to the app itself (app-only tokens). APIs base their access decisions on this.", de: "App-Rollen für diese [[api|API]]: der Person direkt oder über eine Gruppe zugewiesen (Benutzer-Tokens) oder der App selbst (App-Tokens). Darauf stützen APIs ihre Zugriffsentscheide." } },
  groups: { full: "groups", text: { en: "Object IDs ([[guid|GUIDs]]) of the user's groups, only if the app asked for them. Above 200 groups Entra sends a link to Microsoft Graph instead (overage).", de: "Objekt-IDs ([[guid|GUIDs]]) der Gruppen der Person, nur wenn die App sie verlangt. Bei mehr als 200 Gruppen schickt Entra stattdessen einen Verweis auf Microsoft Graph (Overage)." } },
  idtyp: { full: "identity type", text: { en: "Optional [[claim|claim]]: app for app-only tokens. Lets an [[api|API]] tell a token for a machine from a token for a person.", de: "Optionaler [[claim|Claim]]: app bei App-Tokens. So unterscheidet eine [[api|API]] ein Token für eine Maschine von einem für eine Person." } },
  upn: { full: "user principal name", text: { en: "The user's sign-in name.", de: "Der Anmeldename der Person." } },
  unique_name: { full: "unique name", text: { en: "v1 display name of the user.", de: "v1-Anzeigename der Person." } },
  amr: { full: "authentication methods references", text: { en: "Which methods were used to sign in, for example pwd (password) and mfa.", de: "Mit welchen Methoden angemeldet wurde, etwa pwd (Passwort) und mfa." } },
  jti: { full: "JWT ID", text: { en: "A unique ID for this one token or assertion.", de: "Eine eindeutige ID für genau dieses Token oder diese Assertion." } },
  // GitHub Actions OIDC token
  repository: { full: "repository", text: { en: "The repository the workflow runs in.", de: "Das Repository, in dem der Workflow läuft." } },
  repository_owner: { full: "repository owner", text: { en: "The owner (user or organization) of the repository.", de: "Der Besitzer (Person oder Organisation) des Repositorys." } },
  repository_id: { full: "repository ID", text: { en: "The repository's numeric ID, which stays the same when it is renamed.", de: "Die numerische ID des Repositorys; sie bleibt bei einer Umbenennung gleich." } },
  repository_owner_id: { full: "repository owner ID", text: { en: "The owner's numeric ID.", de: "Die numerische ID des Besitzers." } },
  ref: { full: "Git reference", text: { en: "The branch or tag the workflow runs on.", de: "Der Branch oder Tag, auf dem der Workflow läuft." } },
  sha: { full: "commit SHA", text: { en: "The commit the workflow runs on.", de: "Der Commit, auf dem der Workflow läuft." } },
  workflow: { full: "workflow", text: { en: "Name of the workflow.", de: "Name des Workflows." } },
  job_workflow_ref: { full: "job workflow reference", text: { en: "The exact workflow file and ref that runs the job.", de: "Die genaue Workflow-Datei und Ref, die den Job ausführt." } },
  run_id: { full: "run ID", text: { en: "ID of this workflow run.", de: "ID dieses Workflow-Laufs." } },
  environment: { full: "environment", text: { en: "Deployment environment of the job, if any.", de: "Deployment-Umgebung des Jobs, falls vorhanden." } },
  event_name: { full: "event name", text: { en: "The event that triggered the workflow, such as push.", de: "Das Ereignis, das den Workflow ausgelöst hat, etwa push." } },
  actor: { full: "actor", text: { en: "The GitHub user who triggered the run.", de: "Das GitHub-Konto, das den Lauf ausgelöst hat." } },
  runner_environment: { full: "runner environment", text: { en: "github-hosted or self-hosted.", de: "github-hosted oder self-hosted." } },
};

// Returns { full?, text?, note? } for a claim, or null: the general meaning and,
// if the flow adds one, what the claim means in this particular token.
export function claimInfo(name, notes = {}, isHeader = false) {
  const base = (isHeader ? HEADER_CLAIMS : CLAIMS)[name];
  const note = notes?.[name];
  if (!base && !note) return null;
  return { full: base?.full, text: base?.text, note };
}

// Kept for older callers: just the text.
export function explainClaim(name, overrides = {}, isHeader = false) {
  const info = claimInfo(name, overrides, isHeader);
  return info ? info.note || info.text || null : null;
}

export const TIME_CLAIMS = new Set(["iat", "nbf", "exp", "auth_time"]);
