// Every term a reader may not know. Texts can mark terms with [[id]] or
// [[id|shown text]]; the reader gets a popup with the entry below.
// Entry: { term, full?, text, why? }, each a string or { en, de }. Keep them short,
// plain and correct: what it is, and why it matters here.
// Flows may add their own terms (flow.glossary, same shape; older flows may still
// use [term, text] pairs, which are accepted too).

export const GLOSSARY = {
  // Roles
  "resource-owner": {
    term: { en: "Resource owner", de: "Resource Owner" },
    text: { en: "The person the data belongs to. They sign in and agree that an app may act for them. Here: Mia.", de: "Die Person, der die Daten gehören. Sie meldet sich an und erlaubt einer App, für sie zu handeln. Hier: Mia." },
  },
  "user-agent": {
    term: { en: "User agent", de: "User Agent" },
    text: { en: "The browser. It carries the user back and forth between the app and the identity provider (redirects) and can see everything that is in a [[url|URL]].", de: "Der Browser. Er trägt die Benutzerin zwischen App und Identity Provider hin und her (Redirects) und sieht alles, was in einer [[url|URL]] steht." },
  },
  "public-client": {
    term: { en: "Public client", de: "Public Client" },
    text: { en: "An app that cannot keep a secret, because its code runs on the user's device and anyone can read it: single-page apps, mobile apps, command-line tools.", de: "Eine App, die kein Geheimnis bewahren kann, weil ihr Code auf dem Gerät der Benutzerin läuft und jeder ihn lesen kann: Single-Page-Apps, Mobile Apps, Kommandozeilen-Tools." },
    why: { en: "It cannot prove which app it is. [[pkce|PKCE]] at least ensures that only whoever started a sign-in can redeem its code.", de: "Sie kann nicht beweisen, welche App sie ist. [[pkce|PKCE]] stellt wenigstens sicher, dass nur einlösen kann, wer eine Anmeldung gestartet hat." },
  },
  "confidential-client": {
    term: { en: "Confidential client", de: "Confidential Client" },
    text: { en: "An app that runs on a server the user cannot look into, so it can keep a secret or a private key safe: a web [[backend|backend]], a [[bff|BFF]], a background job.", de: "Eine App, die auf einem Server läuft, in den die Benutzerin nicht hineinsieht. Sie kann ein Geheimnis oder einen privaten Schlüssel sicher aufbewahren: ein Web-Backend, ein [[bff|BFF]], ein Hintergrundjob." },
  },
  "authorization-server": {
    term: { en: "Authorization server", de: "Authorization Server" },
    text: { en: "The system that issues tokens after checking who the user is and what the app may do. Entra ID plays this role.", de: "Das System, das Tokens ausstellt, nachdem es geprüft hat, wer die Benutzerin ist und was die App darf. Entra ID übernimmt diese Rolle." },
  },
  idp: {
    term: { en: "Identity provider (IdP)", de: "Identity Provider (IdP)" },
    full: "Identity provider",
    text: { en: "The system that knows the users and signs them in: it holds accounts, passwords or passkeys, [[mfa|MFA]] and groups. In OpenID Connect it is called the OpenID Provider. Here: Microsoft Entra ID.", de: "Das System, das die Benutzer kennt und sie anmeldet: Es verwaltet Konten, Passwörter oder Passkeys, [[mfa|MFA]] und Gruppen. In OpenID Connect heisst es OpenID Provider. Hier: Microsoft Entra ID." },
    why: { en: "Apps do not have to store passwords themselves; they trust the IdP's signed statement instead.", de: "Apps müssen selbst keine Passwörter speichern; sie vertrauen stattdessen der signierten Aussage des IdP." },
  },
  "resource-server": {
    term: { en: "Resource server", de: "Resource Server" },
    text: { en: "An [[api|API]] that protects data and only answers requests that carry a valid access token. Here: the Expenses API.", de: "Eine [[api|API]], die Daten schützt und nur Anfragen mit einem gültigen Access Token beantwortet. Hier: die Expenses API." },
  },
  daemon: {
    term: { en: "Daemon", de: "Daemon" },
    text: { en: "A program that runs in the background without anyone sitting in front of it, such as a nightly job or a service. The word comes from Unix.", de: "Ein Programm, das im Hintergrund läuft, ohne dass jemand davorsitzt, etwa ein nächtlicher Job oder ein Dienst. Der Begriff stammt aus Unix." },
    why: { en: "Without a person there is nobody to sign in, so the program has to prove its own identity.", de: "Ohne Person kann sich niemand anmelden, also muss das Programm seine eigene Identität beweisen." },
  },
  tenant: {
    term: { en: "Tenant", de: "Tenant" },
    text: { en: "An organization's own instance of Entra ID, with its users, groups and apps. Every tenant has an ID (tid). Here: Example Corp.", de: "Die eigene Instanz einer Organisation in Entra ID, mit ihren Benutzern, Gruppen und Apps. Jeder Tenant hat eine ID (tid). Hier: Example Corp." },
  },
  "app-registration": {
    term: { en: "App registration", de: "App-Registrierung" },
    text: { en: "The entry that makes an app known to Entra ID: its client ID, its redirect URIs, which permissions it needs and, for [[api|APIs]], which permissions and roles it offers.", de: "Der Eintrag, mit dem eine App Entra ID bekannt gemacht wird: Client-ID, Redirect-URIs, benötigte Berechtigungen und, bei [[api|APIs]], welche Berechtigungen und Rollen sie anbietet." },
  },
  "client-id": {
    term: { en: "Client ID", de: "Client-ID" },
    text: { en: "The public ID of an app registration, a [[guid|GUID]] like c1a5e7d2-…. It is not a secret: it only says which app is asking.", de: "Die öffentliche ID einer App-Registrierung, eine [[guid|GUID]] wie c1a5e7d2-…. Sie ist kein Geheimnis, sie sagt nur, welche App anfragt." },
  },
  group: {
    term: { en: "Security group", de: "Sicherheitsgruppe" },
    text: { en: "A group of users in Entra ID. Here sg-expenses-approvers: whoever is a member gets the app role Expenses.Approver. Mia is a member, Leo is not.", de: "Eine Gruppe von Benutzern in Entra ID. Hier sg-expenses-approvers: Wer Mitglied ist, erhält die App-Rolle Expenses.Approver. Mia ist Mitglied, Leo nicht." },
    why: { en: "Admins manage access in one place: add someone to the group and they get the role in every token.", de: "Admins verwalten Zugriffe an einer Stelle: Wer in die Gruppe kommt, erhält die Rolle in jedem Token." },
  },
  spa: {
    term: "SPA",
    full: "Single-page application",
    text: { en: "A web app that runs entirely as JavaScript in the browser and talks to its [[api|API]] directly. Here: Example Expenses. As a public client it cannot keep a secret.", de: "Eine Web-App, die ganz als JavaScript im Browser läuft und direkt mit ihrer [[api|API]] spricht. Hier: Example Expenses. Als Public Client kann sie kein Geheimnis bewahren." },
  },
  bff: {
    term: "BFF",
    full: "Backend for Frontend",
    text: { en: "A small server that belongs to one web app. It runs the sign-in and keeps the tokens on the server; the browser only gets a session [[cookie|cookie]].", de: "Ein kleiner Server, der zu genau einer Web-App gehört. Er führt die Anmeldung durch und behält die Tokens auf dem Server; der Browser bekommt nur ein Sitzungs-Cookie." },
    why: { en: "Malicious script in the browser finds no token to steal.", de: "Bösartiges Script im Browser findet kein Token zum Stehlen." },
  },
  cli: {
    term: "CLI",
    full: { en: "Command-line interface", de: "Kommandozeilen-Programm" },
    text: { en: "A program you use by typing commands in a terminal, such as az or gh. Often it runs where no browser can open, for example on a server over [[ssh|SSH]].", de: "Ein Programm, das man über Befehle im Terminal bedient, etwa az oder gh. Oft läuft es dort, wo sich kein Browser öffnen lässt, zum Beispiel auf einem Server über [[ssh|SSH]]." },
  },
  workload: {
    term: "Workload",
    text: { en: "Software that runs without a person: a [[ci|CI]] pipeline, a container, a cloud function. In Entra it gets an identity of its own (workload identity).", de: "Software, die ohne Person läuft: eine [[ci|CI]]-Pipeline, ein Container, eine Cloud-Funktion. In Entra bekommt sie eine eigene Identität (Workload Identity)." },
  },
  "external-issuer": {
    term: { en: "External issuer", de: "Externer Aussteller" },
    text: { en: "An identity provider outside Entra whose tokens Entra has been told to trust for one specific purpose, here GitHub's token service for one repository.", de: "Ein Identity Provider ausserhalb von Entra, dessen Tokens Entra für einen bestimmten Zweck vertrauen soll, hier dem Token-Dienst von GitHub für ein bestimmtes Repository." },
  },
  "microsoft-graph": {
    term: "Microsoft Graph",
    text: { en: "Microsoft's [[api|API]] for Microsoft 365 data: users, mail, calendars, files. It is a resource server like any other and accepts only tokens issued for it.", de: "Die [[api|API]] von Microsoft für Microsoft-365-Daten: Benutzer, Mail, Kalender, Dateien. Sie ist ein Resource Server wie jeder andere und akzeptiert nur Tokens, die für sie ausgestellt wurden." },
  },
  arm: {
    term: "Azure Resource Manager (ARM)",
    text: { en: "The [[api|API]] through which everything in Azure is created and changed: deployments, resource groups, settings.", de: "Die [[api|API]], über die in Azure alles angelegt und geändert wird: Deployments, Ressourcengruppen, Einstellungen." },
  },
  "client-assertion": {
    term: { en: "Client assertion", de: "Client Assertion" },
    text: { en: "A short [[jwt|JWT]] an app signs with its own private key to prove its identity at the token endpoint (private_key_jwt, [[rfc|RFC]] 7523). It replaces a client secret: the key itself never travels.", de: "Ein kurzes [[jwt|JWT]], das eine App mit ihrem eigenen privaten Schlüssel signiert, um sich am Token-Endpunkt auszuweisen (private_key_jwt, [[rfc|RFC]] 7523). Es ersetzt ein Client Secret: Der Schlüssel selbst reist nie mit." },
    why: { en: "A captured assertion expires within minutes and is only accepted by Entra; a leaked secret works until someone revokes it.", de: "Eine abgefangene Assertion läuft nach Minuten ab und gilt nur bei Entra; ein geleaktes Secret funktioniert, bis jemand es widerruft." },
  },
  certificate: {
    term: { en: "Certificate", de: "Zertifikat" },
    text: { en: "A public key with a name and a validity period, signed by an issuer. For an app registration you upload only the certificate (public part); the private key stays with the app.", de: "Ein öffentlicher Schlüssel mit Name und Gültigkeitsdauer, von einem Aussteller signiert. In die App-Registrierung lädt man nur das Zertifikat (den öffentlichen Teil) hoch; der private Schlüssel bleibt bei der App." },
  },
  "client-credentials": {
    term: { en: "Client credentials grant", de: "Client Credentials Grant" },
    text: { en: "The OAuth grant without a user ([[rfc|RFC]] 6749 §4.4): an app proves who it is, with a [[client-assertion|client assertion]] or a [[client-secret|client secret]], and gets a token for itself (grant_type=client_credentials).", de: "Der OAuth-Grant ohne Benutzer ([[rfc|RFC]] 6749 §4.4): Eine App weist sich aus, mit einer [[client-assertion|Client Assertion]] oder einem [[client-secret|Client Secret]], und bekommt ein Token für sich selbst (grant_type=client_credentials)." },
  },
  "dot-default": {
    term: ".default",
    text: { en: "A [[scope|scope]] ending that means \"all permissions this app was granted in advance for this resource\". Apps without a user always ask for <App ID URI>/.default, for exactly one resource per request, for example https://management.azure.com/.default.", de: "Eine [[scope|Scope]]-Endung mit der Bedeutung \"alle Berechtigungen, die dieser App für diese Ressource im Voraus gewährt wurden\". Apps ohne Benutzer verlangen immer <App ID URI>/.default, für genau eine Ressource pro Anfrage, zum Beispiel https://management.azure.com/.default." },
    why: { en: "An app cannot ask for new rights at runtime: there is nobody to agree. It only gets what an admin approved beforehand.", de: "Eine App kann zur Laufzeit keine neuen Rechte verlangen: Es ist niemand da, der zustimmen könnte. Sie bekommt nur, was ein Admin vorher freigegeben hat." },
  },
  "app-only-token": {
    term: { en: "App-only token", de: "App-only-Token" },
    text: { en: "An access token for an app acting as itself: roles but no scp, and no [[claim|claims]] about a person. What it may do comes only from what was granted to the app. idtyp=app marks it, if the [[api|API]] asks for that claim.", de: "Ein Access Token für eine App, die in eigenem Namen handelt: roles, aber kein scp und keine Angaben zu einer Person. Was sie darf, ergibt sich allein aus dem, was der App gewährt wurde. idtyp=app kennzeichnet es, wenn die [[api|API]] diesen [[claim|Claim]] verlangt." },
  },
  "client-secret": {
    term: { en: "Client secret", de: "Client Secret" },
    text: { en: "A password for an app, created in its app registration. It is sent with every token request, so anyone who copies it can act as the app until it expires or is revoked.", de: "Ein Passwort für eine App, in ihrer App-Registrierung erzeugt. Es wird bei jeder Token-Anfrage mitgeschickt; wer es kopiert, kann sich als die App ausgeben, bis es abläuft oder widerrufen wird." },
    why: { en: "One more reason to prefer a certificate: a secret travels inside [[tls|TLS]], and recorded traffic may become readable one day; a signed assertion reveals nothing worth keeping.", de: "Ein weiterer Grund für ein Zertifikat: Ein Secret reist innerhalb von [[tls|TLS]], und aufgezeichneter Verkehr könnte eines Tages lesbar werden; eine signierte Assertion verrät nichts, was sich aufzubewahren lohnt." },
  },
  "service-principal": {
    term: { en: "Service principal", de: "Service Principal" },
    text: { en: "The identity of an app inside one [[tenant|tenant]]. Roles and permissions are granted to it, and its object ID appears as oid in the app's tokens.", de: "Die Identität einer App in einem [[tenant|Tenant]]. Ihm werden Rollen und Berechtigungen erteilt, und seine Objekt-ID erscheint als oid in den Tokens der App." },
  },
  // Everyday web and IT terms, for readers from outside the field
  api: {
    term: "API",
    full: "Application Programming Interface",
    text: { en: "An interface through which programs talk to each other, here over [[http|HTTP]]: an app sends a request to an address such as /reports and gets data back.", de: "Eine Schnittstelle, über die Programme miteinander sprechen, hier über [[http|HTTP]]: Eine App schickt eine Anfrage an eine Adresse wie /reports und erhält Daten zurück." },
  },
  url: {
    term: "URL",
    full: "Uniform Resource Locator",
    text: { en: "A web address such as https://expenses.example.com/reports. Everything after the ? are parameters, everything after the # a fragment that browsers never send to the server.", de: "Eine Webadresse wie https://expenses.example.com/reports. Alles nach dem ? sind Parameter, alles nach dem # ein Fragment, das Browser nie an den Server schicken." },
  },
  uri: {
    term: "URI",
    full: "Uniform Resource Identifier",
    text: { en: "The general name for addresses and identifiers like [[url|URLs]]. A redirect URI is a URL; api://… is a URI that only identifies, it cannot be opened.", de: "Der Oberbegriff für Adressen und Kennungen wie [[url|URLs]]. Eine Redirect-URI ist eine URL; api://… ist eine URI, die nur benennt und sich nicht öffnen lässt." },
  },
  http: {
    term: "HTTP / HTTPS",
    full: "Hypertext Transfer Protocol (Secure)",
    text: { en: "The protocol of the web: a request (method, address, headers, body) and an answer (status code, headers, body). HTTPS is the same, encrypted with [[tls|TLS]].", de: "Das Protokoll des Webs: eine Anfrage (Methode, Adresse, Header, Inhalt) und eine Antwort (Statuscode, Header, Inhalt). HTTPS ist dasselbe, mit [[tls|TLS]] verschlüsselt." },
  },
  "http-method": {
    term: { en: "HTTP methods (GET, POST, PUT)", de: "HTTP-Methoden (GET, POST, PUT)" },
    text: { en: "The verb of an [[http|HTTP]] request. GET reads something, POST sends data (for example a form or a token request), PUT creates or replaces something at an address.", de: "Das Verb einer [[http|HTTP]]-Anfrage. GET liest etwas, POST schickt Daten (etwa ein Formular oder eine Token-Anfrage), PUT legt etwas an einer Adresse an oder ersetzt es." },
  },
  "http-header": {
    term: { en: "HTTP header", de: "HTTP-Header" },
    text: { en: "A named line of extra information in an [[http|HTTP]] request or answer, such as Authorization (the token), Content-Type (the format) or Set-Cookie.", de: "Eine benannte Zeile mit Zusatzinformation in einer [[http|HTTP]]-Anfrage oder -Antwort, etwa Authorization (das Token), Content-Type (das Format) oder Set-Cookie." },
  },
  endpoint: {
    term: { en: "Endpoint", de: "Endpunkt" },
    text: { en: "A fixed address of a service that accepts a certain kind of request, for example Entra's /authorize for sign-in and /token for tokens.", de: "Eine feste Adresse eines Dienstes, die eine bestimmte Art von Anfrage annimmt, etwa /authorize von Entra für die Anmeldung und /token für Tokens." },
  },
  json: {
    term: "JSON",
    full: "JavaScript Object Notation",
    text: { en: "A simple text format for data: names and values in curly braces, such as {\"name\": \"Mia\"}. Token payloads and most [[api|API]] answers use it.", de: "Ein einfaches Textformat für Daten: Namen und Werte in geschweiften Klammern, etwa {\"name\": \"Mia\"}. Token-Inhalte und die meisten [[api|API]]-Antworten verwenden es." },
  },
  backend: {
    term: "Backend",
    text: { en: "The part of an application that runs on a server, out of the user's reach. The frontend is the part in the browser or on the device.", de: "Der Teil einer Anwendung, der auf einem Server läuft, ausserhalb der Reichweite der Benutzer. Das Frontend ist der Teil im Browser oder auf dem Gerät." },
  },
  cookie: {
    term: "Cookie",
    text: { en: "A small piece of data a website stores in the browser; the browser sends it back with every request to that site. Used here for sessions.", de: "Ein kleines Datenstück, das eine Website im Browser ablegt; der Browser schickt es bei jeder Anfrage an diese Website mit. Hier für Sitzungen verwendet." },
    why: { en: "In the [[bff|BFF]] flow the session cookie carries only a random session ID, no token.", de: "Im [[bff|BFF]]-Ablauf trägt das Sitzungs-Cookie nur eine zufällige Sitzungs-ID, kein Token." },
  },
  token: {
    term: "Token",
    text: { en: "A digital pass: a string that stands for a sign-in or a permission. Whoever presents it is let in, which is why access tokens are short-lived and signed.", de: "Ein digitaler Ausweis: eine Zeichenkette, die für eine Anmeldung oder eine Berechtigung steht. Wer es vorzeigt, wird eingelassen; darum sind Access Tokens kurzlebig und signiert." },
  },
  rfc: {
    term: "RFC",
    full: "Request for Comments",
    text: { en: "The numbered documents in which the IETF publishes internet standards and best practices. OAuth 2.0 is RFC 6749, [[pkce|PKCE]] is RFC 7636, device code is RFC 8628.", de: "Die nummerierten Dokumente, in denen die IETF Internet-Standards und bewährte Praktiken veröffentlicht. OAuth 2.0 ist RFC 6749, [[pkce|PKCE]] ist RFC 7636, Device Code ist RFC 8628." },
  },
  msal: {
    term: "MSAL",
    full: "Microsoft Authentication Library",
    text: { en: "Microsoft's sign-in library for apps (JavaScript, .NET, Java, Python and more). It runs the OAuth flows, stores tokens and renews them.", de: "Die Anmelde-Bibliothek von Microsoft für Apps (JavaScript, .NET, Java, Python und mehr). Sie führt die OAuth-Abläufe aus, speichert Tokens und erneuert sie." },
  },
  sdk: {
    term: "SDK",
    full: "Software Development Kit",
    text: { en: "A ready-made library and tools from a vendor that make it easier to use its service from your own code.", de: "Eine fertige Bibliothek mit Werkzeugen eines Anbieters, die es erleichtert, seinen Dienst aus eigenem Code zu nutzen." },
  },
  guid: {
    term: "GUID",
    full: "Globally Unique Identifier",
    text: {
      en: "A long ID number that a program generates at random, written as 32 characters (digits and the letters a to f) in five groups, such as 8f2c6d1e-4b7a-4e0f-9c3d-2a5b7e1f6c90. There are so many possible values that two programs never produce the same one by chance, so no central list is needed. Microsoft says GUID; the standard name is UUID.",
      de: "Eine lange ID-Nummer, die ein Programm zufällig erzeugt, geschrieben als 32 Zeichen (Ziffern und die Buchstaben a bis f) in fünf Gruppen, etwa 8f2c6d1e-4b7a-4e0f-9c3d-2a5b7e1f6c90. Es gibt so viele mögliche Werte, dass zwei Programme nie zufällig dieselbe erzeugen; eine zentrale Liste braucht es deshalb nicht. Microsoft sagt GUID, der Standardname ist UUID.",
    },
    why: {
      en: "Entra gives every tenant, app, user, group and role such an ID. Names can change or repeat; the GUID stays the same, so tokens and configuration refer to the GUID. That is why the tenant ID appears in the sign-in address and client_id is a GUID.",
      de: "Entra gibt jedem Tenant, jeder App, jedem Benutzer, jeder Gruppe und jeder Rolle eine solche ID. Namen können sich ändern oder doppelt vorkommen, die GUID bleibt gleich; Tokens und Konfiguration verweisen deshalb auf die GUID. Darum steht die Tenant-ID in der Anmeldeadresse, und client_id ist eine GUID.",
    },
  },
  rsa: {
    term: "RSA",
    text: { en: "The best-known public-key method, named after Rivest, Shamir and Adleman. A private key signs, the matching public key checks.", de: "Das bekannteste Public-Key-Verfahren, benannt nach Rivest, Shamir und Adleman. Ein privater Schlüssel signiert, der passende öffentliche prüft." },
    why: { en: "Safe against today's computers, but not forever: a large quantum computer or new mathematics could break it. [[rs256|RS256]] explains what would change in these flows.", de: "Gegen heutige Computer sicher, aber nicht für immer: Ein grosser Quantencomputer oder neue Mathematik könnte es brechen. [[rs256|RS256]] erklärt, was sich an diesen Abläufen ändern würde." },
  },
  ps256: {
    term: "PS256",
    text: { en: "[[rsa|RSA]] signature over a [[sha256|SHA-256]] [[hash|hash]], using the newer PSS scheme instead of the older one in [[rs256|RS256]]. Microsoft documents it for client assertions, and this lab uses it there.", de: "[[rsa|RSA]]-Signatur über einen [[sha256|SHA-256]]-Hash, mit dem neueren PSS-Verfahren statt des älteren aus [[rs256|RS256]]. Microsoft dokumentiert sie für Client Assertions, und dieses Lab verwendet sie dort." },
  },
  ssh: {
    term: "SSH",
    full: "Secure Shell",
    text: { en: "An encrypted way to work on a remote computer through a terminal. There is no browser there; device code is one way to sign in anyway.", de: "Ein verschlüsselter Weg, über ein Terminal auf einem entfernten Rechner zu arbeiten. Dort gibt es keinen Browser; Device Code ist ein Weg, sich trotzdem anzumelden." },
  },
  ci: {
    term: "CI/CD",
    full: "Continuous Integration / Continuous Delivery",
    text: { en: "Automated pipelines that build, test and deploy code on every change, for example GitHub Actions.", de: "Automatische Abläufe (Pipelines), die Code bei jeder Änderung bauen, testen und ausliefern, etwa GitHub Actions." },
  },
  vm: {
    term: "VM",
    full: "Virtual Machine",
    text: { en: "A computer simulated in software, for example a server rented in the cloud.", de: "Ein in Software nachgebildeter Rechner, etwa ein in der Cloud gemieteter Server." },
  },
  csv: {
    term: "CSV",
    full: "Comma-Separated Values",
    text: { en: "A simple table format: one line per row, values separated by commas. Spreadsheets open it.", de: "Ein einfaches Tabellenformat: eine Zeile pro Datensatz, Werte durch Kommas getrennt. Tabellenprogramme öffnen es." },
  },
  iot: {
    term: "IoT",
    full: "Internet of Things",
    text: { en: "Networked devices without a keyboard or a usable browser: sensors, smart TVs, household appliances.", de: "Vernetzte Geräte ohne Tastatur oder brauchbaren Browser: Sensoren, Smart-TVs, Haushaltsgeräte." },
  },
  "azure-ad": {
    term: "Azure AD",
    text: { en: "The former name of Microsoft Entra ID (until 2023). Many error codes and documents still use it.", de: "Der frühere Name von Microsoft Entra ID (bis 2023). Viele Fehlercodes und Dokumente verwenden ihn noch." },
  },
  aws: {
    term: "AWS",
    full: "Amazon Web Services",
    text: { en: "Amazon's cloud platform, comparable to Microsoft Azure.", de: "Die Cloud-Plattform von Amazon, vergleichbar mit Microsoft Azure." },
  },
  // Protocols
  oauth: {
    term: "OAuth 2.0",
    text: { en: "A standard for delegating access: an app gets a token to call an [[api|API]] for a user, without ever seeing the user's password.", de: "Ein Standard zum Delegieren von Zugriff: Eine App bekommt ein Token, um für eine Benutzerin eine [[api|API]] aufzurufen, ohne je ihr Passwort zu sehen." },
  },
  oidc: {
    term: "OpenID Connect (OIDC)",
    text: { en: "A layer on top of OAuth 2.0 that adds sign-in: besides the access token, the app gets an ID token that says who the user is.", de: "Eine Schicht über OAuth 2.0, die die Anmeldung ergänzt: Neben dem Access Token erhält die App ein ID-Token, das sagt, wer die Benutzerin ist." },
  },
  scope: {
    term: { en: "Scope", de: "Scope" },
    text: { en: "A named permission an app asks for, such as Expenses.ReadWrite. openid, profile and offline_access are special scopes: sign-in, name, and a refresh token.", de: "Eine benannte Berechtigung, um die eine App bittet, etwa Expenses.ReadWrite. openid, profile und offline_access sind Spezial-Scopes: Anmeldung, Name und ein Refresh Token." },
  },
  "redirect-uri": {
    term: { en: "Redirect URI", de: "Redirect-URI" },
    text: { en: "The address Entra sends the browser back to after sign-in. It must be registered in advance and match exactly.", de: "Die Adresse, an die Entra den Browser nach der Anmeldung zurückschickt. Sie muss vorher registriert sein und exakt übereinstimmen." },
    why: { en: "Otherwise an attacker could have codes or tokens sent to their own site.", de: "Sonst könnte ein Angreifer Codes oder Tokens an seine eigene Seite schicken lassen." },
  },
  redirect: {
    term: { en: "Redirect", de: "Redirect" },
    text: { en: "An [[http|HTTP]] answer (302) that tells the browser to load another address. OAuth uses redirects to move the user between the app and the identity provider.", de: "Eine [[http|HTTP]]-Antwort (302), die den Browser anweist, eine andere Adresse zu laden. OAuth nutzt Redirects, um die Benutzerin zwischen App und Identity Provider hin und her zu schicken." },
  },
  pkce: {
    term: "PKCE",
    full: "Proof Key for Code Exchange",
    text: { en: "Pronounced \"pixie\". The app invents a random secret (code_verifier) and sends only its [[hash|hash]] (code_challenge) at the start. To redeem the code it must later show the secret itself. Entra hashes it and compares.", de: "Ausgesprochen \"Pixie\". Die App erfindet ein zufälliges Geheimnis (code_verifier) und schickt zu Beginn nur dessen [[hash|Hash]] (code_challenge). Um den Code einzulösen, muss sie später das Geheimnis selbst zeigen. Entra hasht es und vergleicht." },
    why: { en: "Someone who steals the code cannot use it: they never saw the secret, and the [[hash|hash]] cannot be turned back into it.", de: "Wer den Code stiehlt, kann ihn nicht nutzen: Er hat das Geheimnis nie gesehen, und aus dem [[hash|Hash]] lässt es sich nicht zurückrechnen." },
  },
  "code-verifier": {
    term: "code_verifier",
    text: { en: "The [[pkce|PKCE]] secret: 43 to 128 random characters the app creates and keeps to itself until it redeems the code.", de: "Das [[pkce|PKCE]]-Geheimnis: 43 bis 128 zufällige Zeichen, die die App erzeugt und für sich behält, bis sie den Code einlöst." },
  },
  "code-challenge": {
    term: "code_challenge",
    text: { en: "The [[sha256|SHA-256]] [[hash|hash]] of the code_verifier, base64url-encoded. It travels openly at the start; it reveals nothing about the secret.", de: "Der [[sha256|SHA-256]]-Hash des code_verifier, base64url-codiert. Er reist zu Beginn offen mit und verrät nichts über das Geheimnis." },
  },
  state: {
    term: "state",
    text: { en: "A random value the app sends with the request and expects back unchanged. If it does not match, the answer belongs to a request someone else started ([[csrf|CSRF]]).", de: "Ein Zufallswert, den die App mitschickt und unverändert zurückerwartet. Passt er nicht, gehört die Antwort zu einer Anfrage, die jemand anderes gestartet hat ([[csrf|CSRF]])." },
  },
  nonce: {
    term: "nonce",
    full: { en: "number used once", de: "number used once (nur einmal verwendete Zahl)" },
    text: { en: "A random value the app sends at sign-in and finds again inside the ID token. It ties that ID token to this one sign-in, so an old token cannot be replayed.", de: "Ein Zufallswert, den die App bei der Anmeldung mitschickt und im ID-Token wiederfindet. Er bindet das ID-Token an genau diese Anmeldung, damit kein altes Token wiederverwendet werden kann." },
  },
  sso: {
    term: { en: "Single sign-on (SSO)", de: "Single Sign-on (SSO)" },
    text: { en: "The sign-in session lives at Entra, as a [[cookie|cookie]] on login.microsoftonline.com. Every app that sends the user there gets them signed in without a new password prompt.", de: "Die Anmeldesitzung liegt bei Entra, als [[cookie|Cookie]] auf login.microsoftonline.com. Jede App, die die Benutzerin dorthin schickt, bekommt sie ohne neue Passwortabfrage angemeldet." },
  },
  mfa: {
    term: "MFA",
    full: { en: "Multi-factor authentication", de: "Mehrfaktor-Authentisierung" },
    text: { en: "A second proof besides the password, such as an authenticator app or a passkey on the phone.", de: "Ein zweiter Nachweis neben dem Passwort, etwa eine Authenticator-App oder ein Passkey auf dem Handy." },
  },
  "conditional-access": {
    term: "Conditional Access",
    text: { en: "Rules in Entra that decide at sign-in whether to allow, block or demand more, depending on user, app, device, location or risk.", de: "Regeln in Entra, die bei der Anmeldung entscheiden, ob erlaubt, blockiert oder mehr verlangt wird, abhängig von Benutzer, App, Gerät, Ort oder Risiko." },
  },
  consent: {
    term: { en: "Consent", de: "Consent (Einwilligung)" },
    text: { en: "The approval that an app may use a permission. Users can consent to harmless [[scope|scopes]] themselves; for the whole organization an admin consents.", de: "Die Zustimmung, dass eine App eine Berechtigung nutzen darf. Harmlose [[scope|Scopes]] können Benutzer selbst erlauben; für die ganze Organisation stimmt ein Admin zu." },
  },
  "enterprise-app": {
    term: { en: "Enterprise application", de: "Enterprise Application" },
    text: { en: "The app's instance inside one [[tenant|tenant]] (its service principal). Here admins assign users and groups, roles, and switch on \"assignment required\".", de: "Die Instanz der App in einem [[tenant|Tenant]] (ihr Service Principal). Hier weisen Admins Benutzer, Gruppen und Rollen zu und schalten \"Zuweisung erforderlich\" ein." },
  },
  "authorization-code": {
    term: { en: "Authorization code", de: "Authorization Code" },
    text: { en: "A one-time voucher that comes back through the browser after sign-in. On its own it is worthless; the app must redeem it at the token endpoint, with [[pkce|PKCE]].", de: "Ein Einmal-Gutschein, der nach der Anmeldung über den Browser zurückkommt. Für sich allein ist er wertlos; die App muss ihn am Token-Endpunkt einlösen, mit [[pkce|PKCE]]." },
    why: { en: "This way the actual tokens never travel through the browser's address bar.", de: "So reisen die eigentlichen Tokens nie durch die Adresszeile des Browsers." },
  },
  "token-endpoint": {
    term: { en: "Token endpoint", de: "Token-Endpunkt" },
    text: { en: "The [[url|URL]] (…/oauth2/v2.0/token) where apps exchange a code, a refresh token or their own credentials for tokens. Apps call it directly, not via the browser.", de: "Die [[url|URL]] (…/oauth2/v2.0/token), an der Apps einen Code, ein Refresh Token oder ihre eigenen Zugangsdaten gegen Tokens tauschen. Apps rufen sie direkt auf, nicht über den Browser." },
  },
  "front-channel": {
    term: { en: "Front channel", de: "Front Channel" },
    text: { en: "Messages that travel through the browser by redirect, inside [[url|URLs]]. They show up in browser history, logs and to browser extensions.", de: "Nachrichten, die per Redirect durch den Browser reisen, in [[url|URLs]]. Sie landen im Verlauf, in Logs und sind für Browser-Erweiterungen sichtbar." },
    why: { en: "So nothing valuable may travel here; that is why OAuth sends only a short-lived code.", de: "Darum darf hier nichts Wertvolles reisen; deshalb schickt OAuth nur einen kurzlebigen Code." },
  },
  "back-channel": {
    term: { en: "Back channel", de: "Back Channel" },
    text: { en: "A direct [[http|HTTPS]] request from one system to another, not via the browser's address bar.", de: "Eine direkte [[http|HTTPS]]-Anfrage von einem System zum anderen, nicht über die Adresszeile des Browsers." },
  },
  cors: {
    term: "CORS",
    full: "Cross-Origin Resource Sharing",
    text: { en: "The browser rule that decides whether JavaScript from one site may read answers from another site. Entra allows it for [[spa|SPA]] redirect URIs, so a SPA can call the token endpoint directly.", de: "Die Browser-Regel, die entscheidet, ob JavaScript einer Website Antworten einer anderen Website lesen darf. Entra erlaubt das für [[spa|SPA]]-Redirect-URIs, damit eine SPA den Token-Endpunkt direkt aufrufen kann." },
  },
  "session-storage": {
    term: "sessionStorage",
    text: { en: "A small store in the browser that belongs to one tab and one site. It is gone when the tab closes.", de: "Ein kleiner Speicher im Browser, der zu einem Tab und einer Website gehört. Er ist weg, sobald der Tab geschlossen wird." },
  },
  // Tokens
  "id-token": {
    term: { en: "ID token", de: "ID-Token" },
    text: { en: "Tells the app who signed in. It is meant for the app (aud = the app's client ID) and must never be sent to an [[api|API]].", de: "Sagt der App, wer sich angemeldet hat. Es ist für die App bestimmt (aud = Client-ID der App) und darf nie an eine [[api|API]] geschickt werden." },
  },
  "access-token": {
    term: { en: "Access token", de: "Access Token" },
    text: { en: "The key card for an [[api|API]]. It is meant for the API (aud = the API), and the app just passes it along in the Authorization header.", de: "Die Zutrittskarte für eine [[api|API]]. Es ist für die API bestimmt (aud = die API); die App reicht es nur im Authorization-Header weiter." },
  },
  "refresh-token": {
    term: { en: "Refresh token", de: "Refresh Token" },
    text: { en: "Lets the app get new access tokens later without asking the user again. Encrypted by Microsoft and unreadable for the app.", de: "Erlaubt der App, später neue Access Tokens zu holen, ohne die Benutzerin erneut zu fragen. Von Microsoft verschlüsselt und für die App unlesbar." },
  },
  jwt: {
    term: "JWT",
    full: "JSON Web Token",
    text: { en: "A token in three parts, header.payload.signature, each base64url-encoded. Anyone can decode and read the first two; only the issuer can create a valid signature.", de: "Ein Token aus drei Teilen, header.payload.signature, jeder base64url-codiert. Die ersten zwei kann jeder decodieren und lesen; eine gültige Signatur kann nur der Aussteller erzeugen." },
    why: { en: "The receiver can check it on its own, without asking the issuer each time.", de: "Der Empfänger kann es selbst prüfen, ohne jedes Mal beim Aussteller nachzufragen." },
  },
  claim: {
    term: "Claim",
    text: { en: "A single statement inside a token, such as \"oid\": the user's ID, or \"exp\": when it expires.", de: "Eine einzelne Aussage in einem Token, etwa \"oid\": die ID der Benutzerin, oder \"exp\": wann es abläuft." },
  },
  issuer: {
    term: { en: "Issuer", de: "Issuer (Aussteller)" },
    text: { en: "Who created and signed a token. The [[claim|claim]] iss names it; receivers only accept issuers they trust.", de: "Wer ein Token erstellt und signiert hat. Der [[claim|Claim]] iss nennt ihn; Empfänger akzeptieren nur Aussteller, denen sie vertrauen." },
  },
  audience: {
    term: { en: "Audience", de: "Audience (Empfänger)" },
    text: { en: "Who a token is meant for. The [[claim|claim]] aud names it; a receiver must reject tokens addressed to someone else.", de: "Für wen ein Token bestimmt ist. Der [[claim|Claim]] aud nennt ihn; ein Empfänger muss Tokens für jemand anderen ablehnen." },
  },
  bearer: {
    term: { en: "Bearer token", de: "Bearer Token" },
    text: { en: "\"Bearer\" means: whoever holds the token can use it, like cash. It is sent as Authorization: Bearer <token>.", de: "\"Bearer\" heisst: Wer das Token hat, kann es benutzen, wie Bargeld. Es wird als Authorization: Bearer <token> mitgeschickt." },
    why: { en: "That is why tokens are short-lived and must stay out of logs and [[url|URLs]]. Sender-constrained tokens go further: the token is bound to a key the client holds, so a stolen copy is useless without it. The standards are DPoP ([[rfc|RFC]] 9449) and mutual-TLS-bound tokens ([[rfc|RFC]] 8705); Entra has its own variant (Token Protection), and these flows use plain bearer tokens.", de: "Darum leben Tokens kurz und gehören nie in Logs oder [[url|URLs]]. Sender-gebundene Tokens gehen weiter: Das Token ist an einen Schlüssel des Clients gebunden, eine gestohlene Kopie nützt ohne ihn nichts. Die Standards sind DPoP ([[rfc|RFC]] 9449) und an Mutual TLS gebundene Tokens ([[rfc|RFC]] 8705); Entra hat eine eigene Variante (Token Protection), und diese Abläufe verwenden gewöhnliche Bearer Tokens." },
  },
  "sign-out": {
    term: { en: "Sign-out", de: "Abmeldung" },
    text: { en: "Signing out of one app ends only that app's session. To end the session at Entra too, the app sends the browser to Entra's logout endpoint (RP-initiated logout); Entra can then tell the other apps of that session through their front-channel logout address, which is where the sid [[claim|claim]] helps them find it.", de: "Sich bei einer App abzumelden, beendet nur deren Sitzung. Um auch die Sitzung bei Entra zu beenden, schickt die App den Browser zum Logout-Endpunkt von Entra (RP-initiated Logout); Entra kann dann die anderen Apps dieser Sitzung über ihre Front-Channel-Logout-Adresse benachrichtigen, und der [[claim|Claim]] sid hilft ihnen, die Sitzung zu finden." },
    why: { en: "Deleting the app's own tokens is not enough: Entra's session cookie would sign the person straight back in.", de: "Die eigenen Tokens zu löschen reicht nicht: Das Sitzungs-Cookie von Entra würde die Person sofort wieder anmelden." },
  },
  "app-role": {
    term: { en: "App role", de: "App-Rolle" },
    text: { en: "A role an [[api|API]] defines, for example Expenses.Approver for people or Expenses.Export for apps. Admins assign it to users, groups or apps, and it arrives in the token's roles [[claim|claim]].", de: "Eine Rolle, die eine [[api|API]] definiert, etwa Expenses.Approver für Personen oder Expenses.Export für Apps. Admins weisen sie Benutzern, Gruppen oder Apps zu, und sie erscheint im [[claim|Claim]] roles des Tokens." },
  },
  "authn-authz": {
    term: { en: "Authentication vs. authorization", de: "Authentisierung vs. Autorisierung" },
    text: { en: "Authentication answers \"who are you?\" (the token is valid and names Mia). Authorization answers \"what may you do?\" (Mia has the role).", de: "Authentisierung beantwortet \"Wer bist du?\" (das Token ist gültig und nennt Mia). Autorisierung beantwortet \"Was darfst du?\" (Mia hat die Rolle)." },
  },
  validation: {
    term: { en: "Token validation", de: "Token-Validierung" },
    text: { en: "The checks before a receiver trusts a token: signature, issuer, audience, lifetime and permissions.", de: "Die Prüfungen, bevor ein Empfänger einem Token vertraut: Signatur, Aussteller, Empfänger, Gültigkeit und Berechtigungen." },
  },
  // Cryptography
  hash: {
    term: { en: "Hash (fingerprint)", de: "Hash (Fingerabdruck)" },
    text: {
      en: "A short, fixed-length value computed from any data by a function such as [[sha256|SHA-256]]. This lab calls it a fingerprint: like a fingerprint identifies a person without revealing anything else about them, a hash identifies data without revealing the data. The same input always gives the same hash; change one character and the hash is completely different; and there is no way back from the hash to the input.",
      de: "Ein kurzer Wert fester Länge, den eine Funktion wie [[sha256|SHA-256]] aus beliebigen Daten berechnet. Dieses Lab nennt ihn Fingerabdruck: So wie ein Fingerabdruck eine Person erkennbar macht, ohne sonst etwas über sie zu verraten, macht ein Hash Daten erkennbar, ohne die Daten zu verraten. Gleiche Eingabe ergibt immer denselben Hash; ein einziges geändertes Zeichen ergibt einen völlig anderen; und vom Hash führt kein Weg zurück zur Eingabe.",
    },
    why: {
      en: "You can show the fingerprint openly and later prove that you know the original: whoever has it can compute the same fingerprint. [[pkce|PKCE]] uses exactly this; certificate thumbprints (x5t#S256) are fingerprints of certificates.",
      de: "Man kann den Fingerabdruck offen zeigen und später beweisen, dass man das Original kennt: Wer es hat, kann denselben Fingerabdruck berechnen. Genau das nutzt [[pkce|PKCE]]; Zertifikats-Thumbprints (x5t#S256) sind Fingerabdrücke von Zertifikaten.",
    },
  },
  sha256: {
    term: "SHA-256",
    full: "Secure Hash Algorithm, 256 bits",
    text: { en: "The standard [[hash|hash]] function today. It turns any input into 256 bits (32 bytes). Nobody can find an input for a given hash, which is what [[pkce|PKCE]] relies on, nor two inputs with the same hash.", de: "Die heute übliche [[hash|Hash]]-Funktion. Sie macht aus beliebigen Daten 256 Bit (32 Byte). Niemand kann zu einem gegebenen Hash eine Eingabe finden, darauf stützt sich [[pkce|PKCE]], und auch keine zwei Eingaben mit gleichem Hash." },
    why: { en: "Quantum computers do not meaningfully weaken hash functions like SHA-256: at worst they halve the security level, and 128 bits stay far out of reach. PKCE needs no replacement.", de: "Quantencomputer schwächen Hashfunktionen wie SHA-256 nicht wesentlich: Im schlimmsten Fall halbieren sie die Sicherheit, und 128 Bit bleiben weit ausser Reichweite. PKCE braucht keinen Ersatz." },
  },
  base64url: {
    term: "base64url",
    text: { en: "A way to write bytes as text using only letters, digits, - and _, so they fit safely into [[url|URLs]] and tokens. It is an encoding, not encryption: anyone can decode it.", de: "Eine Art, Bytes als Text zu schreiben, nur mit Buchstaben, Ziffern, - und _, damit sie sicher in [[url|URLs]] und Tokens passen. Das ist eine Codierung, keine Verschlüsselung: Jeder kann sie decodieren." },
  },
  signature: {
    term: { en: "Digital signature", de: "Digitale Signatur" },
    text: { en: "A value computed with a private key over the data. Anyone with the matching public key can check that the data comes from the key's owner and was not changed.", de: "Ein Wert, der mit einem privaten Schlüssel über die Daten berechnet wird. Wer den passenden öffentlichen Schlüssel hat, kann prüfen, dass die Daten vom Schlüsselbesitzer stammen und nicht verändert wurden." },
    why: {
      en: "A signature proves something only while nobody else can compute the private key. A token recorded today cannot be forged later, because it has expired by then. The keys are a different matter: signing keys, the certificates behind client assertions and the certificates that secure the download of the [[jwks|JWKS]] live for months or years. On the day a signature method is broken, every key of that kind that has not been replaced can be forged. That is why issuers have to switch before that day, not after it.",
      de: "Eine Signatur beweist nur so lange etwas, wie niemand sonst den privaten Schlüssel berechnen kann. Ein heute aufgezeichnetes Token lässt sich später nicht fälschen, weil es dann abgelaufen ist. Bei den Schlüsseln ist es anders: Signaturschlüssel, die Zertifikate hinter Client Assertions und die Zertifikate, die das Herunterladen der [[jwks|JWKS]] absichern, leben Monate oder Jahre. An dem Tag, an dem ein Signaturverfahren gebrochen wird, lässt sich jeder Schlüssel dieser Art fälschen, der nicht ersetzt wurde. Darum müssen Aussteller vor diesem Tag umstellen, nicht danach.",
    },
  },
  "key-pair": {
    term: { en: "Key pair (public/private key)", de: "Schlüsselpaar (öffentlich/privat)" },
    text: { en: "Two keys that belong together. The private key signs and stays secret; the public key checks signatures and may be published.", de: "Zwei Schlüssel, die zusammengehören. Der private signiert und bleibt geheim; der öffentliche prüft Signaturen und darf veröffentlicht werden." },
  },
  rs256: {
    term: "RS256",
    text: { en: "The signature method in the token header: [[rsa|RSA]] signature over a [[sha256|SHA-256]] [[hash|hash]].", de: "Das Signaturverfahren im Token-Header: [[rsa|RSA]]-Signatur über einen [[sha256|SHA-256]]-Hash." },
    why: {
      en: "When this lab was written (December 2026), Entra ID and GitHub signed tokens with RS256 and 2048-bit RSA keys. RSA and elliptic-curve methods rest on mathematical problems that are hard today. A large quantum computer would make them easy, and new mathematics, increasingly found with the help of AI, can weaken them too. Nobody knows when; standards bodies are shortening the time these methods remain approved. Replacements that rest on different mathematics are standardised for [[jwt|JWTs]] (such as ML-DSA). When an issuer switches, the alg value and the keys in its [[jwks|JWKS]] change and tokens get a few kilobytes longer. The flows stay the same.",
      de: "Als dieses Lab geschrieben wurde (Dezember 2026), signierten Entra ID und GitHub Tokens mit RS256 und 2048-Bit-RSA-Schlüsseln. RSA und Verfahren mit elliptischen Kurven beruhen auf mathematischen Problemen, die heute schwer sind. Ein grosser Quantencomputer würde sie leicht machen, und auch neue Mathematik, zunehmend mit Hilfe von KI gefunden, kann sie schwächen. Niemand weiss, wann; Normungsgremien verkürzen die Zeit, in der diese Verfahren zugelassen bleiben. Ersatzverfahren, die auf anderer Mathematik beruhen, sind für [[jwt|JWTs]] standardisiert (etwa ML-DSA). Stellt ein Aussteller um, ändern sich der Wert von alg und die Schlüssel in seiner [[jwks|JWKS]], und Tokens werden einige Kilobyte länger. Die Abläufe bleiben gleich.",
    },
  },
  jwks: {
    term: "JWKS",
    full: "JSON Web Key Set",
    text: { en: "The list of an issuer's public keys, published at a fixed [[url|URL]]. Receivers fetch it once and use it to check every token's signature.", de: "Die Liste der öffentlichen Schlüssel eines Ausstellers, veröffentlicht unter einer festen [[url|URL]]. Empfänger holen sie einmal und prüfen damit die Signatur jedes Tokens." },
  },
  "key-rotation": {
    term: { en: "Key rotation", de: "Schlüsselrotation" },
    text: { en: "Issuers replace their signing keys from time to time. When a receiver sees an unknown kid, it fetches the [[jwks|JWKS]] again.", de: "Aussteller tauschen ihre Signaturschlüssel von Zeit zu Zeit aus. Sieht ein Empfänger einen unbekannten kid, holt er die [[jwks|JWKS]] neu." },
  },
  tls: {
    term: "TLS",
    full: "Transport Layer Security",
    text: { en: "The encryption behind https://. It protects every message on its way between two systems.", de: "Die Verschlüsselung hinter https://. Sie schützt jede Nachricht auf dem Weg zwischen zwei Systemen." },
    why: {
      en: "The key exchange in TLS is the most exposed part. It usually relies on elliptic curves, and someone can record encrypted traffic today and decrypt it once that method is broken, by a quantum computer or by new mathematics. That matters for secrets that stay valid for a long time, such as client secrets and passwords, and not for tokens that expire within the hour. A key exchange that adds a quantum-safe method is standardised and already widely used on the web; servers adopt it at different speeds. Nothing in these flows changes when a server switches.",
      de: "Der Schlüsselaustausch in TLS ist der am stärksten gefährdete Teil. Er beruht meist auf elliptischen Kurven, und jemand kann verschlüsselten Verkehr heute aufzeichnen und entschlüsseln, sobald dieses Verfahren gebrochen ist, durch einen Quantencomputer oder durch neue Mathematik. Das betrifft Geheimnisse, die lange gültig bleiben, etwa Client Secrets und Passwörter, nicht Tokens, die innert einer Stunde ablaufen. Ein Schlüsselaustausch, der ein quantensicheres Verfahren ergänzt, ist standardisiert und im Web bereits verbreitet; Server stellen unterschiedlich schnell um. An diesen Abläufen ändert sich nichts, wenn ein Server umstellt.",
    },
  },
  // HTTP and errors
  aadsts: {
    term: { en: "AADSTS error codes", de: "AADSTS-Fehlercodes" },
    text: { en: "Entra's numbered error messages, such as AADSTS50011. \"AADSTS\" stands for the old name [[azure-ad|Azure AD]] Security Token Service; the number names one exact reason. Searching it in Microsoft's docs explains the cause.", de: "Die nummerierten Fehlermeldungen von Entra, etwa AADSTS50011. \"AADSTS\" steht für den alten Namen [[azure-ad|Azure AD]] Security Token Service; die Nummer nennt genau einen Grund. Eine Suche in Microsofts Doku erklärt die Ursache." },
  },
  "http-401-403": {
    term: "401 vs. 403",
    text: { en: "[[http|HTTP]] status codes. 401 Unauthorized: \"I don't know who you are\" (token missing, invalid, expired). 403 Forbidden: \"I know who you are, and you may not\" (a role or [[scope|scope]] is missing; [[rfc|RFC]] 6750 calls the scope case insufficient_scope).", de: "[[http|HTTP]]-Statuscodes. 401 Unauthorized: \"Ich weiss nicht, wer du bist\" (Token fehlt, ungültig, abgelaufen). 403 Forbidden: \"Ich weiss, wer du bist, und du darfst nicht\" (eine Rolle oder ein [[scope|Scope]] fehlt; beim Scope nennt [[rfc|RFC]] 6750 das insufficient_scope)." },
  },
  csrf: {
    term: "CSRF",
    full: "Cross-Site Request Forgery",
    text: { en: "An attack where another site makes the user's browser send a request the user did not intend, using the user's session.", de: "Ein Angriff, bei dem eine fremde Website den Browser der Benutzerin eine ungewollte Anfrage schicken lässt, mit ihrer Sitzung." },
  },
  xss: {
    term: "XSS",
    full: "Cross-Site Scripting",
    text: { en: "Malicious JavaScript that runs inside a web app, for example through an injected comment or a compromised library. It can read everything the app's JavaScript can read.", de: "Bösartiges JavaScript, das innerhalb einer Web-App läuft, etwa über einen eingeschleusten Kommentar oder eine kompromittierte Bibliothek. Es kann alles lesen, was das JavaScript der App lesen kann." },
  },
};

// Accepts both shapes: { term, full?, text, why? } and the older [term, text].
export function normalizeEntry(entry) {
  if (!entry) return null;
  if (Array.isArray(entry)) return { term: entry[0], text: entry[1] };
  return entry;
}

// Flows may bring their own terms; shared terms win on a clash.
export const glossaryEntry = (id, extra = {}) => normalizeEntry(GLOSSARY[id] || extra?.[id]);
