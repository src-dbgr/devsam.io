import { createSigningKey, signJwt, thumbprintSha1, randomString } from "../engine/crypto";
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
  iss: { en: "The Exporter's own client ID: the app vouches for itself.", de: "Die eigene Client-ID des Exporters: Die App bürgt für sich selbst." },
  sub: { en: "Also the client ID. In a client assertion, issuer and subject are both the app that signs it.", de: "Ebenfalls die Client-ID. In einer Client Assertion sind Aussteller und Subjekt beide die App, die sie signiert." },
  aud: { en: "Entra's token [[endpoint|endpoint]] for this [[tenant|tenant]]. The assertion is useless anywhere else.", de: "Der Token-Endpunkt von Entra für diesen [[tenant|Tenant]]. Anderswo ist die Assertion wertlos." },
  exp: { en: "Ten minutes here; a few minutes is typical. A captured assertion expires before it is worth much.", de: "Hier zehn Minuten; üblich sind wenige Minuten. Eine abgefangene Assertion läuft ab, bevor sie viel nützt." },
  jti: { en: "A fresh unique ID for every assertion. The standard ([[rfc|RFC]] 7523) lets the server reject an ID it has already seen; the short lifetime limits reuse in any case.", de: "Eine neue, eindeutige ID für jede Assertion. Der Standard ([[rfc|RFC]] 7523) erlaubt dem Server, eine schon gesehene ID abzulehnen; die kurze Lebensdauer begrenzt die Wiederverwendung so oder so." },
};
const appTokenNotes = (azpacr) => ({
  aud: { en: "The Expenses API's client ID, as in a user token.", de: "Die Client-ID der Expenses API, wie bei einem Benutzer-Token." },
  azp: { en: "The Expenses Exporter's client ID: the app that asked for the token, for itself.", de: "Die Client-ID des Expenses Exporters: die App, die das Token angefordert hat, für sich selbst." },
  azpacr: azpacr === "2"
    ? { en: "2: the app proved itself with a certificate (a signed assertion).", de: "2: Die App hat sich mit einem Zertifikat ausgewiesen (einer signierten Assertion)." }
    : { en: "1: the app proved itself with a client secret.", de: "1: Die App hat sich mit einem Client Secret ausgewiesen." },
  oid: { en: "Object ID of the Exporter's service principal: the app's identity in this [[tenant|tenant]]. There is no user.", de: "Object-ID des Service Principals des Exporters: die Identität der App in diesem [[tenant|Tenant]]. Es gibt keine Person." },
  sub: { en: "Same as oid: in an app-only token the subject is the app itself.", de: "Gleich wie oid: In einem App-only-Token ist das Subjekt die App selbst." },
  roles: { en: "Expenses.Export, granted to the app by admin [[consent|consent]]. In an app-only token this is the only source of rights.", de: "Expenses.Export, der App per Admin [[consent|Consent]] gewährt. In einem App-only-Token ist das die einzige Quelle von Rechten." },
  idtyp: { en: "app: a token for a program, not a person. Optional: Entra only adds it when the [[api|API]] asks for this [[claim|claim]] in its token configuration.", de: "app: ein Token für ein Programm, nicht für eine Person. Optional: Entra fügt ihn nur hinzu, wenn die [[api|API]] diesen [[claim|Claim]] in ihrer Token-Konfiguration verlangt." },
});
const TOKEN_LABEL = { en: "Access token (app-only)", de: "Access Token (App-only)" };
const FOR_API = { en: "for the Expenses API", de: "für die Expenses API" };

const flow = {
  id: "client-credentials",
  title: "Client Credentials",
  subtitle: { en: "Service to service, no user", de: "Dienst zu Dienst, ohne Benutzer" },
  tagline: { en: "A nightly job proves who it is and gets a token for itself. No person signs in.", de: "Ein Nachtjob weist sich aus und bekommt ein Token für sich selbst. Keine Person meldet sich an." },
  status: { en: "Recommended", de: "Empfohlen" },

  options: [
    {
      id: "credential",
      label: { en: "How the job proves itself", de: "Wie sich der Job ausweist" },
      choices: [
        { value: "cert", label: { en: "Certificate: signed assertion", de: "Zertifikat: signierte Assertion" } },
        { value: "secret", label: { en: "Client secret", de: "Client Secret" } },
      ],
      default: "cert",
      help: {
        en: "With a [[certificate]] the job sends only a [[signature]]; its [[key-pair|private key]] stays home. A [[client-secret|client secret]] is a password that travels with every request.",
        de: "Mit einem [[certificate|Zertifikat]] schickt der Job nur eine [[signature|Signatur]]; sein [[key-pair|privater Schlüssel]] bleibt zu Hause. Ein [[client-secret|Client Secret]] ist ein Passwort, das bei jeder Anfrage mitreist.",
      },
    },
    {
      id: "failure",
      label: { en: "Error case", de: "Fehlerfall" },
      choices: [
        { value: "off", label: { en: "None", de: "Keiner" } },
        { value: "on", label: { en: "Wrong credential", de: "Falscher Nachweis" } },
      ],
      default: "off",
      help: {
        en: "Certificate: the job signs with a renewed key that nobody registered. Secret: the job still sends an old secret.",
        de: "Zertifikat: Der Job signiert mit einem erneuerten Schlüssel, den niemand registriert hat. Secret: Der Job schickt noch ein altes Secret.",
      },
    },
  ],

  parties: () => ["daemon", "entra", "api"],

  layout: {
    daemon: { x: 190, y: 290 },
    entra: { x: 770, y: 120 },
    api: { x: 770, y: 440 },
  },

  intro: {
    what: {
      en: "Service to service, with nobody signed in. The Expenses Exporter, a nightly job (a [[daemon]]), proves its own identity to Entra ID with a [[certificate]] or a [[client-secret|client secret]] and gets a token for itself. What it may do was decided beforehand by an admin.",
      de: "Dienst zu Dienst, ohne angemeldete Person. Der Expenses Exporter, ein Nachtjob (ein [[daemon|Daemon]]), weist sich bei Entra ID selbst aus, mit einem [[certificate|Zertifikat]] oder einem [[client-secret|Client Secret]], und bekommt ein Token für sich. Was er darf, hat vorher ein Admin festgelegt.",
    },
    when: {
      en: "Batch jobs, integrations, background services and microservices that act on their own behalf, not for a person.",
      de: "Batch-Jobs, Integrationen, Hintergrunddienste und Microservices, die in eigenem Namen handeln, nicht für eine Person.",
    },
    today: {
      en: "Nightly exports and syncs, services that call [[microsoft-graph|Microsoft Graph]] with [[application-permission|application permissions]], calls between microservices. Inside Azure usually through a [[managed-identity|managed identity]] (see below).",
      de: "Nächtliche Exporte und Abgleiche, Dienste, die [[microsoft-graph|Microsoft Graph]] mit [[application-permission|Application Permissions]] aufrufen, Aufrufe zwischen Microservices. In Azure meist über eine [[managed-identity|Managed Identity]] (siehe unten).",
    },
    crypto: {
      en: "With a certificate, the job signs a short-lived [[jwt|JWT]], the [[client-assertion|client assertion]], with its private key ([[rs256|RS256]] here; Microsoft recommends [[ps256|PS256]], another [[rsa|RSA]] signature, together with a [[sha256|SHA-256]] thumbprint). Entra checks it against the public certificate registered for the app. With a secret, the secret itself travels in the request, protected only by [[tls|TLS]]. Entra's access token is a JWT signed with RS256.",
      de: "Mit Zertifikat signiert der Job ein kurzlebiges [[jwt|JWT]], die [[client-assertion|Client Assertion]], mit seinem privaten Schlüssel (hier [[rs256|RS256]]; Microsoft empfiehlt [[ps256|PS256]], eine andere [[rsa|RSA]]-Signatur, zusammen mit einem [[sha256|SHA-256]]-Thumbprint). Entra prüft sie gegen das öffentliche Zertifikat, das für die App registriert ist. Mit Secret reist das Secret selbst in der Anfrage mit, geschützt nur durch [[tls|TLS]]. Das Access Token von Entra ist ein JWT, signiert mit RS256.",
    },
    libraries: {
      en: "[[msal|MSAL]] confidential client (@azure/msal-node, MSAL.NET, MSAL Java, MSAL Python); Azure Identity (ClientCertificateCredential, ManagedIdentityCredential). Vendor-neutral: any OAuth client that supports private_key_jwt.",
      de: "[[msal|MSAL]] Confidential Client (@azure/msal-node, MSAL.NET, MSAL Java, MSAL Python); Azure Identity (ClientCertificateCredential, ManagedIdentityCredential). Herstellerneutral: jeder OAuth-Client, der private_key_jwt unterstützt.",
    },
    box: {
      title: { en: "Variant: managed identity", de: "Variante: Managed Identity" },
      text: {
        en: "If the job runs in Azure (App Service, Functions, Container Apps, a [[vm|VM]]), it needs no secret or certificate of its own. It asks the platform's local identity [[endpoint|endpoint]] for a token, and Azure creates, stores and rotates the key behind it. Nothing to leak from a config file, nothing to renew by hand.",
        de: "Läuft der Job in Azure (App Service, Functions, Container Apps, eine [[vm|VM]]), braucht er weder Secret noch Zertifikat. Er holt das Token beim lokalen Identitäts-Endpunkt der Plattform, und Azure erzeugt, verwahrt und erneuert den Schlüssel dahinter. Nichts, was aus einer Konfigurationsdatei entweichen kann, nichts, was man von Hand erneuern muss.",
      },
    },
  },

  setup: [
    ["Expenses API", {
      en: "[[app-registration|App registration]] as in the Authorization Code flow. Defines a second [[app-role|app role]], Expenses.Export, that only apps (not people) can be given.",
      de: "[[app-registration|App-Registrierung]] wie im Authorization-Code-Flow. Definiert eine zweite [[app-role|App-Rolle]], Expenses.Export, die nur Apps (nicht Personen) bekommen können.",
    }],
    ["Expenses Exporter", {
      en: `App registration for the nightly job, [[client-id|client ID]] ${EXPORTER.clientId.slice(0, 4)}…. Only the public part of its [[certificate]] is uploaded; the private key stays with the job. A [[client-secret|client secret]] is the weaker alternative.`,
      de: `App-Registrierung für den Nachtjob, [[client-id|Client-ID]] ${EXPORTER.clientId.slice(0, 4)}…. Hochgeladen wird nur der öffentliche Teil des [[certificate|Zertifikats]]; der private Schlüssel bleibt beim Job. Ein [[client-secret|Client Secret]] ist die schwächere Alternative.`,
    }],
    [{ en: "[[api|API]] permission", de: "[[api|API]]-Berechtigung" }, {
      en: "Expenses Exporter → Expenses API → [[application-permission|application permission]] Expenses.Export, with [[admin-consent|admin consent]]. Without [[consent|consent]] the token would carry no roles.",
      de: "Expenses Exporter → Expenses API → [[application-permission|Application Permission]] Expenses.Export, mit [[admin-consent|Admin Consent]]. Ohne [[consent|Consent]] hätte das Token keine Rollen.",
    }],
  ],

  phases: [
    {
      id: "prove",
      title: { en: "Prepare proof", de: "Nachweis vorbereiten" },
      checkpoint: {
        have: { en: "The job has its proof of identity ready. Nothing has left the machine yet.", de: "Der Job hat seinen Identitätsnachweis bereit. Noch hat nichts die Maschine verlassen." },
        secured: [{
          en: "With a certificate, the private key never leaves the job: it sends a [[signature]], not the key. A secret, by contrast, is about to travel as it is.",
          de: "Mit Zertifikat verlässt der private Schlüssel den Job nie: Er schickt eine [[signature|Signatur]], nicht den Schlüssel. Ein Secret dagegen reist gleich so mit, wie es ist.",
        }],
        missing: { en: "Entra has not seen anything; the job has no token.", de: "Entra hat noch nichts gesehen; der Job hat kein Token." },
      },
    },
    {
      id: "tokens",
      title: { en: "Get a token", de: "Token holen" },
      checkpoint: {
        have: { en: "The job holds an access token for the Expenses API, issued to the app itself.", de: "Der Job hält ein Access Token für die Expenses API, ausgestellt auf die App selbst." },
        secured: [
          { en: "Only the holder of the registered credential gets tokens.", de: "Nur wer den registrierten Nachweis besitzt, bekommt Tokens." },
          { en: "The token carries exactly the app permissions an admin consented to, no more.", de: "Das Token enthält genau die App-Berechtigungen, denen ein Admin zugestimmt hat, nicht mehr." },
        ],
        missing: { en: "The [[api|API]] has not seen the token yet.", de: "Die [[api|API]] hat das Token noch nicht gesehen." },
      },
    },
    {
      id: "refused",
      title: { en: "Refused", de: "Abgelehnt" },
      checkpoint: {
        have: { en: "No token. The job stops here, and so does the export.", de: "Kein Token. Der Job bricht hier ab, und mit ihm der Export." },
        secured: [{ en: "Without a valid credential, Entra issues nothing: not to a misconfigured job, and not to an impostor.", de: "Ohne gültigen Nachweis stellt Entra nichts aus: weder einem falsch konfigurierten Job noch einem Betrüger." }],
        missing: "",
      },
    },
    {
      id: "call",
      title: { en: "Call the [[api|API]]", de: "[[api|API]] aufrufen" },
      checkpoint: {
        have: { en: "The [[api|API]] holds a token it has checked.", de: "Die [[api|API]] hält ein Token, das sie geprüft hat." },
        secured: [{ en: "The token is genuine, unchanged, unexpired and issued for this [[api|API]].", de: "Das Token ist echt, unverändert, nicht abgelaufen und für diese [[api|API]] ausgestellt." }],
        missing: { en: "The [[api|API]] still has to tell a program from a person, and decide.", de: "Die [[api|API]] muss noch ein Programm von einer Person unterscheiden und entscheiden." },
      },
    },
    {
      id: "decide",
      title: { en: "Decide", de: "Entscheiden" },
      checkpoint: {
        have: { en: "A decision based on an app role that an admin granted to the app.", de: "Ein Entscheid aufgrund einer App-Rolle, die ein Admin der App gewährt hat." },
        secured: [
          { en: "The [[api|API]] tells app tokens from user tokens.", de: "Die [[api|API]] unterscheidet App-Tokens von Benutzer-Tokens." },
          { en: "Only the Exporter may export.", de: "Nur der Exporter darf exportieren." },
        ],
        missing: "",
      },
    },
  ],

  checklist: [
    { id: "nokey", label: { en: "The credential itself never crosses the wire", de: "Der Nachweis selbst geht nie über die Leitung" } },
    { id: "replay", label: { en: "A captured proof expires in minutes and only works at Entra", de: "Ein abgefangener Nachweis läuft in Minuten ab und gilt nur bei Entra" } },
    { id: "client", label: { en: "Only the holder of the credential gets tokens", de: "Nur wer den Nachweis besitzt, bekommt Tokens" } },
    { id: "consent", label: { en: "Rights come only from admin consent", de: "Rechte gibt es nur per Admin Consent" } },
    { id: "valid", label: { en: "The API only accepts genuine tokens meant for it", de: "Die API akzeptiert nur echte Tokens, die für sie bestimmt sind" } },
    { id: "apponly", label: { en: "The API tells app tokens from user tokens", de: "Die API unterscheidet App- von Benutzer-Tokens" } },
    { id: "role", label: { en: "Only the Exporter may export", de: "Nur der Exporter darf exportieren" } },
  ],

  summary: {
    achieved: {
      en: "The Expenses Exporter got a token for itself, without any user. The [[api|API]] knows: this is the Exporter, not a person, and it may export.",
      de: "Der Expenses Exporter hat ein Token für sich bekommen, ohne jede Person. Die [[api|API]] weiss: Das ist der Exporter, kein Mensch, und er darf exportieren.",
    },
    protects: [
      { en: "Impostor apps: only the holder of the private key (or secret) gets tokens", de: "Fremde Apps, die sich als Exporter ausgeben: Nur wer den privaten Schlüssel (oder das Secret) hat, bekommt Tokens" },
      { en: "Captured assertions used elsewhere or later ([[audience|aud]], short lifetime), with a certificate", de: "Abgefangene Assertions, anderswo oder später verwendet ([[audience|aud]], kurze Lebensdauer), mit Zertifikat" },
      { en: "Apps granting themselves rights: [[application-permission|application permissions]] need [[admin-consent|admin consent]]", de: "Apps, die sich selbst Rechte geben: [[application-permission|Application Permissions]] brauchen [[admin-consent|Admin Consent]]" },
      { en: "User tokens passed off as app tokens (roles without scp, idtyp)", de: "Benutzer-Tokens, die als App-Tokens ausgegeben werden (roles ohne scp, idtyp)" },
    ],
    doesNot: {
      en: "A stolen certificate or secret works for whoever holds it, with everything the app may do, until it is revoked. Workload identity federation and [[managed-identity|managed identities]] remove the stored credential altogether.",
      de: "Ein gestohlenes Zertifikat oder Secret funktioniert für jeden, der es hat, mit allem, was die App darf, bis es widerrufen ist. Workload Identity Federation und [[managed-identity|Managed Identities]] schaffen den gespeicherten Nachweis ganz ab.",
    },
  },

  glossary: {
    "client-credentials": {
      term: { en: "Client credentials grant", de: "Client Credentials Grant" },
      text: { en: "The OAuth flow without a user: an app proves who it is and gets a token for itself (grant_type=client_credentials).", de: "Der OAuth-Flow ohne Benutzer: Eine App weist sich aus und bekommt ein Token für sich selbst (grant_type=client_credentials)." },
    },
    certificate: {
      term: { en: "Certificate", de: "Zertifikat" },
      text: { en: "A public key plus a few facts about its owner, packaged in a standard format (X.509). The app keeps the matching private key; Entra only gets the certificate.", de: "Ein öffentlicher Schlüssel samt einigen Angaben zum Besitzer, in einem Standardformat verpackt (X.509). Die App behält den passenden privaten Schlüssel; Entra bekommt nur das Zertifikat." },
      why: { en: "Whoever can sign with the private key can prove they are the app, without ever showing the key.", de: "Wer mit dem privaten Schlüssel signieren kann, beweist damit, die App zu sein, ohne den Schlüssel je zu zeigen." },
    },
    thumbprint: {
      term: { en: "Thumbprint", de: "Thumbprint (Fingerabdruck)" },
      text: { en: "A [[hash|hash]] of a certificate: a short, unique name for it. With an [[rs256|RS256]] signature the assertion header carries the SHA-1 thumbprint as x5t; with [[ps256|PS256]] Microsoft uses the [[sha256|SHA-256]] thumbprint, x5t#S256.", de: "Ein [[hash|Hash]] eines Zertifikats: ein kurzer, eindeutiger Name dafür. Bei einer [[rs256|RS256]]-Signatur trägt der Header der Assertion den SHA-1-Thumbprint als x5t; bei [[ps256|PS256]] verwendet Microsoft den [[sha256|SHA-256]]-Thumbprint, x5t#S256." },
      why: { en: "An app can have several certificates registered; the thumbprint tells Entra which one to check against.", de: "Eine App kann mehrere Zertifikate registriert haben; der Thumbprint sagt Entra, gegen welches es prüfen soll." },
    },
    "client-assertion": {
      term: { en: "Client assertion", de: "Client Assertion" },
      text: { en: "A short [[jwt|JWT]] that an app signs with its own private key to prove who it is. Entra checks the signature against the app's registered certificate. The key itself is never sent.", de: "Ein kurzes [[jwt|JWT]], das eine App mit ihrem eigenen privaten Schlüssel signiert, um zu beweisen, wer sie ist. Entra prüft die Signatur gegen das registrierte Zertifikat der App. Der Schlüssel selbst wird nie verschickt." },
    },
    "private-key-jwt": {
      term: "private_key_jwt",
      text: { en: "The standard name (OpenID Connect, [[rfc|RFC]] 7523) for an app proving its identity with a client assertion signed by its private key.", de: "Der Standardname (OpenID Connect, [[rfc|RFC]] 7523) dafür, dass sich eine App mit einer Client Assertion ausweist, die mit ihrem privaten Schlüssel signiert ist." },
    },
    "client-secret": {
      term: { en: "Client secret", de: "Client Secret" },
      text: { en: "A password for an app. It is sent with every token request and can be copied from wherever it is stored. The portal allows two years at most; [[tenant|tenant]] policies can enforce less.", de: "Ein Passwort für eine App. Es wird bei jeder Token-Anfrage mitgeschickt und lässt sich überall kopieren, wo es gespeichert ist. Das Portal erlaubt höchstens zwei Jahre; Richtlinien im [[tenant|Tenant]] können weniger erzwingen." },
      why: { en: "Easy to set up, but it leaks easily and expires, which is why certificates or managed identities are preferred.", de: "Schnell eingerichtet, aber es gelangt leicht nach aussen und läuft ab; darum sind Zertifikate oder Managed Identities vorzuziehen." },
    },
    "dot-default": {
      term: ".default",
      text: { en: "A [[scope|scope]] suffix meaning \"all permissions already granted to this app for this [[api|API]]\". The client credentials flow always uses <App ID [[uri|URI]]>/.default, for exactly one API per request.", de: "Ein [[scope|Scope]]-Zusatz mit der Bedeutung \"alle Berechtigungen, die dieser App für diese [[api|API]] schon gewährt sind\". Der Client-Credentials-Flow verwendet immer <App ID [[uri|URI]]>/.default, für genau eine API pro Anfrage." },
      why: { en: "An app cannot ask for new rights at runtime: there is nobody to agree. It only gets what an admin approved beforehand.", de: "Eine App kann zur Laufzeit keine neuen Rechte verlangen: Es ist niemand da, der zustimmen könnte. Sie bekommt nur, was ein Admin vorher freigegeben hat." },
    },
    "application-permission": {
      term: { en: "Application permission", de: "Application Permission" },
      text: { en: "A permission an app holds on its own, without a user, such as Expenses.Export. Technically an app role that only apps can be given.", de: "Eine Berechtigung, die eine App für sich selbst hat, ohne Benutzer, etwa Expenses.Export. Technisch eine App-Rolle, die nur Apps bekommen können." },
    },
    "admin-consent": {
      term: { en: "Admin consent", de: "Admin Consent" },
      text: { en: "An administrator approves a permission for the whole organization. Application permissions always need it, because no user is around to agree.", de: "Ein Admin genehmigt eine Berechtigung für die ganze Organisation. Application Permissions brauchen das immer, weil keine Person da ist, die zustimmen könnte." },
    },
    "service-principal": {
      term: { en: "Service principal", de: "Service Principal" },
      text: { en: "The app's identity inside a [[tenant|tenant]], created from its app registration. App-only tokens name it in oid and sub.", de: "Die Identität der App in einem [[tenant|Tenant]], erzeugt aus ihrer App-Registrierung. App-only-Tokens nennen sie in oid und sub." },
    },
    "app-only-token": {
      term: { en: "App-only token", de: "App-only-Token" },
      text: { en: "An access token for an app acting as itself: roles but no scp, and no [[claim|claims]] about a person. idtyp=app marks it, if the [[api|API]] asks for that claim.", de: "Ein Access Token für eine App, die in eigenem Namen handelt: roles, aber kein scp und keine Angaben zu einer Person. idtyp=app kennzeichnet es, wenn die [[api|API]] diesen [[claim|Claim]] verlangt." },
    },
    "managed-identity": {
      term: { en: "Managed identity", de: "Managed Identity" },
      text: { en: "An identity Azure provides for a resource such as a [[vm|VM]] or a function app. The code gets tokens from a local platform [[endpoint|endpoint]]; Azure manages the key, so there is no secret to store.", de: "Eine Identität, die Azure für eine Ressource wie eine [[vm|VM]] oder eine Function App bereitstellt. Der Code holt Tokens bei einem lokalen [[endpoint|Endpunkt]] der Plattform; Azure verwaltet den Schlüssel, es gibt also kein Secret zu speichern." },
    },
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
    const assertionHeader = { alg: "RS256", typ: "JWT", x5t: await thumbprintSha1(signer) };
    const assertionPayload = {
      aud: TOKEN_ENDPOINT,
      exp: now + 600,
      iss: EXPORTER.clientId,
      jti: crypto.randomUUID(),
      nbf: now,
      sub: EXPORTER.clientId,
      iat: now,
    };
    // kid: undefined drops the key ID signJwt would add: Entra finds the certificate by x5t.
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
        label: { en: "sign client assertion", de: "Client Assertion signieren" },
        holds: { daemon: [{ en: "private key", de: "privater Schlüssel" }, "client assertion"] },
        title: { en: "At 2 a.m. the Exporter wakes up and signs a short note: \"I am the Expenses Exporter\".", de: "Um 2 Uhr nachts erwacht der Exporter und signiert eine kurze Notiz: \"Ich bin der Expenses Exporter\"." },
        detail: {
          en: `The Exporter is a [[daemon]]: nobody sits in front of it, so nobody can sign in. It has to prove who it is by itself. It writes a small [[jwt|JWT]] that says "I am this app, this message is for Entra's token [[endpoint|endpoint]], and it is valid for ten minutes", and signs it with the private key of its [[certificate]]. The header names the certificate by its [[thumbprint]].${failing ? " Here the job already uses a renewed certificate that nobody has uploaded to the app registration yet." : ""}`,
          de: `Der Exporter ist ein [[daemon|Daemon]]: Niemand sitzt davor, also kann sich niemand anmelden. Er muss selbst beweisen, wer er ist. Er schreibt ein kleines [[jwt|JWT]], das sagt "Ich bin diese App, diese Nachricht ist für den Token-Endpunkt von Entra, und sie gilt zehn Minuten", und signiert es mit dem privaten Schlüssel seines [[certificate|Zertifikats]]. Der Header nennt das Zertifikat über seinen [[thumbprint|Thumbprint]].${failing ? " Hier verwendet der Job schon ein erneuertes Zertifikat, das noch niemand in die App-Registrierung hochgeladen hat." : ""}`,
        },
        wire: json({ header: assertionHeader, payload: assertionPayload }),
        wireNote: {
          en: "The thumbprint is computed from the public key generated in your browser; a real one [[hash|hashes]] the whole certificate.",
          de: "Der Thumbprint ist aus dem öffentlichen Schlüssel berechnet, der in deinem Browser entstanden ist; ein echter ist der [[hash|Hash]] des ganzen Zertifikats.",
        },
        fields: [
          { name: "alg: RS256", text: { en: "How the assertion is signed: [[rs256|RS256]]. Microsoft recommends [[ps256|PS256]] instead, which this simulation does not use; with PS256 the header names the certificate with x5t#S256.", de: "Wie die Assertion signiert ist: [[rs256|RS256]]. Microsoft empfiehlt stattdessen [[ps256|PS256]], das diese Simulation nicht verwendet; mit PS256 nennt der Header das Zertifikat mit x5t#S256." } },
          { name: "x5t", text: { en: "The SHA-1 [[thumbprint]] of the certificate, the partner of [[rs256|RS256]]: tells Entra which registered certificate to check the signature against.", de: "Der SHA-1-[[thumbprint|Thumbprint]] des Zertifikats, das Gegenstück zu [[rs256|RS256]]: sagt Entra, gegen welches registrierte Zertifikat es die Signatur prüfen soll." } },
          { name: "iss, sub", text: { en: "Both the Exporter's [[client-id|client ID]]: the app speaks for itself.", de: "Beide die [[client-id|Client-ID]] des Exporters: Die App spricht für sich selbst." } },
          { name: "aud", text: { en: "Entra's [[token-endpoint|token endpoint]] for this [[tenant]]. Anywhere else the assertion is rejected.", de: "Der [[token-endpoint|Token-Endpunkt]] von Entra für diesen [[tenant|Tenant]]. Überall sonst wird die Assertion abgelehnt." } },
          { name: "jti", text: { en: "A random, unique ID, new for every assertion.", de: "Eine zufällige, eindeutige ID, für jede Assertion neu." } },
          { name: "iat, nbf, exp", text: { en: "Issued now, valid from now, expires in ten minutes (Unix time: seconds since 1970).", de: "Jetzt ausgestellt, ab jetzt gültig, läuft in zehn Minuten ab (Unix-Zeit: Sekunden seit 1970)." } },
        ],
        tokens: [{
          label: "Client assertion",
          kind: "jwt",
          value: assertion,
          audience: { en: "for Entra's token endpoint", de: "für den Token-Endpunkt von Entra" },
          notes: ASSERTION_NOTES,
          highlight: ["iss", "sub", "aud", "jti", "exp"],
          key: signer,
          issuer: "Expenses Exporter",
        }],
        achieved: { en: "The Exporter holds a freshly signed proof of identity and has not given away its key.", de: "Der Exporter hält einen frisch signierten Ausweis und hat seinen Schlüssel nicht hergegeben." },
        terms: ["daemon", "client-credentials", "confidential-client", "certificate", "client-assertion", "private-key-jwt"],
        secures: ["nokey"],
      });
    } else {
      add({
        phase: "prove",
        from: "daemon",
        to: "daemon",
        kind: "internal",
        label: { en: "load client secret", de: "Client Secret laden" },
        holds: { daemon: ["client secret"] },
        title: { en: "At 2 a.m. the Exporter wakes up and reads its client secret from its configuration.", de: "Um 2 Uhr nachts erwacht der Exporter und liest sein Client Secret aus der Konfiguration." },
        detail: {
          en: `The Exporter is a [[daemon]]: nobody sits in front of it, so nobody can sign in. It has to prove who it is by itself. With a [[client-secret|client secret]], that proof is simply a long password, read from a vault or an environment variable. Unlike a signature it is the same in every request, and it is only as safe as every place it is stored.${failing ? " Here the job still has an old secret that has since been replaced." : ""}`,
          de: `Der Exporter ist ein [[daemon|Daemon]]: Niemand sitzt davor, also kann sich niemand anmelden. Er muss selbst beweisen, wer er ist. Mit einem [[client-secret|Client Secret]] ist dieser Nachweis einfach ein langes Passwort, gelesen aus einem Tresor oder einer Umgebungsvariablen. Anders als eine Signatur ist es bei jeder Anfrage gleich, und es ist nur so sicher wie jeder Ort, an dem es liegt.${failing ? " Hier hat der Job noch ein altes Secret, das inzwischen ersetzt wurde." : ""}`,
        },
        wire: json({ client_id: EXPORTER.clientId, client_secret: sentSecret }),
        wireNote: {
          en: "Generated in your browser just now. Real secrets look the same: a random string with a ~.",
          de: "Eben in deinem Browser erzeugt. Echte Secrets sehen gleich aus: eine Zufallszeichenfolge mit einer ~.",
        },
        achieved: { en: "The Exporter has its password ready. It will have to send it as it is.", de: "Der Exporter hat sein Passwort bereit. Er wird es so verschicken müssen, wie es ist." },
        terms: ["daemon", "client-credentials", "confidential-client", "client-secret"],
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
      carries: useCert
        ? { en: "signed assertion, .default [[scope|scope]]", de: "signierte Assertion, [[scope|Scope]] .default" }
        : { en: "the secret itself, .default [[scope|scope]]", de: "das Secret selbst, [[scope|Scope]] .default" },
      title: { en: "The Exporter asks Entra's token [[endpoint|endpoint]] for a token for the Expenses API.", de: "Der Exporter verlangt beim Token-Endpunkt von Entra ein Token für die Expenses API." },
      detail: useCert
        ? {
          en: "A direct [[http|HTTPS]] request ([[back-channel|back channel]]): no browser, no redirect, no user. The [[scope|scope]] ends in [[dot-default|.default]]: \"whatever this app has been granted on that [[api|API]]\". The proof is the signed assertion; the private key stays home.",
          de: "Eine direkte [[http|HTTPS]]-Anfrage ([[back-channel|Back Channel]]): kein Browser, kein Redirect, keine Person. Der [[scope|Scope]] endet auf [[dot-default|.default]]: \"was dieser App für diese [[api|API]] gewährt ist\". Der Nachweis ist die signierte Assertion; der private Schlüssel bleibt zu Hause.",
        }
        : {
          en: "A direct [[http|HTTPS]] request ([[back-channel|back channel]]): no browser, no redirect, no user. The [[scope|scope]] ends in [[dot-default|.default]]: \"whatever this app has been granted on that [[api|API]]\". The proof is the secret itself, in the body of the request. Anyone who can read this request, or the configuration it came from, can pose as the job.",
          de: "Eine direkte [[http|HTTPS]]-Anfrage ([[back-channel|Back Channel]]): kein Browser, kein Redirect, keine Person. Der [[scope|Scope]] endet auf [[dot-default|.default]]: \"was dieser App für diese [[api|API]] gewährt ist\". Der Nachweis ist das Secret selbst, im Inhalt der Anfrage. Wer diese Anfrage oder die Konfiguration dahinter lesen kann, kann sich als der Job ausgeben.",
        },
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
      wireNote: { en: "Line breaks added for readability. %3A and %2F are [[url|URL]] encoding for : and /.", de: "Zeilenumbrüche zur Lesbarkeit eingefügt. %3A und %2F sind die [[url|URL]]-Codierung für : und /." },
      fields: [
        { name: "/8f2c…/oauth2/v2.0/token", text: { en: "Entra's [[token-endpoint|token endpoint]] for this [[tenant]].", de: "Der [[token-endpoint|Token-Endpunkt]] von Entra für diesen [[tenant|Tenant]]." } },
        { name: "client_id", text: { en: "Which app is asking: the Exporter's [[client-id|client ID]].", de: "Welche App fragt: die [[client-id|Client-ID]] des Exporters." } },
        { name: "scope", text: { en: "api://a9e3…/.default: a token for the Expenses API, with every [[application-permission|application permission]] already granted ([[dot-default|.default]]). Always exactly one [[api|API]].", de: "api://a9e3…/.default: ein Token für die Expenses API, mit allen schon gewährten [[application-permission|Application Permissions]] ([[dot-default|.default]]). Immer genau eine [[api|API]]." } },
        ...(useCert
          ? [
            { name: "client_assertion_type", text: { en: "Says what kind of proof follows: a [[jwt|JWT]] signed by the client ([[private-key-jwt|private_key_jwt]]).", de: "Sagt, welche Art Nachweis folgt: ein vom Client signiertes [[jwt|JWT]] ([[private-key-jwt|private_key_jwt]])." } },
            { name: "client_assertion", text: { en: "The signed [[client-assertion|client assertion]] from the previous step. Without the private key nobody can produce a valid one.", de: "Die signierte [[client-assertion|Client Assertion]] aus dem vorherigen Schritt. Ohne den privaten Schlüssel kann niemand eine gültige erzeugen." } },
          ]
          : [
            { name: "client_secret", text: { en: "The [[client-secret|client secret]] in plain text. Only [[tls|TLS]] protects it on the way.", de: "Das [[client-secret|Client Secret]] im Klartext. Unterwegs schützt es nur [[tls|TLS]]." } },
          ]),
        { name: "grant_type=client_credentials", text: { en: "\"Give me a token for myself\": no code, no user, no refresh token. See [[client-credentials|client credentials grant]].", de: "\"Gib mir ein Token für mich selbst\": kein Code, keine Person, kein Refresh Token. Siehe [[client-credentials|Client Credentials Grant]]." } },
      ],
      achieved: useCert
        ? { en: "Entra has the request and a proof it can check. The key never left the job.", de: "Entra hat die Anfrage und einen Nachweis, den es prüfen kann. Der Schlüssel hat den Job nie verlassen." }
        : { en: "Entra has the request and the secret, which has now crossed the network.", de: "Entra hat die Anfrage und das Secret, das jetzt übers Netz gereist ist." },
      terms: ["back-channel", "token-endpoint", "dot-default", "application-permission", "admin-consent"],
    });

    const check = useCert
      ? {
        label: failing
          ? { en: "signature invalid: stop", de: "Signatur ungültig: Abbruch" }
          : { en: "check signature, collect roles", de: "Signatur prüfen, Rollen sammeln" },
        title: failing
          ? { en: "Entra cannot verify the assertion with any certificate registered for the Exporter, and stops.", de: "Entra kann die Assertion mit keinem Zertifikat prüfen, das für den Exporter registriert ist, und bricht ab." }
          : { en: "Entra checks the assertion against the registered certificate and collects the app's permissions.", de: "Entra prüft die Assertion gegen das registrierte Zertifikat und sammelt die Berechtigungen der App." },
        detail: failing
          ? {
            en: "Entra looks up the app by client_id, picks the certificate by its [[thumbprint]] and checks the [[signature]] with its public key. The job signed with a key whose certificate is not registered, so the check fails. An impostor signing with its own key fails the same way: the client ID and the thumbprint are public, the private key is not.",
            de: "Entra sucht die App über client_id, wählt das Zertifikat über seinen [[thumbprint|Thumbprint]] und prüft die [[signature|Signatur]] mit dessen öffentlichem Schlüssel. Der Job hat mit einem Schlüssel signiert, dessen Zertifikat nicht registriert ist, also schlägt die Prüfung fehl. Ein Betrüger, der mit eigenem Schlüssel signiert, scheitert genauso: Client-ID und Thumbprint sind öffentlich, der private Schlüssel nicht.",
          }
          : {
            en: `Entra looks up the app by client_id, picks the certificate by its [[thumbprint]] and checks the [[signature]] with its public key. It checks that aud is its own token [[endpoint|endpoint]] and that the assertion is not yet expired (nbf, exp). Then it collects the [[application-permission|application permissions]] that [[admin-consent|admin consent]] granted on the Expenses API: ${api.appRole}.`,
            de: `Entra sucht die App über client_id, wählt das Zertifikat über seinen [[thumbprint|Thumbprint]] und prüft die [[signature|Signatur]] mit dessen öffentlichem Schlüssel. Es prüft, ob aud sein eigener Token-Endpunkt ist und die Assertion noch gilt (nbf, exp). Dann sammelt es die [[application-permission|Application Permissions]], die per [[admin-consent|Admin Consent]] für die Expenses API gewährt sind: ${api.appRole}.`,
          },
        widget: "verify",
        verifyToken: assertion,
        key: registered,
        issuer: { en: "the registered certificate", de: "dem registrierten Zertifikat" },
        terms: ["thumbprint", "signature"],
        secures: failing ? undefined : ["replay", "client", "consent"],
      }
      : {
        label: failing
          ? { en: "secret unknown: stop", de: "Secret unbekannt: Abbruch" }
          : { en: "compare secret, collect roles", de: "Secret vergleichen, Rollen sammeln" },
        title: failing
          ? { en: "Entra does not recognise the secret and stops.", de: "Entra erkennt das Secret nicht und bricht ab." }
          : { en: "Entra compares the secret with the ones registered for the app and collects its permissions.", de: "Entra vergleicht das Secret mit den für die App registrierten und sammelt ihre Berechtigungen." },
        detail: failing
          ? {
            en: "The secret matches none registered for the Exporter: someone replaced it in the app registration but not in the job. An expired secret fails in a similar way, with [[aadsts|AADSTS7000222]] (the secret has expired); expiring secrets are a classic cause of a 2 a.m. outage.",
            de: "Das Secret passt zu keinem, das für den Exporter registriert ist: Jemand hat es in der App-Registrierung ersetzt, aber nicht im Job. Ein abgelaufenes Secret scheitert ähnlich, mit [[aadsts|AADSTS7000222]] (das Secret ist abgelaufen); ablaufende Secrets sind eine klassische Ursache für einen Ausfall um 2 Uhr nachts.",
          }
          : {
            en: `The secret matches. Then Entra collects the [[application-permission|application permissions]] that [[admin-consent|admin consent]] granted on the Expenses API: ${api.appRole}. Note what is missing: nothing ties this request to a moment or to Entra. A copied secret would work just as well tomorrow, from anywhere.`,
            de: `Das Secret passt. Dann sammelt Entra die [[application-permission|Application Permissions]], die per [[admin-consent|Admin Consent]] für die Expenses API gewährt sind: ${api.appRole}. Beachte, was fehlt: Nichts bindet diese Anfrage an einen Zeitpunkt oder an Entra. Ein kopiertes Secret würde morgen genauso funktionieren, von überall.`,
          },
        secures: failing ? undefined : ["client", "consent"],
      };
    add({
      phase: "tokens",
      from: "entra",
      to: "entra",
      kind: "internal",
      achieved: failing
        ? { en: "Entra refuses to issue a token.", de: "Entra verweigert das Token." }
        : { en: "Entra has recognised the Exporter and knows exactly what it may do.", de: "Entra hat den Exporter erkannt und weiss genau, was er darf." },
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
        title: { en: "Entra answers invalid_client. The job gets no token and the export fails.", de: "Entra antwortet mit invalid_client. Der Job bekommt kein Token, und der Export scheitert." },
        detail: useCert
          ? {
            en: "[[http-401-403|401]] invalid_client with [[aadsts|AADSTS700027]] (the signature of the assertion does not check out: Entra knows no certificate for this key). The fix is to upload the renewed certificate to the app registration, ideally before the old one expires: an app can have several certificates at once, which allows a change-over without downtime.",
            de: "[[http-401-403|401]] invalid_client mit [[aadsts|AADSTS700027]] (die Signatur der Assertion stimmt nicht: Entra kennt kein Zertifikat zu diesem Schlüssel). Die Lösung: das erneuerte Zertifikat in die App-Registrierung hochladen, am besten bevor das alte abläuft. Eine App kann mehrere Zertifikate gleichzeitig haben, so gelingt der Wechsel ohne Unterbruch.",
          }
          : {
            en: "[[http-401-403|401]] invalid_client with [[aadsts|AADSTS7000215]] (wrong client secret). The fix is a new secret in the app registration and in the job's configuration. Certificates or, better, a [[managed-identity|managed identity]] or workload identity federation spare you this chore.",
            de: "[[http-401-403|401]] invalid_client mit [[aadsts|AADSTS7000215]] (falsches Client Secret). Die Lösung: ein neues Secret in der App-Registrierung und in der Konfiguration des Jobs. Zertifikate oder besser eine [[managed-identity|Managed Identity]] oder Workload Identity Federation ersparen diese Arbeit.",
          },
        wire: response({
          status: "401 Unauthorized",
          headers: { "Content-Type": "application/json" },
          body: json({ error: "invalid_client", error_description: description }),
        }),
        achieved: { en: "Without a valid credential, no token. That is the point.", de: "Ohne gültigen Nachweis kein Token. Genau darum geht es." },
        terms: ["aadsts"],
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
      label: { en: "200: access token", de: "200: Access Token" },
      holds: { daemon: ["access token"] },
      carries: "access_token",
      title: { en: "Entra returns an access token, and only that.", de: "Entra gibt ein Access Token zurück, und nur das." },
      detail: {
        en: "No [[id-token|ID token]], because nobody signed in. No [[refresh-token|refresh token]], because the job can simply prove itself again when the token expires. The token names the app's [[service-principal|service principal]] instead of a person, and carries roles but no scp: an [[app-only-token|app-only token]].",
        de: "Kein [[id-token|ID-Token]], weil sich niemand angemeldet hat. Kein [[refresh-token|Refresh Token]], weil sich der Job einfach erneut ausweisen kann, wenn das Token abläuft. Das Token nennt statt einer Person den [[service-principal|Service Principal]] der App und enthält roles, aber kein scp: ein [[app-only-token|App-only-Token]].",
      },
      wire: response({
        status: "200 OK",
        headers: { "Content-Type": "application/json" },
        body: json({ token_type: "Bearer", expires_in: at.expiresIn, ext_expires_in: at.expiresIn, access_token: short(at.token, 32) }),
      }),
      wireNote: { en: "Token shortened here; open it in full below.", de: "Token hier gekürzt; unten in voller Länge." },
      fields: [
        { name: "token_type=Bearer", text: { en: "A [[bearer]] token: whoever holds it can use it.", de: "Ein [[bearer|Bearer]]-Token: Wer es hat, kann es benutzen." } },
        { name: "expires_in", text: { en: "Seconds until the token expires: 60 to 90 minutes, chosen at random by Entra.", de: "Sekunden bis zum Ablauf: 60 bis 90 Minuten, von Entra zufällig gewählt." } },
        { name: "ext_expires_in", text: { en: "A longer emergency lifetime Entra may allow if it is itself unreachable. Here the same.", de: "Eine längere Notfall-Lebensdauer, die Entra erlauben kann, wenn es selbst nicht erreichbar ist. Hier gleich." } },
        { name: "access_token", text: { en: "The token for the Expenses API.", de: "Das Token für die Expenses API." } },
      ],
      tokens: [{
        label: TOKEN_LABEL,
        kind: "jwt",
        value: at.token,
        audience: FOR_API,
        notes,
        highlight: ["azp", "azpacr", "idtyp", "oid", "roles"],
      }],
      achieved: { en: "Entra has issued a token with exactly the app permissions the admin approved.", de: "Entra hat ein Token ausgestellt, mit genau den App-Berechtigungen, die der Admin freigegeben hat." },
      terms: ["access-token", "service-principal", "app-only-token"],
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
      title: { en: "The Exporter calls the [[api|API]] and attaches the token.", de: "Der Exporter ruft die [[api|API]] auf und hängt das Token an." },
      detail: {
        en: "Exactly like a call made for a person: a [[bearer]] token in the Authorization header. Nothing in the request itself says whether a person or a program is behind it; only the token does.",
        de: "Genau wie ein Aufruf für eine Person: ein [[bearer|Bearer]]-Token im Authorization-Header. Nichts in der Anfrage selbst sagt, ob eine Person oder ein Programm dahintersteht; das sagt nur das Token.",
      },
      wire: request({ url: "/export?since=2026-12-14", host: "api.expenses.example.com", headers: { Authorization: `Bearer ${short(at.token, 40)}` } }),
      achieved: { en: "The [[api|API]] has a request and a token. It trusts neither yet.", de: "Die [[api|API]] hat eine Anfrage und ein Token. Sie traut noch keinem von beiden." },
      terms: ["bearer", "resource-server"],
    });
    add({
      phase: "call",
      from: "api",
      to: "api",
      kind: "internal",
      label: { en: "validate access token", de: "Access Token prüfen" },
      title: { en: "The [[api|API]] checks the token exactly as it checks tokens for people.", de: "Die [[api|API]] prüft das Token genau so wie Tokens für Personen." },
      detail: {
        en: "[[signature|Signature]] with Entra's public key (from the [[jwks|JWKS]] it keeps in memory), [[issuer]] is the Example Corp [[tenant|tenant]], [[audience]] is the [[api|API]]'s own client ID, and the token has not expired. An app-only token passes the same checks as any other.",
        de: "[[signature|Signatur]] mit dem öffentlichen Schlüssel von Entra (aus dem [[jwks|JWKS]], den sie zwischengespeichert hat), [[issuer|Aussteller]] ist der [[tenant|Tenant]] von Example Corp, [[audience|Empfänger]] ist die eigene Client-ID der [[api|API]], und das Token ist nicht abgelaufen. Ein App-only-Token besteht dieselben Prüfungen wie jedes andere.",
      },
      tokens: [{ label: TOKEN_LABEL, kind: "jwt", value: at.token, audience: FOR_API, notes, highlight: ["iss", "aud", "exp", "nbf"] }],
      achieved: { en: "The token is genuine and meant for this [[api|API]].", de: "Das Token ist echt und für diese [[api|API]] bestimmt." },
      terms: ["validation"],
      secures: ["valid"],
    });
    add({
      phase: "decide",
      from: "api",
      to: "api",
      kind: "internal",
      label: { en: "roles has Export, no scp: allow", de: "roles hat Export, kein scp: erlauben" },
      holds: { api: [{ en: "caller: Expenses Exporter", de: "Aufrufer: Expenses Exporter" }] },
      title: { en: `The [[api|API]] sees an app token with the role ${api.appRole} and allows the export.`, de: `Die [[api|API]] sieht ein App-Token mit der Rolle ${api.appRole} und erlaubt den Export.` },
      detail: {
        en: `Two checks: roles contains ${api.appRole}, and there is no scp. A token with scp would be a token for a person, and a person must not reach the bulk export through some app's delegated permission. idtyp=app, if configured, confirms the same. The [[api|API]] can also accept only known callers by azp.`,
        de: `Zwei Prüfungen: roles enthält ${api.appRole}, und es gibt kein scp. Ein Token mit scp wäre ein Token für eine Person, und eine Person darf nicht über die delegierte Berechtigung irgendeiner App an den Massenexport gelangen. idtyp=app bestätigt dasselbe, falls konfiguriert. Die [[api|API]] kann zusätzlich nur bekannte Aufrufer anhand von azp zulassen.`,
      },
      tokens: [{ label: TOKEN_LABEL, kind: "jwt", value: at.token, audience: FOR_API, notes, highlight: ["roles", "idtyp", "azp", "oid"] }],
      achieved: { en: "The [[api|API]] knows: this is the Exporter, not a person, and it may export.", de: "Die [[api|API]] weiss: Das ist der Exporter, kein Mensch, und er darf exportieren." },
      terms: ["app-role", "authn-authz"],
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
      carries: { en: "CSV export", de: "CSV-Export" },
      title: { en: "The [[api|API]] returns yesterday's expenses, and the job goes back to sleep.", de: "Die [[api|API]] liefert die Spesen von gestern, und der Job legt sich wieder schlafen." },
      detail: {
        en: "The answer is a [[csv|CSV]] file, a simple table as text. Until the token expires, further calls reuse it. [[msal|MSAL]], Microsoft's sign-in library, keeps app tokens in memory and fetches a new one with a fresh assertion when needed.",
        de: "Die Antwort ist eine [[csv|CSV]]-Datei, eine einfache Tabelle als Text. Bis das Token abläuft, verwenden weitere Aufrufe es wieder. [[msal|MSAL]], die Anmelde-Bibliothek von Microsoft, hält App-Tokens im Speicher und holt bei Bedarf mit einer neuen Assertion ein neues.",
      },
      wire: response({
        status: "200 OK",
        headers: { "Content-Type": "text/csv" },
        body: "id,employee,title,amount,status\n4711,3d7e1a9c,Conference travel,1280,approved",
      }),
      achieved: { en: "The export ran without any person involved.", de: "Der Export ist gelaufen, ohne dass eine Person beteiligt war." },
      outcome: "success",
      end: true,
    });
    return steps;
  },
};

export default flow;
