// Quiz content (EN/DE): learning objectives, one lesson per objective and the
// question pool. Facts and sources were reviewed; keep both languages in step.
const QUIZ = {
  "id": "client-credentials",
  "prefix": "CC",
  "objectives": [
    {
      "id": "L1",
      "text": {
        "en": "When: no user, a service or daemon; only an access token, no ID token and no refresh token.",
        "de": "Wann: keine Person, ein Dienst oder Daemon; nur ein Access Token, kein ID-Token und kein Refresh Token."
      }
    },
    {
      "id": "L2",
      "text": {
        "en": "Permissions: scope=…/.default, application permissions (app roles for apps) with admin consent; roles instead of scp.",
        "de": "Berechtigungen: scope=…/.default, Application Permissions (App-Rollen für Apps) mit Admin-Consent; roles statt scp."
      }
    },
    {
      "id": "L3",
      "text": {
        "en": "Proving identity: certificate/client assertion vs. secret (option credential), risks and rotation.",
        "de": "Identitätsnachweis: Zertifikat/Client Assertion vs. Secret (Option credential), Risiken und Rotation."
      }
    },
    {
      "id": "L4",
      "text": {
        "en": "Validation and authorization in the API: tell an app token from a user token, decide only on roles; a token without the needed role.",
        "de": "Prüfung und Autorisierung in der API: App-Token von Benutzer-Token unterscheiden, nur über roles entscheiden; ein Token ohne die nötige Rolle."
      }
    }
  ],
  "lessons": {
    "L1": {
      "title": {
        "en": "Client credentials: software acting as itself",
        "de": "Client Credentials: Software, die für sich selbst handelt"
      },
      "core": {
        "en": "Client credentials is the flow for a confidential client that acts in its own name: nobody is signed in, and what the software may do was granted by an admin beforehand. The deciding question is \"who is the subject of this call?\", not \"is there a browser?\": as soon as a person's identity or rights matter, a user flow is needed (authorization code + PKCE, device code, or OBO for an API acting for a user). The flow has two hops: the client proves itself at Entra's token endpoint and receives a token for itself, then presents it to the API, which validates it and checks roles. Entra returns only an access token: an ID token would describe a user sign-in that never happened, and a refresh token is pointless because the job can simply authenticate again (RFC 6749: SHOULD NOT issue one; Entra never does). The grant is only for confidential clients, because the credential is the app's whole identity and must stay secret.",
        "de": "Client Credentials ist der Ablauf für einen Confidential Client, der in eigenem Namen handelt: Niemand ist angemeldet, und was die Software darf, hat vorher ein Admin gewährt. Die entscheidende Frage ist \"Wer ist das Subjekt dieses Aufrufs?\", nicht \"Gibt es einen Browser?\": Sobald die Identität oder die Rechte einer Person zählen, braucht es einen Ablauf mit Benutzer (Authorization Code + PKCE, Device Code oder OBO für eine API, die für eine Person handelt). Der Ablauf hat zwei Etappen: Der Client weist sich am Token-Endpunkt von Entra aus und erhält ein Token für sich selbst, dann legt er es der API vor, die es prüft und roles kontrolliert. Entra gibt nur ein Access Token zurück: Ein ID-Token beschriebe eine Anmeldung, die nie stattfand, und ein Refresh Token ist sinnlos, weil sich der Job einfach erneut ausweisen kann (RFC 6749: SHOULD NOT; Entra stellt nie eines aus). Der Grant ist nur für Confidential Clients, weil der Nachweis die ganze Identität der App ist und geheim bleiben muss."
      },
      "pitfalls": [
        {
          "en": "\"No browser, so the app uses its own secret\" – a missing browser changes how the person signs in (device code), not who the subject is; a CLI acting for Mia stays a public client acting for Mia.",
          "de": "\"Kein Browser, also verwendet die App ihr eigenes Secret\" – ein fehlender Browser ändert, wie sich die Person anmeldet (Device Code), nicht wer das Subjekt ist; ein CLI, das für Mia handelt, bleibt ein Public Client, der für Mia handelt."
        },
        {
          "en": "\"A key shipped with an installed app is safe because it never crosses the network\" – on hundreds of user devices anyone with local admin rights or malware can copy it and act as the app with all its app-wide rights, and the API can no longer tell which person did what.",
          "de": "\"Ein Schlüssel, der mit einer installierten App ausgeliefert wird, ist sicher, weil er nie übers Netz geht\" – auf Hunderten von Geräten kann ihn jeder mit lokalen Admin-Rechten oder jede Malware kopieren und als die App mit all ihren appweiten Rechten handeln, und die API kann keiner Person mehr zuordnen, wer was tat."
        }
      ],
      "takeaway": {
        "en": "Client credentials is for when the application itself is the subject: no user, a confidential client, permissions granted in advance, and nothing but an access token in return.",
        "de": "Client Credentials ist für den Fall, dass die Anwendung selbst das Subjekt ist: keine Person, ein Confidential Client, im Voraus gewährte Berechtigungen und als Antwort nur ein Access Token."
      },
      "deep": {
        "en": "(1) At 2 a.m. a scheduler wakes the Exporter on Example Corp's server; nobody is signed in, so the Exporter itself is the subject. (2) It first creates its proof locally: a short-lived client assertion signed with its certificate's private key. (3) It sends grant_type=client_credentials, the scope …/.default and the assertion to Entra's token endpoint; there is no redirect and no consent screen, because no person and no browser take part. (4) Entra checks the signature against the registered certificate and collects the app roles an admin granted (Expenses.Export). (5) Entra returns an access token only; when it expires, the job simply repeats steps 2–4. (6) The Exporter calls GET /export with it as a bearer token; the API first validates the token, then checks roles. Contrast: if Mia starts an export of her own reports from a CLI, she is the subject, and the CLI needs a user flow.",
        "de": "(1) Um 2 Uhr nachts weckt ein Scheduler den Exporter auf dem Server von Example Corp; niemand ist angemeldet, also ist der Exporter selbst das Subjekt. (2) Er erzeugt zuerst lokal seinen Nachweis: eine kurzlebige Client Assertion, signiert mit dem privaten Schlüssel seines Zertifikats. (3) Er schickt grant_type=client_credentials, den Scope …/.default und die Assertion an den Token-Endpunkt von Entra; es gibt keinen Redirect und keine Consent-Seite, weil weder eine Person noch ein Browser beteiligt sind. (4) Entra prüft die Signatur gegen das registrierte Zertifikat und sammelt die App-Rollen, die ein Admin gewährt hat (Expenses.Export). (5) Entra gibt nur ein Access Token zurück; läuft es ab, wiederholt der Job einfach die Schritte 2–4. (6) Der Exporter ruft GET /export mit dem Token als Bearer Token auf; die API prüft zuerst das Token und kontrolliert dann roles. Zum Vergleich: Startet Mia aus einem CLI einen Export ihrer eigenen Spesen, ist sie das Subjekt, und das CLI braucht einen Ablauf mit Benutzer."
      },
      "lab": [
        {
          "flow": "client-credentials",
          "step": 1
        }
      ],
      "source": "RFC 6749 §2.1, §4.4, §4.4.3; MS Learn: Client credentials flow"
    },
    "L2": {
      "title": {
        "en": "Permissions: /.default in, roles out",
        "de": "Berechtigungen: /.default hinein, roles heraus"
      },
      "core": {
        "en": "An app acting as itself can only hold application permissions; delegated permissions (scp) always need a user to act for. Technically an application permission is an app role that the API offers to applications; an admin grants it with admin consent, which assigns the role directly to the client's service principal (not through a user group, and never by the daemon itself). At runtime nobody is there to consent, so the request never names single permissions: the scope is the resource with the suffix /.default (\"everything already granted to me on this resource\"), and the tenant comes from the URL path, not from openid. Entra writes the assigned roles into the roles claim at the moment it issues the token, and the token is a signed snapshot that never changes afterwards. So a role granted or removed later only takes effect with the next token, and MSAL serves an app token from its cache until shortly before it expires.",
        "de": "Eine App, die für sich selbst handelt, kann nur Application Permissions haben; delegierte Berechtigungen (scp) brauchen immer eine Person, für die man handelt. Technisch ist eine Application Permission eine App-Rolle, die die API für Anwendungen anbietet; ein Admin gewährt sie per Admin-Consent, was die Rolle direkt dem Service Principal des Clients zuweist (nicht über eine Benutzergruppe und nie durch den Daemon selbst). Zur Laufzeit ist niemand da, der zustimmen könnte, also nennt die Anfrage nie einzelne Berechtigungen: Der Scope ist die Ressource mit der Endung /.default (\"alles, was mir für diese Ressource schon gewährt ist\"), und der Tenant ergibt sich aus dem URL-Pfad, nicht aus openid. Entra schreibt die zugewiesenen Rollen in dem Moment in den Claim roles, in dem es das Token ausstellt, und das Token ist eine signierte Momentaufnahme, die sich danach nie ändert. Eine später gewährte oder entzogene Rolle wirkt also erst mit dem nächsten Token, und MSAL liefert ein App-Token aus seinem Cache, bis es fast abgelaufen ist."
      },
      "pitfalls": [
        {
          "en": "\"The scope decides the rights, so list the permissions you need\" – in client credentials the scope only names the resource with /.default; the rights come solely from what an admin granted, never from the request.",
          "de": "\"Der Scope bestimmt die Rechte, also die nötigen Berechtigungen aufzählen\" – bei Client Credentials nennt der Scope nur die Ressource mit /.default; die Rechte kommen allein aus dem, was ein Admin gewährt hat, nie aus der Anfrage."
        },
        {
          "en": "\"The new role is missing, so consent needs time to replicate\" – first check when the token in use was issued: a token from before the grant never gains the new role, only a new token does.",
          "de": "\"Die neue Rolle fehlt, also braucht der Consent Zeit zur Verteilung\" – zuerst prüfen, wann das verwendete Token ausgestellt wurde: Ein Token von vor der Freigabe bekommt die neue Rolle nie, erst ein neues Token."
        }
      ],
      "takeaway": {
        "en": "In client credentials the app asks for resource/.default and receives in roles exactly the app roles an admin had granted at the moment the token was issued.",
        "de": "Bei Client Credentials verlangt die App Ressource/.default und erhält in roles genau die App-Rollen, die ein Admin im Moment der Ausstellung gewährt hatte."
      },
      "deep": {
        "en": "(1) The Expenses API's registration defines the app role Expenses.Archive with the allowed member type \"Applications\". (2) At 01:50 an admin adds it to the Exporter as an application permission and grants admin consent, which assigns the role to the Exporter's service principal. (3) The token request does not change: grant_type stays client_credentials, scope stays api://a9e3b4c6-…/.default, and the client authenticates either with a client_assertion (client_assertion_type …jwt-bearer) or with a client_secret, one or the other; the jwt-bearer grant_type belongs to OBO, not here. (4) At 02:00 the job sends a cached token issued at 01:30, with roles [\"Expenses.Export\"], and POST /archive gets 403. (5) Only a new token (when the cached one expires, or by bypassing the cache once) carries both roles. (6) The API's cached JWKS plays no part: signing keys show who issued a token, not which roles it holds.",
        "de": "(1) Die Registrierung der Expenses API definiert die App-Rolle Expenses.Archive mit dem erlaubten Mitgliedstyp \"Applications\". (2) Um 01:50 fügt ein Admin sie dem Exporter als Application Permission hinzu und erteilt Admin-Consent; damit wird die Rolle dem Service Principal des Exporters zugewiesen. (3) Die Token-Anfrage ändert sich nicht: grant_type bleibt client_credentials, der Scope bleibt api://a9e3b4c6-…/.default, und der Client weist sich entweder mit einer client_assertion (client_assertion_type …jwt-bearer) oder mit einem client_secret aus, eines von beiden; der grant_type jwt-bearer gehört zu OBO, nicht hierher. (4) Um 02:00 schickt der Job ein zwischengespeichertes Token von 01:30 mit roles [\"Expenses.Export\"], und POST /archive erhält 403. (5) Erst ein neues Token (wenn das zwischengespeicherte abläuft oder wenn man den Cache einmal umgeht) trägt beide Rollen. (6) Die zwischengespeicherte JWKS der API spielt keine Rolle: Signaturschlüssel zeigen, wer ein Token ausgestellt hat, nicht welche Rollen es enthält."
      },
      "lab": [
        {
          "flow": "client-credentials",
          "step": 2
        }
      ],
      "source": "MS Learn: Client credentials flow; MS Learn: Access token claims reference; MS Learn: Acquire tokens in a daemon app; RFC 7523 §2.2"
    },
    "L3": {
      "title": {
        "en": "Proving identity: secret, certificate, or nothing stored",
        "de": "Identitätsnachweis: Secret, Zertifikat oder gar nichts Gespeichertes"
      },
      "core": {
        "en": "A client secret is a shared password: it is sent as it is in every token request, and whoever copies it from a log, a config file or a repository can act as the job. With a certificate the private key never leaves the job: the job signs a client assertion addressed to Entra's token endpoint (aud) and valid only for minutes (nbf and exp, set from the job's own clock), so what travels is of little value. Entra verifies that signature only with public keys registered on the app registration, picked by the certificate's thumbprint; it never needs the private key and never discovers client certificates by itself, and the access token it returns is signed by Entra, not encrypted for the client. Certificates expire as well and need planned rotation; stronger still is no stored credential at all, such as a managed identity on Azure compute, where Azure creates, holds and rotates the key. The credential changes how the client proves who it is, never what it may do or how the API validates its token.",
        "de": "Ein Client Secret ist ein geteiltes Passwort: Es wird bei jeder Token-Anfrage so verschickt, wie es ist, und wer es aus einem Log, einer Konfigurationsdatei oder einem Repository kopiert, kann sich als der Job ausgeben. Mit einem Zertifikat verlässt der private Schlüssel den Job nie: Der Job signiert eine Client Assertion, die an den Token-Endpunkt von Entra adressiert ist (aud) und nur Minuten gilt (nbf und exp, nach der eigenen Uhr des Jobs gesetzt); was reist, ist also wenig wert. Entra prüft diese Signatur nur mit öffentlichen Schlüsseln, die in der App-Registrierung hinterlegt sind, ausgewählt über den Fingerabdruck des Zertifikats; den privaten Schlüssel braucht es nie, Client-Zertifikate findet es nicht selbst, und das Access Token, das es zurückgibt, ist von Entra signiert, nicht für den Client verschlüsselt. Auch Zertifikate laufen ab und brauchen eine geplante Rotation; noch stärker ist gar kein gespeicherter Nachweis, etwa eine Managed Identity auf Azure-Compute, bei der Azure den Schlüssel erzeugt, verwahrt und erneuert. Der Nachweis ändert, wie sich der Client ausweist, nie was er darf oder wie die API sein Token prüft."
      },
      "pitfalls": [
        {
          "en": "\"Certificates never expire, so a certificate needs no rotation\" – they have a validity period; renew overlap-first: register the new certificate's public part, keep both, switch the job, then remove the old one.",
          "de": "\"Zertifikate laufen nie ab, also braucht ein Zertifikat keine Rotation\" – sie haben eine Gültigkeitsdauer; erneuert wird überlappend: den öffentlichen Teil des neuen Zertifikats registrieren, beide behalten, den Job umstellen, dann das alte entfernen."
        },
        {
          "en": "\"A managed identity acts for the person who deployed it, or lets the API relax its checks\" – it is a workload identity of its own (a service principal) that still needs the app role, and its app-only tokens are validated in full.",
          "de": "\"Eine Managed Identity handelt für die Person, die sie bereitgestellt hat, oder erlaubt der API lockerere Prüfungen\" – sie ist eine eigene Workload-Identität (ein Service Principal), die weiterhin die App-Rolle braucht, und ihre App-only-Tokens werden vollständig geprüft."
        }
      ],
      "takeaway": {
        "en": "Prefer no stored credential (managed identity, federation), otherwise a certificate whose private key never leaves the workload, rotated overlap-first; a secret is the weakest option because the secret itself travels.",
        "de": "Am besten kein gespeicherter Nachweis (Managed Identity, Federation), sonst ein Zertifikat, dessen privater Schlüssel die Workload nie verlässt, überlappend rotiert; ein Secret ist die schwächste Wahl, weil das Geheimnis selbst reist."
      },
      "deep": {
        "en": "Reading the Exporter's failures: (1) AADSTS700027, invalid signature: Entra knows no public key for this signature, for example after a certificate was renewed on the server but never uploaded; it fails exactly like an impostor's key. (2) AADSTS700024, assertion not within its valid time range: compare Entra's current time with the times in the message; if the current time lies before \"valid from\", the assertion is not yet valid, which only happens when the signer's clock runs ahead, so fix the VM's time synchronisation; if it lies after the expiry, the assertion is too old. (3) AADSTS7000215, invalid client secret: a secret rotated in only one place fails the same way, so switching to a secret solves nothing. (4) The Exporter moves to Azure Functions with a managed identity: the code asks the platform's local identity endpoint, nothing is stored; an admin assigns Expenses.Export to the identity's service principal (with PowerShell, the CLI or Graph), and role changes can take a while to show because its tokens are cached.",
        "de": "Die Fehler des Exporters lesen: (1) AADSTS700027, ungültige Signatur: Entra kennt keinen öffentlichen Schlüssel zu dieser Signatur, etwa nachdem ein Zertifikat auf dem Server erneuert, aber nie hochgeladen wurde; es scheitert genau wie der Schlüssel eines Betrügers. (2) AADSTS700024, Assertion nicht in ihrer Gültigkeitsdauer: Entras aktuelle Zeit mit den Zeiten in der Meldung vergleichen; liegt die aktuelle Zeit vor \"valid from\", ist die Assertion noch nicht gültig, und das geschieht nur, wenn die Uhr des Signierenden vorgeht, also die Zeitsynchronisation der VM reparieren; liegt sie nach dem Ablauf, ist die Assertion zu alt. (3) AADSTS7000215, ungültiges Client Secret: Ein Secret, das nur an einem Ort erneuert wurde, scheitert genauso; ein Wechsel auf ein Secret löst also nichts. (4) Der Exporter zieht mit einer Managed Identity zu Azure Functions um: Der Code fragt den lokalen Identitäts-Endpunkt der Plattform, gespeichert wird nichts; ein Admin weist dem Service Principal der Identität Expenses.Export zu (per PowerShell, CLI oder Graph), und Rollenänderungen können eine Weile brauchen, weil ihre Tokens zwischengespeichert werden."
      },
      "lab": [
        {
          "flow": "client-credentials",
          "step": 1
        },
        {
          "flow": "client-credentials",
          "step": 1,
          "opts": {
            "credential": "secret"
          }
        },
        {
          "flow": "client-credentials",
          "step": 1,
          "opts": {
            "failure": "on"
          }
        }
      ],
      "source": "RFC 7523 §3; MS Learn: Certificate credentials; MS Learn: Client credentials flow; MS Learn: Managed identities for Azure resources; MS Learn: Assign a managed identity access to an application role; Entra-Fehlerreferenz"
    },
    "L4": {
      "title": {
        "en": "In the API: valid is not the same as allowed",
        "de": "In der API: gültig heisst nicht erlaubt"
      },
      "core": {
        "en": "The API validates an app token exactly like a user token (signature, iss, aud, exp), but validation only answers \"is this a genuine token for me?\". Authorization is a separate step, and for app callers its answer comes from roles (or, as the documented alternative, an ACL of client IDs): Entra can issue app-only tokens without any roles claim to any app in the tenant unless the API requires assignment, so a valid token never implies a right and there is no implicit default access. A genuine token without the needed role is refused with 403 (insufficient permissions), not 401 (invalid token). To tell an app token from a user token, rely on the permission claims: scp appears only in delegated user tokens, roles without scp means app-only, and the optional claim idtyp=app says it explicitly. The token format is chosen by the API's own registration (requestedAccessTokenVersion), not by the client, the endpoint or the grant, so a validation that fails on a v1.0 token is fixed in the registration, not by loosening the checks.",
        "de": "Die API prüft ein App-Token genau wie ein Benutzer-Token (Signatur, iss, aud, exp), aber die Prüfung beantwortet nur \"Ist das ein echtes Token für mich?\". Die Autorisierung ist ein eigener Schritt, und für App-Aufrufer kommt ihre Antwort aus roles (oder, als dokumentierte Alternative, aus einer Liste erlaubter Client-IDs): Entra kann App-only-Tokens ohne Claim roles an jede App im Tenant ausstellen, sofern die API keine Zuweisung verlangt; ein gültiges Token bedeutet also nie ein Recht, und einen stillschweigenden Standardzugriff gibt es nicht. Ein echtes Token ohne die nötige Rolle wird mit 403 abgelehnt (ungenügende Rechte), nicht mit 401 (ungültiges Token). Um ein App-Token von einem Benutzer-Token zu unterscheiden, zählen die Berechtigungs-Claims: scp kommt nur in delegierten Benutzer-Tokens vor, roles ohne scp heisst App-only, und der optionale Claim idtyp=app sagt es ausdrücklich. Das Token-Format wählt die Registrierung der API selbst (requestedAccessTokenVersion), nicht der Client, der Endpunkt oder der Grant; eine Prüfung, die an einem v1.0-Token scheitert, behebt man also in der Registrierung, nicht durch lockerere Prüfungen."
      },
      "pitfalls": [
        {
          "en": "\"Entra only gives apps a token for my API if they were granted something, so a valid token means permission\" – without assignment required, any app in the tenant can get a role-less token; only roles grant access, and missing roles mean 403.",
          "de": "\"Entra gibt Apps nur ein Token für meine API, wenn ihnen etwas gewährt wurde, also heisst ein gültiges Token Berechtigung\" – ohne verlangte Zuweisung kann jede App im Tenant ein Token ohne Rollen bekommen; Zugriff gibt nur roles, und fehlende Rollen heissen 403."
        },
        {
          "en": "\"How the client authenticated (azpacr), a missing name claim or sub shows that it is an app\" – a confidential client signing in a user has azpacr 2 too, display claims depend on scopes, and sub in an app token is the service principal's object ID; only scp versus roles (or idtyp) is designed for this decision.",
          "de": "\"Wie sich der Client ausgewiesen hat (azpacr), ein fehlender Claim name oder sub zeigen, dass es eine App ist\" – auch ein Confidential Client, der eine Person anmeldet, hat azpacr 2, Anzeige-Claims hängen von den Scopes ab, und sub ist in einem App-Token die Objekt-ID des Service Principals; nur scp gegenüber roles (oder idtyp) ist für diesen Entscheid gedacht."
        }
      ],
      "takeaway": {
        "en": "A valid token proves who is calling; for an app caller only roles prove what it may do, and a genuine token without the role is a 403.",
        "de": "Ein gültiges Token beweist, wer aufruft; bei einem App-Aufrufer beweist nur roles, was er darf, und ein echtes Token ohne die Rolle ist ein 403."
      },
      "deep": {
        "en": "The Expenses API handles a request to /export: (1) It validates signature (Entra's JWKS), iss, aud (its own client ID in v2.0) and exp; a failure here is 401 invalid_token. (2) It checks that the caller is an app: roles present and no scp, or idtyp=app if the optional claim is configured; this keeps users out of the bulk export even if some app holds a delegated permission. (3) It checks that roles contains Expenses.Export; a token from an unrelated app in the tenant (azp f07d…, idtyp app, no roles) passes step 1 and fails here with 403. (4) If such tokens should not be issued at all, the API's admin requires assignment on its enterprise application. (5) A test copy of the API with a new registration rejects the Exporter's token: aud is the App ID URI, iss is https://sts.windows.net/{tenant}/ and the client appears as appid; the registration's requestedAccessTokenVersion is null, which means v1.0, so set it to 2 as in production.",
        "de": "Die Expenses API bearbeitet eine Anfrage an /export: (1) Sie prüft Signatur (JWKS von Entra), iss, aud (in v2.0 ihre eigene Client-ID) und exp; scheitert das, ist es 401 invalid_token. (2) Sie prüft, dass der Aufrufer eine App ist: roles vorhanden und kein scp, oder idtyp=app, falls der optionale Claim eingerichtet ist; das hält Personen vom Massenexport fern, auch wenn irgendeine App eine delegierte Berechtigung hat. (3) Sie prüft, dass roles Expenses.Export enthält; ein Token einer fremden App im Tenant (azp f07d…, idtyp app, keine roles) besteht Schritt 1 und scheitert hier mit 403. (4) Sollen solche Tokens gar nicht erst ausgestellt werden, verlangt der Admin der API für ihre Enterprise Application die Zuweisung. (5) Eine Testkopie der API mit neuer Registrierung lehnt das Token des Exporters ab: aud ist die App-ID-URI, iss ist https://sts.windows.net/{tenant}/, und der Client erscheint als appid; requestedAccessTokenVersion der Registrierung ist null, also v1.0, darum auf 2 setzen wie in der Produktion."
      },
      "lab": [
        {
          "flow": "client-credentials",
          "step": 6
        },
        {
          "flow": "bff",
          "step": 11
        },
        {
          "flow": "on-behalf-of",
          "step": 1
        }
      ],
      "source": "MS Learn: Client credentials flow; MS Learn: Access token claims reference; MS Learn: Optional claims; MS Learn: Access tokens; RFC 6750 §3.1"
    }
  },
  "questions": [
    {
      "id": "CC-01",
      "objective": "L1",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "Which of these tasks is a fit for the client credentials grant?",
        "de": "Welche dieser Aufgaben passt zum Client Credentials Grant?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "A CLI that Mia runs on a server without a browser to list her own reports: no browser there, so the CLI uses its own secret.",
            "de": "Ein CLI, das Mia auf einem Server ohne Browser startet, um ihre eigenen Spesen aufzulisten: kein Browser, also verwendet das CLI sein eigenes Secret."
          },
          "whyNot": {
            "en": "Mia is the subject; without a browser on the server she uses the device code flow, and the CLI is a public client without a secret.",
            "de": "Mia ist das Subjekt; ohne Browser auf dem Server nutzt sie den Device Code Flow, und das CLI ist ein Public Client ohne Secret."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "The Expenses API needs Mia's photo from Graph while answering her request, under her own permissions there.",
            "de": "Die Expenses API braucht Mias Foto aus Graph, während sie ihre Anfrage beantwortet, mit ihren eigenen Berechtigungen dort."
          },
          "whyNot": {
            "en": "that is acting for a signed-in user: On-Behalf-Of.",
            "de": "Das ist Handeln für eine angemeldete Person: On-Behalf-Of."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "A scheduler starts a nightly job that exports all of yesterday's expenses to the finance system, with nobody signed in.",
            "de": "Ein Scheduler startet einen nächtlichen Job, der alle Spesen von gestern ins Finanzsystem exportiert, ohne dass jemand angemeldet ist."
          },
          "correct": true
        },
        {
          "key": "D",
          "text": {
            "en": "The expenses web app on its own server needs to know which employee is approving a report right now, to log it.",
            "de": "Die Spesen-Web-App auf ihrem eigenen Server muss wissen, welche Person gerade einen Bericht freigibt, um es zu protokollieren."
          },
          "whyNot": {
            "en": "identifying a person needs a sign-in; an app-only token contains no user.",
            "de": "Eine Person zu erkennen braucht eine Anmeldung; ein App-only-Token enthält keine Person."
          }
        }
      ],
      "explanation": {
        "en": "Client credentials is for software acting as itself: no person is involved, and what the job may do was decided by an admin beforehand. The question to ask is \"who is the subject of this call?\", not \"is there a browser?\". If a person's identity or permissions matter, a user flow is needed (authorization code, device code or OBO).",
        "de": "Client Credentials ist für Software, die in eigenem Namen handelt: Keine Person ist beteiligt, und was der Job darf, hat vorher ein Admin festgelegt. Die entscheidende Frage ist \"Wer ist das Subjekt dieses Aufrufs?\", nicht \"Gibt es einen Browser?\". Zählen die Identität oder die Rechte einer Person, braucht es einen Ablauf mit Benutzer (Authorization Code, Device Code oder OBO)."
      },
      "lab": [
        {
          "flow": "client-credentials",
          "step": 1
        }
      ],
      "source": "RFC 6749 §4.4; MS Learn: Client credentials flow"
    },
    {
      "id": "CC-02",
      "objective": "L1",
      "type": "single",
      "kind": "reasoning",
      "prompt": {
        "en": "Entra answers the Exporter's token request with an access token only. Why is there no ID token and no refresh token?",
        "de": "Entra beantwortet die Token-Anfrage des Exporters nur mit einem Access Token. Warum gibt es kein ID-Token und kein Refresh Token?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "No user signed in, so there is nobody for an ID token to describe; and the job can simply authenticate again.",
            "de": "Es hat sich niemand angemeldet, also beschreibt ein ID-Token niemanden; und der Job kann sich einfach erneut ausweisen."
          },
          "correct": true
        },
        {
          "key": "B",
          "text": {
            "en": "Because the scope ends in .default; with offline_access added to the scope, Entra would also return a refresh token.",
            "de": "Weil der Scope auf .default endet; mit zusätzlichem offline_access im Scope gäbe Entra auch ein Refresh Token zurück."
          },
          "whyNot": {
            "en": "offline_access is a delegated, user-related scope and has no effect without a user.",
            "de": "offline_access ist ein delegierter, personenbezogener Scope und wirkt ohne Person nicht."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "Because the job uses a certificate; with a client secret Entra returns a refresh token so the secret is sent less often.",
            "de": "Weil der Job ein Zertifikat verwendet; mit einem Client Secret gibt Entra ein Refresh Token zurück, damit das Secret seltener reist."
          },
          "whyNot": {
            "en": "the type of credential does not matter; neither variant gets a refresh token.",
            "de": "Die Art des Nachweises spielt keine Rolle; keine der beiden Varianten bekommt ein Refresh Token."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "Both are withheld for security reasons; the job can fetch its identity data from the userinfo endpoint instead.",
            "de": "Beide werden aus Sicherheitsgründen zurückgehalten; seine Identitätsdaten kann der Job stattdessen am Userinfo-Endpunkt holen."
          },
          "whyNot": {
            "en": "userinfo returns data about a signed-in user; an app has no user to describe.",
            "de": "Userinfo liefert Daten über eine angemeldete Person; eine App hat keine Person, die man beschreiben könnte."
          }
        }
      ],
      "explanation": {
        "en": "An ID token is evidence about a user's sign-in for the client; with no user there is nothing to attest. A refresh token lets a client get new tokens without bothering the user again; a daemon has its own credential and simply repeats the client credentials request when the access token expires. RFC 6749 says a refresh token SHOULD NOT be issued here, and Entra never issues one in this flow.",
        "de": "Ein ID-Token ist für den Client ein Nachweis über die Anmeldung einer Person; ohne Person gibt es nichts zu bezeugen. Ein Refresh Token erlaubt einem Client neue Tokens, ohne die Person erneut zu behelligen; ein Daemon hat seinen eigenen Nachweis und wiederholt einfach die Client-Credentials-Anfrage, wenn das Access Token abläuft. RFC 6749 sagt, dass hier kein Refresh Token ausgestellt werden SOLL (SHOULD NOT), und Entra stellt in diesem Ablauf nie eines aus."
      },
      "lab": [
        {
          "flow": "client-credentials",
          "step": 4
        }
      ],
      "source": "RFC 6749 §4.4.3; MS Learn: Client credentials flow"
    },
    {
      "id": "CC-03",
      "objective": "L1",
      "type": "order",
      "kind": "sequence",
      "prompt": {
        "en": "Put the steps of the nightly export in order.",
        "de": "Bringe die Schritte des nächtlichen Exports in die richtige Reihenfolge."
      },
      "items": [
        {
          "en": "The Exporter signs a client assertion with the private key of its certificate.",
          "de": "Der Exporter signiert eine Client Assertion mit dem privaten Schlüssel seines Zertifikats."
        },
        {
          "en": "It sends grant_type=client_credentials, scope …/.default and the assertion to Entra's token endpoint.",
          "de": "Er schickt grant_type=client_credentials, scope …/.default und die Assertion an den Token-Endpunkt von Entra."
        },
        {
          "en": "Entra checks the signature against the registered certificate and collects the app roles granted by admin consent.",
          "de": "Entra prüft die Signatur gegen das registrierte Zertifikat und sammelt die App-Rollen, die per Admin-Consent gewährt sind."
        },
        {
          "en": "Entra returns an access token, and nothing else.",
          "de": "Entra gibt ein Access Token zurück, und sonst nichts."
        },
        {
          "en": "The Exporter calls GET /export with the token as a bearer token.",
          "de": "Der Exporter ruft GET /export mit dem Token als Bearer Token auf."
        },
        {
          "en": "The API validates the token and checks roles for Expenses.Export before it exports.",
          "de": "Die API prüft das Token und kontrolliert roles auf Expenses.Export, bevor sie exportiert."
        }
      ],
      "explanation": {
        "en": "The flow has just two hops: the client proves itself to Entra and gets a token for itself, then uses it at the API. The proof is created locally first; the permissions in the token are not requested at runtime but collected by Entra from what an admin granted. The API validates and authorizes exactly as for any other token, just with roles instead of scp.",
        "de": "Der Ablauf hat nur zwei Etappen: Der Client weist sich bei Entra aus und bekommt ein Token für sich selbst, dann verwendet er es bei der API. Der Nachweis entsteht zuerst lokal; die Berechtigungen im Token werden nicht zur Laufzeit verlangt, sondern von Entra aus dem gesammelt, was ein Admin gewährt hat. Die API prüft und autorisiert genau wie bei jedem anderen Token, nur mit roles statt scp."
      },
      "whyNot": [
        {
          "en": "Sending the request before signing – the assertion is part of the request body.",
          "de": "Die Anfrage vor dem Signieren schicken – die Assertion ist Teil des Anfrage-Inhalts."
        },
        {
          "en": "Putting a redirect or consent step in the middle – there is no user and no browser; consent was given in advance.",
          "de": "Einen Redirect oder Consent-Schritt einfügen – es gibt keine Person und keinen Browser; der Consent wurde vorher erteilt."
        },
        {
          "en": "Letting the API check roles before validation – claims from an unverified token prove nothing.",
          "de": "Die API roles vor der Prüfung kontrollieren lassen – Claims aus einem ungeprüften Token beweisen nichts."
        }
      ],
      "lab": [
        {
          "flow": "client-credentials",
          "step": 1
        }
      ],
      "source": "RFC 6749 §4.4; MS Learn: Client credentials flow"
    },
    {
      "id": "CC-04",
      "objective": "L2",
      "type": "single",
      "kind": "read",
      "prompt": {
        "en": "Entra rejects this token request from the Exporter. What is wrong?",
        "de": "Entra lehnt diese Token-Anfrage des Exporters ab. Was ist falsch?"
      },
      "code": [
        {
          "lang": "text",
          "text": "POST /8f2c…/oauth2/v2.0/token\ngrant_type=client_credentials\n&client_id=e4b8f1a2-…\n&scope=api://a9e3b4c6-…/Expenses.Export\n&client_assertion_type=urn:ietf:params:oauth:client-assertion-type:jwt-bearer\n&client_assertion=eyJhbGciOiJQUzI1NiIs…"
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "grant_type must be urn:ietf:params:oauth:grant-type:jwt-bearer whenever a client assertion is sent along.",
            "de": "grant_type muss urn:ietf:params:oauth:grant-type:jwt-bearer sein, sobald überhaupt eine Client Assertion mitgeschickt wird."
          },
          "whyNot": {
            "en": "jwt-bearer as grant_type is OBO's grant; here the JWT only authenticates the client, so it goes in client_assertion and the grant stays client_credentials.",
            "de": "jwt-bearer als grant_type ist der Grant von OBO; hier authentifiziert das JWT nur den Client, gehört also in client_assertion, und der Grant bleibt client_credentials."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "The scope must be api://a9e3b4c6-…/.default: an app gets what was granted beforehand, not single permissions.",
            "de": "Der Scope muss api://a9e3b4c6-…/.default lauten: Eine App bekommt das vorher Gewährte, nicht einzelne Berechtigungen."
          },
          "correct": true
        },
        {
          "key": "C",
          "text": {
            "en": "openid is missing from the scope, so Entra cannot tell which tenant the Exporter belongs to and stops.",
            "de": "Im Scope fehlt openid, darum kann Entra nicht erkennen, zu welchem Tenant der Exporter gehört, und bricht ab."
          },
          "whyNot": {
            "en": "openid is for user sign-in; the tenant comes from the URL path.",
            "de": "openid ist für die Anmeldung von Personen; der Tenant ergibt sich aus dem URL-Pfad."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "A client_secret is required in addition to the assertion, because the assertion only names the certificate used.",
            "de": "Zusätzlich zur Assertion ist ein client_secret nötig, weil die Assertion nur das verwendete Zertifikat benennt."
          },
          "whyNot": {
            "en": "the assertion is the complete client authentication; a secret is an alternative, not an addition.",
            "de": "Die Assertion ist die vollständige Client-Authentisierung; ein Secret ist eine Alternative, keine Ergänzung."
          }
        }
      ],
      "explanation": {
        "en": "In the client credentials flow the scope names exactly one resource with the suffix /.default: \"issue a token with all application permissions already granted to me on this resource\". Application permissions are granted by an admin in advance; there is nobody at runtime to consent to a specific one. Entra then puts the granted app roles, here Expenses.Export, into the roles claim.",
        "de": "Im Client-Credentials-Ablauf nennt der Scope genau eine Ressource mit der Endung /.default: \"Stelle ein Token mit allen Application Permissions aus, die mir für diese Ressource schon gewährt sind.\" Application Permissions vergibt ein Admin im Voraus; zur Laufzeit ist niemand da, der einer einzelnen zustimmen könnte. Entra schreibt dann die gewährten App-Rollen, hier Expenses.Export, in den Claim roles."
      },
      "lab": [
        {
          "flow": "client-credentials",
          "step": 2
        }
      ],
      "source": "MS Learn: Client credentials flow; RFC 7523 §2.2"
    },
    {
      "id": "CC-05",
      "objective": "L2",
      "type": "single",
      "kind": "contrast",
      "prompt": {
        "en": "Mia's token for the Expenses API carries `scp: Expenses.ReadWrite`; the Exporter's token carries `roles: [\"Expenses.Export\"]` and no scp. Where do the Exporter's rights come from?",
        "de": "Mias Token für die Expenses API trägt `scp: Expenses.ReadWrite`; das Token des Exporters trägt `roles: [\"Expenses.Export\"]` und kein scp. Woher kommen die Rechte des Exporters?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "From a delegated permission Expenses.Export that the Exporter consented to by itself on its very first run.",
            "de": "Aus einer delegierten Berechtigung Expenses.Export, der der Exporter bei seinem allerersten Lauf selbst zugestimmt hat."
          },
          "whyNot": {
            "en": "a daemon cannot consent to anything, and delegated permissions would appear in scp, not roles.",
            "de": "Ein Daemon kann keinem Consent zustimmen, und delegierte Berechtigungen stünden in scp, nicht in roles."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "From the scope parameter: Entra writes whatever the job requested into roles, and the API decides what to honour.",
            "de": "Aus dem Parameter scope: Entra schreibt, was der Job verlangt hat, in roles, und die API entscheidet, was sie gelten lässt."
          },
          "whyNot": {
            "en": "the scope is only resource/.default; the rights come from what was granted, never from the request.",
            "de": "Der Scope ist nur Ressource/.default; die Rechte kommen aus dem Gewährten, nie aus der Anfrage."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "From the group sg-expenses-approvers, to which an admin added the Exporter's service principal as a member.",
            "de": "Aus der Gruppe sg-expenses-approvers, zu der ein Admin den Service Principal des Exporters als Mitglied hinzugefügt hat."
          },
          "whyNot": {
            "en": "that group is assigned to the user role Expenses.Approver; Expenses.Export comes from a direct grant to the app.",
            "de": "Diese Gruppe ist der Benutzerrolle Expenses.Approver zugewiesen; Expenses.Export kommt aus einer direkten Freigabe an die App."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "From the app role Expenses.Export, which the API offers to applications and an admin granted to the Exporter.",
            "de": "Aus der App-Rolle Expenses.Export, die die API für Anwendungen anbietet und die ein Admin dem Exporter gewährt hat."
          },
          "correct": true
        }
      ],
      "explanation": {
        "en": "An application permission is technically an app role whose allowed member type is \"Applications\"; granting it to a client app with admin consent assigns that role to the client's service principal. Entra copies the assigned roles into the token's roles claim. Delegated permissions (scp) need a user to act for, so an app acting as itself can only hold application permissions.",
        "de": "Eine Application Permission ist technisch eine App-Rolle mit dem erlaubten Mitgliedstyp \"Applications\"; sie einer Client-App per Admin-Consent zu gewähren heisst, diese Rolle dem Service Principal des Clients zuzuweisen. Entra übernimmt die zugewiesenen Rollen in den Claim roles des Tokens. Delegierte Berechtigungen (scp) brauchen eine Person, für die man handelt; eine App, die für sich selbst handelt, kann also nur Application Permissions haben."
      },
      "lab": [
        {
          "flow": "client-credentials",
          "step": 3
        }
      ],
      "source": "MS Learn: Client credentials flow; MS Learn: Access token claims reference"
    },
    {
      "id": "CC-06",
      "objective": "L3",
      "type": "multi",
      "kind": "contrast",
      "prompt": {
        "en": "Why is the certificate (signed client assertion) the stronger choice than a client secret for the Exporter? Select all that apply.",
        "de": "Warum ist das Zertifikat (signierte Client Assertion) für den Exporter die stärkere Wahl als ein Client Secret? Wähle alle zutreffenden."
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Certificates never expire, so the job needs no rotation at all and can never suddenly fail at 2 a.m.",
            "de": "Zertifikate laufen nie ab, der Job braucht also gar keine Rotation und kann nie plötzlich um 2 Uhr nachts ausfallen."
          },
          "whyNot": {
            "en": "certificates have a validity period too and must be renewed and re-registered (see the failure option).",
            "de": "Auch Zertifikate haben eine Gültigkeitsdauer und müssen erneuert und neu registriert werden (siehe Option Fehlerfall)."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "The private key never crosses the network; only a signature does. A secret travels in every token request.",
            "de": "Der private Schlüssel geht nie übers Netz, nur eine Signatur. Ein Secret reist bei jeder Token-Anfrage mit."
          },
          "correct": true
        },
        {
          "key": "C",
          "text": {
            "en": "Entra encrypts the issued access token with the certificate's public key, so only the Exporter can read it at all.",
            "de": "Entra verschlüsselt das ausgestellte Access Token mit dem öffentlichen Schlüssel des Zertifikats, also kann nur der Exporter es überhaupt lesen."
          },
          "whyNot": {
            "en": "the certificate is used only to authenticate the client; the access token is signed by Entra, not encrypted for the client.",
            "de": "Das Zertifikat dient nur der Client-Authentisierung; das Access Token ist von Entra signiert, nicht für den Client verschlüsselt."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "A stolen assertion works only at Entra's token endpoint and only until its short exp; a stolen secret has no such limits.",
            "de": "Eine gestohlene Assertion gilt nur am Token-Endpunkt von Entra und nur bis zu ihrem kurzen exp; ein gestohlenes Secret kennt keine solchen Grenzen."
          },
          "correct": true
        }
      ],
      "explanation": {
        "en": "A secret is a shared password: Entra and the job know the same value, it is sent as it is, and anyone who copies it from a request log, a config file or a repository can act as the job. With a certificate the job proves possession of the private key by signing an assertion bound to Entra's token endpoint (aud) with an expiry only minutes away (exp, set by the job), so what travels is of little value. Both still need lifecycle management; the stronger options remove the stored credential altogether (managed identity, workload identity federation).",
        "de": "Ein Secret ist ein geteiltes Passwort: Entra und der Job kennen denselben Wert, er wird so verschickt, wie er ist, und wer ihn aus einem Anfrage-Log, einer Konfigurationsdatei oder einem Repository kopiert, kann sich als der Job ausgeben. Mit Zertifikat beweist der Job den Besitz des privaten Schlüssels, indem er eine Assertion signiert, die an Entras Token-Endpunkt gebunden ist (aud) und nach wenigen Minuten abläuft (exp, vom Job gesetzt); was reist, ist also wenig wert. Beide brauchen weiterhin eine Lebenszyklus-Verwaltung; noch stärker ist es, den gespeicherten Nachweis ganz abzuschaffen (Managed Identity, Workload Identity Federation)."
      },
      "lab": [
        {
          "flow": "client-credentials",
          "step": 1
        },
        {
          "flow": "client-credentials",
          "step": 1,
          "opts": {
            "credential": "secret"
          }
        }
      ],
      "source": "RFC 7523 §3; MS Learn: Client credentials flow; MS Learn: Certificate credentials"
    },
    {
      "id": "CC-07",
      "objective": "L3",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "The Exporter's certificate was renewed on the server. At 2 a.m. the job fails with `invalid_client` and AADSTS700027 (\"Client assertion contains an invalid signature\"). How should the renewal have been done?",
        "de": "Das Zertifikat des Exporters wurde auf dem Server erneuert. Um 2 Uhr nachts scheitert der Job mit `invalid_client` und AADSTS700027 (\"Client assertion contains an invalid signature\"). Wie hätte die Erneuerung ablaufen sollen?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Upload the new private key to the app registration, because Entra needs that key to verify the new signature.",
            "de": "Den neuen privaten Schlüssel in die App-Registrierung hochladen, weil Entra diesen Schlüssel zur Prüfung der neuen Signatur braucht."
          },
          "whyNot": {
            "en": "the private key never leaves the job; Entra only ever needs the certificate with the public key.",
            "de": "Der private Schlüssel verlässt den Job nie; Entra braucht immer nur das Zertifikat mit dem öffentlichen Schlüssel."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "Upload the new certificate's public part first, keep both registered during the switch, then remove the old one.",
            "de": "Zuerst den öffentlichen Teil des neuen Zertifikats hochladen, beide während des Wechsels registriert lassen, dann das alte entfernen."
          },
          "correct": true
        },
        {
          "key": "C",
          "text": {
            "en": "Nothing needs uploading; Entra fetches the new certificate from the Exporter's JWKS automatically at the next token request.",
            "de": "Hochladen ist nicht nötig; Entra holt das neue Zertifikat bei der nächsten Token-Anfrage automatisch aus der JWKS des Exporters."
          },
          "whyNot": {
            "en": "Entra does not discover client certificates by itself; only registered credentials count (fetching keys is how APIs find Entra's keys, not the reverse).",
            "de": "Entra findet Client-Zertifikate nicht selbst; es zählen nur registrierte Nachweise (Schlüssel abholen ist der Weg, wie APIs Entras Schlüssel finden, nicht umgekehrt)."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "Switch the job to a client secret during every renewal, because secrets cannot cause signature errors at all.",
            "de": "Den Job bei jeder Erneuerung auf ein Client Secret umstellen, weil Secrets überhaupt keine Signaturfehler verursachen können."
          },
          "whyNot": {
            "en": "secrets fail the same way when rotated in one place only (AADSTS7000215), and they are the weaker credential.",
            "de": "Secrets scheitern genauso, wenn sie nur an einem Ort erneuert werden (AADSTS7000215), und sie sind der schwächere Nachweis."
          }
        }
      ],
      "explanation": {
        "en": "Entra can only verify a signature with a public key it already knows; it picks the certificate by its thumbprint (x5t#S256) among those registered on the app. A renewed key whose certificate was never uploaded fails exactly like an impostor's key. An app registration can hold several certificates at once, so the safe order is: register the new one, switch the job, then retire the old one, before the old one expires.",
        "de": "Entra kann eine Signatur nur mit einem öffentlichen Schlüssel prüfen, den es schon kennt; es wählt das Zertifikat über seinen Fingerabdruck (x5t#S256) unter den in der App registrierten. Ein erneuerter Schlüssel, dessen Zertifikat nie hochgeladen wurde, scheitert genau wie der Schlüssel eines Betrügers. Eine App-Registrierung kann mehrere Zertifikate gleichzeitig halten; die sichere Reihenfolge ist also: das neue registrieren, den Job umstellen, das alte ausser Betrieb nehmen, bevor es abläuft."
      },
      "lab": [
        {
          "flow": "client-credentials",
          "step": 1,
          "opts": {
            "failure": "on"
          }
        }
      ],
      "source": "MS Learn: Certificate credentials; MS Learn: Client credentials flow"
    },
    {
      "id": "CC-08",
      "objective": "L4",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "A token reaches the Expenses API's /export endpoint. Signature, iss, aud and exp are all valid. The decoded payload (shortened) shows an app from the same tenant that nobody has granted anything. The API authorizes /export only through the app role Expenses.Export and keeps no list of trusted client IDs. What must the API do?",
        "de": "Ein Token erreicht den Endpunkt /export der Expenses API. Signatur, iss, aud und exp sind alle gültig. Der dekodierte Inhalt (gekürzt) zeigt eine App aus demselben Tenant, der niemand etwas gewährt hat. Die API autorisiert /export nur über die App-Rolle Expenses.Export und führt keine Liste vertrauenswürdiger Client-IDs. Was muss die API tun?"
      },
      "code": [
        {
          "lang": "text",
          "text": "\"aud\":   \"a9e3b4c6-…\",\n\"iss\":   \"https://login.microsoftonline.com/8f2c…/v2.0\",\n\"azp\":   \"f07d2c91-…\",\n\"azpacr\": \"1\",\n\"idtyp\": \"app\",\n\"oid\":   \"4b9e…\"\n(no roles, no scp)"
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Accept it: Entra only issues tokens for the API to apps that were granted a permission on it, so a valid token implies the right.",
            "de": "Annehmen: Entra stellt Tokens für die API nur Apps aus, denen eine Berechtigung darauf gewährt wurde; ein gültiges Token heisst also, dass das Recht besteht."
          },
          "whyNot": {
            "en": "that is the dangerous assumption: without assignment required, any app in the tenant can get a role-less token for the API.",
            "de": "Das ist die gefährliche Annahme: Ohne verlangte Zuweisung kann jede App im Tenant ein Token ohne Rollen für die API bekommen."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "Accept it read-only: an app token without roles gets the API's default, least-privileged access.",
            "de": "Nur lesend annehmen: Ein App-Token ohne roles bekommt den standardmässigen, geringsten Zugriff der API."
          },
          "whyNot": {
            "en": "there is no implicit default; access must come from a granted role, otherwise any app gets in.",
            "de": "Es gibt keinen stillschweigenden Standardzugriff; Zugriff muss aus einer gewährten Rolle kommen, sonst kommt jede App hinein."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "Refuse with 403: a valid token only proves who is calling; without Expenses.Export in roles there is no permission.",
            "de": "Mit 403 ablehnen: Ein gültiges Token beweist nur, wer aufruft; ohne Expenses.Export in roles gibt es keine Berechtigung."
          },
          "correct": true
        },
        {
          "key": "D",
          "text": {
            "en": "Refuse with 401 invalid_token, because an access token without roles or scp is malformed.",
            "de": "Mit 401 invalid_token ablehnen, weil ein Access Token ohne roles oder scp fehlerhaft ist."
          },
          "whyNot": {
            "en": "the token is well-formed and valid; it lacks permissions, which RFC 6750 maps to 403 insufficient_scope.",
            "de": "Das Token ist korrekt aufgebaut und gültig; ihm fehlen Rechte, was RFC 6750 auf 403 insufficient_scope abbildet."
          }
        }
      ],
      "explanation": {
        "en": "Microsoft documents that Entra can issue app-only tokens for an API without a roles claim, to allow ACL-based designs, so APIs must implement their own permission checks. Validation answers \"is this a genuine token for me?\"; authorization answers \"may this caller do this?\", and for this API the answer for an app token comes only from roles (an ACL of client IDs would be the documented alternative). The token is genuine but insufficient, which is a 403, not a 401. If the API should not receive such tokens at all, its admin can require assignment for the API's enterprise application.",
        "de": "Microsoft dokumentiert, dass Entra App-only-Tokens für eine API auch ohne Claim roles ausstellen kann, um ACL-basierte Lösungen zu ermöglichen; APIs müssen also eigene Berechtigungsprüfungen umsetzen. Die Prüfung beantwortet \"Ist das ein echtes Token für mich?\", die Autorisierung \"Darf dieser Aufrufer das?\", und bei dieser API kommt die Antwort für ein App-Token nur aus roles (eine Liste erlaubter Client-IDs wäre die dokumentierte Alternative). Das Token ist echt, aber ungenügend: Das ist ein 403, kein 401. Soll die API solche Tokens gar nicht erst bekommen, kann ihr Admin für die Enterprise Application der API die Zuweisung verlangen."
      },
      "lab": [
        {
          "flow": "client-credentials",
          "step": 6
        }
      ],
      "source": "MS Learn: Client credentials flow; RFC 6750 §3.1"
    },
    {
      "id": "CC-09",
      "objective": "L4",
      "type": "single",
      "kind": "reasoning",
      "prompt": {
        "en": "The bulk export must only be used by apps acting as themselves, never through a user's token. Which check lets the Expenses API reliably tell the Exporter's app token from a user token?",
        "de": "Der Massenexport darf nur von Apps genutzt werden, die für sich selbst handeln, nie über das Token einer Person. Welche Prüfung lässt die Expenses API das App-Token des Exporters verlässlich von einem Benutzer-Token unterscheiden?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "azpacr is 2, because only daemons running unattended authenticate with a certificate.",
            "de": "azpacr ist 2, weil sich nur unbeaufsichtigt laufende Daemons mit einem Zertifikat ausweisen."
          },
          "whyNot": {
            "en": "a confidential client signing in a user has azpacr 2 as well: the BFF's user token in the bff flow shows exactly that.",
            "de": "Auch ein Confidential Client, der eine Person anmeldet, hat azpacr 2: Das Benutzer-Token des BFF im bff-Ablauf zeigt genau das."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "sub equals the Exporter's client ID, while in user tokens sub is the user's object ID.",
            "de": "sub ist gleich der Client-ID des Exporters, während sub in Benutzer-Tokens die Objekt-ID der Person ist."
          },
          "whyNot": {
            "en": "sub in an app-only token is the service principal's object ID (equal to oid in the lab), not the client ID.",
            "de": "sub ist in einem App-only-Token die Objekt-ID des Service Principals (im Lab gleich oid), nicht die Client-ID."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "The name and preferred_username claims are missing, which only ever happens in app tokens.",
            "de": "Die Claims name und preferred_username fehlen, was überhaupt nur bei App-Tokens vorkommt."
          },
          "whyNot": {
            "en": "name and preferred_username depend on the requested scopes and are display data; their absence proves nothing.",
            "de": "name und preferred_username hängen von den verlangten Scopes ab und sind Anzeigedaten; ihr Fehlen beweist nichts."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "roles holds Expenses.Export and scp is absent (idtyp=app says so directly, if configured).",
            "de": "roles enthält Expenses.Export, und scp fehlt (idtyp=app sagt es direkt, falls konfiguriert)."
          },
          "correct": true
        }
      ],
      "explanation": {
        "en": "scp is only included in user (delegated) tokens, while an app-only token carries its permissions in roles; idtyp=app, an optional claim the API can request, states it explicitly. Checking \"roles contains Expenses.Export and no scp\" therefore rules out a user reaching the export through some app's delegated permission. Signals about how the client authenticated or which display claims happen to be missing are not designed for this decision.",
        "de": "scp ist nur in Benutzer-Tokens (delegiert) enthalten, ein App-only-Token trägt seine Berechtigungen in roles; idtyp=app, ein optionaler Claim, den die API verlangen kann, sagt es ausdrücklich. Die Prüfung \"roles enthält Expenses.Export und kein scp\" schliesst also aus, dass eine Person über die delegierte Berechtigung irgendeiner App an den Export gelangt. Hinweise darauf, wie sich der Client ausgewiesen hat oder welche Anzeige-Claims gerade fehlen, sind für diesen Entscheid nicht gedacht."
      },
      "lab": [
        {
          "flow": "client-credentials",
          "step": 7
        },
        {
          "flow": "bff",
          "step": 11
        }
      ],
      "source": "MS Learn: Access token claims reference; MS Learn: Optional claims"
    },
    {
      "id": "CC-10",
      "objective": "L2",
      "type": "single",
      "kind": "diagnose",
      "prompt": {
        "en": "The Exporter gets a second job, archiving. At 01:50 an admin grants it the new application permission Expenses.Archive, with admin consent. At 02:00 the job calls POST /archive and gets 403. The job's log and the decoded token (shortened) show the following. What is the cause?",
        "de": "Der Exporter bekommt eine zweite Aufgabe, das Archivieren. Um 01:50 gewährt ihm ein Admin die neue Application Permission Expenses.Archive, mit Admin-Consent. Um 02:00 ruft der Job POST /archive auf und bekommt 403. Das Log des Jobs und das dekodierte Token (gekürzt) zeigen Folgendes. Was ist die Ursache?"
      },
      "code": [
        {
          "lang": "text",
          "text": "02:00:01  token from cache, acquired 01:30:12, expires 02:47:40\npayload:  { \"aud\": \"a9e3b4c6-…\", \"azp\": \"e4b8f1a2-…\", \"idtyp\": \"app\",\n            \"roles\": [\"Expenses.Export\"] }"
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Admin consent needs up to 24 hours to replicate; until then Entra keeps issuing tokens without the new role, whatever the job does.",
            "de": "Admin-Consent braucht bis zu 24 Stunden zur Verteilung; bis dahin stellt Entra Tokens ohne die neue Rolle aus, egal was der Job tut."
          },
          "whyNot": {
            "en": "the log shows the token was issued at 01:30, before the grant; no replication delay is needed to explain it.",
            "de": "Das Log zeigt, dass das Token um 01:30 ausgestellt wurde, vor der Freigabe; dafür braucht es keine Verteilungsverzögerung."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "The token was issued before the grant; roles are fixed when Entra issues it, so only a new token will carry Expenses.Archive.",
            "de": "Das Token wurde vor der Freigabe ausgestellt; roles stehen beim Ausstellen fest, erst ein neues Token trägt also Expenses.Archive."
          },
          "correct": true
        },
        {
          "key": "C",
          "text": {
            "en": "The scope must now name both permissions explicitly, as in scope=api://a9e3b4c6-…/Expenses.Export Expenses.Archive.",
            "de": "Der Scope muss nun beide Berechtigungen ausdrücklich nennen, etwa scope=api://a9e3b4c6-…/Expenses.Export Expenses.Archive."
          },
          "whyNot": {
            "en": "client credentials always requests resource/.default; Entra then includes every granted role, so naming roles in scope is wrong.",
            "de": "Client Credentials verlangt immer Ressource/.default; Entra nimmt dann jede gewährte Rolle auf, Rollen im Scope zu nennen ist also falsch."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "The API still caches an old JWKS of Entra and therefore ignores roles that were added to the token after its last refresh.",
            "de": "Die API hält noch eine alte JWKS von Entra im Cache und übergeht darum Rollen, die nach ihrer letzten Aktualisierung ins Token kamen."
          },
          "whyNot": {
            "en": "the JWKS only holds Entra's signing keys; it has nothing to do with which roles a token carries.",
            "de": "Die JWKS enthält nur die Signaturschlüssel von Entra; mit den Rollen in einem Token hat sie nichts zu tun."
          }
        }
      ],
      "explanation": {
        "en": "Entra computes roles at the moment it issues a token; the token is a signed snapshot and never changes afterwards. MSAL's AcquireTokenForClient serves app tokens from its application token cache until shortly before they expire, so the job keeps sending the token from 01:30, issued before the grant. The fix is a new token: wait for the cached one to expire, or bypass the cache once (in MSAL.NET with WithForceRefresh). The same delay applies the other way round: removing a role only takes effect with the next token.",
        "de": "Entra berechnet roles in dem Moment, in dem es ein Token ausstellt; das Token ist eine signierte Momentaufnahme und ändert sich danach nie. AcquireTokenForClient von MSAL liefert App-Tokens aus seinem Anwendungs-Token-Cache, bis sie fast abgelaufen sind, der Job schickt also weiter das Token von 01:30, das vor der Freigabe ausgestellt wurde. Die Lösung ist ein neues Token: warten, bis das zwischengespeicherte abläuft, oder den Cache einmal umgehen (in MSAL.NET mit WithForceRefresh). Dieselbe Verzögerung gilt umgekehrt: Eine entzogene Rolle wirkt erst mit dem nächsten Token."
      },
      "lab": [
        {
          "flow": "client-credentials",
          "step": 3
        }
      ],
      "source": "MS Learn: Acquire tokens in a daemon app; MS Learn: Client credentials flow; MS Learn: Access token claims reference"
    },
    {
      "id": "CC-11",
      "objective": "L4",
      "type": "single",
      "kind": "diagnose",
      "prompt": {
        "en": "For a test copy of the Expenses API, a team creates a new app registration (accounts in this organization only) and leaves its token settings at their defaults. The Exporter requests a token with scope=api://7b3e…/.default, and the API's validation, copied from production, rejects it with the log below. What is the cause?",
        "de": "Für eine Testkopie der Expenses API legt ein Team eine neue App-Registrierung an (nur Konten dieser Organisation) und lässt die Token-Einstellungen auf den Standardwerten. Der Exporter verlangt ein Token mit scope=api://7b3e…/.default, und die aus der Produktion kopierte Prüfung der API lehnt es mit dem Log unten ab. Was ist die Ursache?"
      },
      "code": [
        {
          "lang": "text",
          "text": "audience validation failed: aud 'api://7b3e…' does not match '7b3e…'\ntoken: \"iss\": \"https://sts.windows.net/8f2c…/\", \"ver\": \"1.0\", \"appid\": \"e4b8f1a2-…\""
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "The new API's requestedAccessTokenVersion is null, so Entra issues v1.0 tokens, with another iss and the App ID URI as aud.",
            "de": "requestedAccessTokenVersion der neuen API ist null, also stellt Entra v1.0-Tokens aus, mit anderem iss und der App-ID-URI als aud."
          },
          "correct": true
        },
        {
          "key": "B",
          "text": {
            "en": "The Exporter used Entra's v1.0 token endpoint by mistake; asking …/oauth2/v2.0/token instead would return a v2.0 token here.",
            "de": "Der Exporter hat irrtümlich den v1.0-Token-Endpunkt von Entra verwendet; eine Anfrage an …/oauth2/v2.0/token ergäbe ein v2.0-Token."
          },
          "whyNot": {
            "en": "Entra issues either format from either endpoint; the resource's setting decides.",
            "de": "Entra stellt jedes Format an jedem Endpunkt aus; die Einstellung der Ressource entscheidet."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "Client credentials always yields v1.0 tokens, so the API needs a second, looser set of checks just for app-only callers.",
            "de": "Client Credentials liefert immer v1.0-Tokens, die API braucht also für App-only-Aufrufer eine eigene, zweite, lockerere Prüfung."
          },
          "whyNot": {
            "en": "the format does not depend on the grant; the production API receives v2.0 app-only tokens.",
            "de": "Das Format hängt nicht vom Grant ab; die API in der Produktion erhält v2.0-App-only-Tokens."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "The scope named the App ID URI; requesting scope=7b3e…/.default with the client ID instead makes Entra issue a v2.0 token.",
            "de": "Der Scope nannte die App-ID-URI; mit scope=7b3e…/.default, also mit der Client-ID, stellt Entra stattdessen ein v2.0-Token aus."
          },
          "whyNot": {
            "en": "with v1.0 the aud would then be the client ID, but the token stays v1.0 and the issuer check still fails.",
            "de": "Bei v1.0 wäre aud dann die Client-ID, aber das Token bleibt v1.0, und die Prüfung des Ausstellers scheitert weiterhin."
          }
        }
      ],
      "explanation": {
        "en": "The resource, not the client or the endpoint, decides the token format: requestedAccessTokenVersion in the API's manifest, where null and 1 mean v1.0 and 2 means v2.0, and v1.0 is the default for organization-only apps. In v1.0 tokens aud can be the App ID URI used in the request, the issuer is https://sts.windows.net/{tenant}/ and the client appears as appid instead of azp. The fix is to set requestedAccessTokenVersion to 2, as the production API has it, rather than loosening the checks until anything passes.",
        "de": "Nicht der Client und nicht der Endpunkt bestimmen das Token-Format, sondern die Ressource: requestedAccessTokenVersion im Manifest der API, wobei null und 1 v1.0 heissen und 2 v2.0, und v1.0 ist der Standard für Apps nur dieser Organisation. In v1.0-Tokens kann aud die App-ID-URI aus der Anfrage sein, der Aussteller ist https://sts.windows.net/{tenant}/, und der Client erscheint als appid statt azp. Die Lösung ist, requestedAccessTokenVersion auf 2 zu setzen, wie bei der API in der Produktion, statt die Prüfung zu lockern, bis alles durchgeht."
      },
      "lab": [
        {
          "flow": "client-credentials",
          "step": 6
        },
        {
          "flow": "on-behalf-of",
          "step": 1
        }
      ],
      "source": "MS Learn: Access tokens; MS Learn: Access token claims reference"
    },
    {
      "id": "CC-12",
      "objective": "L3",
      "type": "multi",
      "kind": "scenario",
      "prompt": {
        "en": "The Exporter moves to Azure Functions and replaces its certificate with a managed identity. Which statements are correct? Select all that apply.",
        "de": "Der Exporter zieht zu Azure Functions um und ersetzt sein Zertifikat durch eine Managed Identity. Welche Aussagen stimmen? Wähle alle zutreffenden."
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "The job stores no credential any more: it gets tokens from a local endpoint of the platform, and Azure manages the key behind it.",
            "de": "Der Job speichert keinen Nachweis mehr: Er holt Tokens bei einem lokalen Endpunkt der Plattform, und Azure verwaltet den Schlüssel dahinter."
          },
          "correct": true
        },
        {
          "key": "B",
          "text": {
            "en": "Rotation becomes the job's task: it has to renew the managed identity's key before expiry, just as it had to do with the certificate.",
            "de": "Die Rotation wird zur Aufgabe des Jobs: Er muss den Schlüssel der Managed Identity vor dem Ablauf erneuern, genau wie zuvor das Zertifikat."
          },
          "whyNot": {
            "en": "Azure rotates the key itself; removing that chore is a main reason to use a managed identity.",
            "de": "Azure erneuert den Schlüssel selbst; genau diese Arbeit loszuwerden ist ein Hauptgrund für eine Managed Identity."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "Authorization stays: the identity's service principal needs the app role Expenses.Export, and the API still checks roles.",
            "de": "Die Autorisierung bleibt: Der Service Principal der Identität braucht die App-Rolle Expenses.Export, und die API prüft weiterhin roles."
          },
          "correct": true
        },
        {
          "key": "D",
          "text": {
            "en": "The managed identity acts as the developer who deployed the function, so its tokens carry that person's scp instead of any roles.",
            "de": "Die Managed Identity handelt als die Person, die die Function bereitgestellt hat, ihre Tokens tragen also deren scp statt irgendwelcher roles."
          },
          "whyNot": {
            "en": "a managed identity is a workload identity of its own; no person is involved, and its tokens carry roles.",
            "de": "Eine Managed Identity ist eine eigene Workload-Identität; keine Person ist beteiligt, und ihre Tokens tragen roles."
          }
        },
        {
          "key": "E",
          "text": {
            "en": "As no secret exists any more, the API can safely skip the signature check for tokens that were issued to a managed identity.",
            "de": "Weil es kein Secret mehr gibt, kann die API bei Tokens, die an eine Managed Identity ausgestellt wurden, die Signaturprüfung auslassen."
          },
          "whyNot": {
            "en": "every token must be validated; how the client proved itself to Entra changes nothing about the API's checks.",
            "de": "Jedes Token muss geprüft werden; wie sich der Client bei Entra ausgewiesen hat, ändert nichts an den Prüfungen der API."
          }
        }
      ],
      "explanation": {
        "en": "A managed identity changes how the job proves who it is, not what it may do. There is nothing to store or leak: the code asks the platform's local identity endpoint, and Azure creates, holds and rotates the key. Underneath, the identity is a service principal like any other, so the application permission is still an app role assignment (for a managed identity done with PowerShell, the CLI or Graph rather than a consent button), and the API receives an ordinary app-only token with roles and validates it in full. One practical note from Microsoft: role changes for a managed identity can take a while to show up, because its tokens are cached.",
        "de": "Eine Managed Identity ändert, wie sich der Job ausweist, nicht, was er darf. Es gibt nichts zu speichern oder zu verlieren: Der Code fragt den lokalen Identitäts-Endpunkt der Plattform, und Azure erzeugt, verwahrt und erneuert den Schlüssel. Darunter ist die Identität ein Service Principal wie jeder andere, die Application Permission ist also weiterhin eine App-Rollen-Zuweisung (bei einer Managed Identity per PowerShell, CLI oder Graph statt über einen Consent-Knopf), und die API erhält ein gewöhnliches App-only-Token mit roles und prüft es vollständig. Ein praktischer Hinweis von Microsoft: Rollenänderungen bei einer Managed Identity können eine Weile brauchen, bis sie wirken, weil ihre Tokens zwischengespeichert werden."
      },
      "lab": [
        {
          "flow": "client-credentials",
          "step": 1
        }
      ],
      "source": "MS Learn: Managed identities for Azure resources; MS Learn: Assign a managed identity access to an application role"
    },
    {
      "id": "CC-13",
      "objective": "L3",
      "type": "single",
      "kind": "diagnose",
      "prompt": {
        "en": "After a move to a new VM, the Exporter fails every night with the answer below. A test run from a developer's laptop with the same certificate succeeds. The job sets nbf to its current time and exp to ten minutes later. What is the cause?",
        "de": "Nach dem Umzug auf eine neue VM scheitert der Exporter jede Nacht mit der Antwort unten. Ein Testlauf vom Laptop einer Entwicklerin mit demselben Zertifikat gelingt. Der Job setzt nbf auf seine aktuelle Zeit und exp zehn Minuten später. Was ist die Ursache?"
      },
      "code": [
        {
          "lang": "text",
          "text": "\"error\": \"invalid_client\",\n\"error_description\": \"AADSTS700024: Client assertion is not within its valid time range.\n  Current time: 2026-12-17T01:00:05Z, assertion valid from 2026-12-17T01:21:47Z,\n  expiry time of assertion 2026-12-17T01:31:47Z.\""
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "The job signs its assertions ahead of time and queues them, so by the time one is sent Entra considers it too old.",
            "de": "Der Job signiert seine Assertions im Voraus und reiht sie ein, darum hält Entra eine Assertion beim Versand für zu alt."
          },
          "whyNot": {
            "en": "an assertion that is too old would show a current time after its expiry, not before its start.",
            "de": "Eine zu alte Assertion zeigte eine aktuelle Zeit nach ihrem Ablauf, nicht vor ihrem Beginn."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "The job reuses a jti from an earlier run, and Entra reports a replayed assertion as being outside its valid time range.",
            "de": "Der Job verwendet eine jti aus einem früheren Lauf wieder, und Entra meldet eine wiederholte Assertion als ausserhalb ihrer Gültigkeit."
          },
          "whyNot": {
            "en": "the times in the message explain the error completely; a reused jti says nothing about nbf lying in the future.",
            "de": "Die Zeiten in der Meldung erklären den Fehler vollständig; eine wiederverwendete jti sagt nichts darüber, dass nbf in der Zukunft liegt."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "The assertion's aud still names the old VM's host, and Entra reports a wrong audience as a time-range error.",
            "de": "Das aud der Assertion nennt noch den Host der alten VM, und Entra meldet einen falschen Empfänger als Fehler der Gültigkeitsdauer."
          },
          "whyNot": {
            "en": "aud names Entra's token endpoint, never the client's host; it does not change when the job moves.",
            "de": "aud nennt den Token-Endpunkt von Entra, nie den Host des Clients; es ändert sich nicht, wenn der Job umzieht."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "The VM's clock runs about 20 minutes fast: the job stamps nbf in the future, so Entra sees an assertion not yet valid.",
            "de": "Die Uhr der VM geht rund 20 Minuten vor: Der Job setzt nbf in die Zukunft, also sieht Entra eine noch nicht gültige Assertion."
          },
          "correct": true
        }
      ],
      "explanation": {
        "en": "Entra compares its own time with the nbf and exp of the assertion, and the job sets both from its own clock. Here Entra's current time, 01:00:05, lies before \"valid from\", 01:21:47: the assertion is not yet valid, which only happens when the signer's clock is ahead. The laptop with correct time passes, the certificate is fine. The fix is time synchronisation on the VM; a key problem would look different (AADSTS700027, invalid signature).",
        "de": "Entra vergleicht seine eigene Zeit mit nbf und exp der Assertion, und der Job setzt beides nach seiner eigenen Uhr. Hier liegt Entras aktuelle Zeit, 01:00:05, vor \"valid from\", 01:21:47: Die Assertion ist noch nicht gültig, und das geschieht nur, wenn die Uhr des Signierenden vorgeht. Der Laptop mit richtiger Zeit kommt durch, das Zertifikat ist in Ordnung. Die Lösung ist eine Zeitsynchronisation auf der VM; ein Schlüsselproblem sähe anders aus (AADSTS700027, ungültige Signatur)."
      },
      "lab": [
        {
          "flow": "client-credentials",
          "step": 1
        }
      ],
      "source": "Entra-Fehlerreferenz; RFC 7523 §3; MS Learn: Certificate credentials"
    },
    {
      "id": "CC-14",
      "objective": "L1",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "A team builds a desktop tool, installed on 500 employee laptops, that uploads receipts to the Expenses API. To spare the employees any sign-in, it plans client credentials with a certificate shipped in the installer. What is the decisive problem?",
        "de": "Ein Team baut ein Desktop-Tool, das auf 500 Laptops von Mitarbeitenden installiert wird und Belege an die Expenses API hochlädt. Um den Mitarbeitenden jede Anmeldung zu ersparen, plant es Client Credentials mit einem Zertifikat, das im Installer mitkommt. Was ist das entscheidende Problem?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Nothing decisive: unlike a secret, the private key never leaves the laptop, so nobody can pick it up from the network.",
            "de": "Nichts Entscheidendes: Anders als ein Secret verlässt der private Schlüssel den Laptop nie, niemand kann ihn also im Netz abgreifen."
          },
          "whyNot": {
            "en": "the network is not the weak point here; the key lies on 500 devices that the team does not control.",
            "de": "Das Netz ist hier nicht die Schwachstelle; der Schlüssel liegt auf 500 Geräten, die das Team nicht kontrolliert."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "A key on 500 laptops is no secret: anyone can extract it and act as the app, and the API cannot tell who uploaded what.",
            "de": "Ein Schlüssel auf 500 Laptops ist kein Geheimnis: Jeder kann ihn auslesen und als die App handeln, und die API sieht nicht, wer hochlud."
          },
          "correct": true
        },
        {
          "key": "C",
          "text": {
            "en": "Entra issues client credentials tokens only to software that runs in Azure, so the tool would first need a managed identity.",
            "de": "Entra stellt Client-Credentials-Tokens nur Software aus, die in Azure läuft, das Tool bräuchte also zuerst eine eigene Managed Identity."
          },
          "whyNot": {
            "en": "client credentials works from anywhere that can reach Entra; a managed identity is only an option for code running in Azure.",
            "de": "Client Credentials funktioniert überall, wo Entra erreichbar ist; eine Managed Identity ist nur für Code in Azure eine Option."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "Each laptop would need its own admin consent, because application permissions are granted per device, not per app.",
            "de": "Jeder Laptop bräuchte einen eigenen Admin-Consent, weil Application Permissions pro Gerät gewährt werden, nicht pro App."
          },
          "whyNot": {
            "en": "admin consent is granted once per app in a tenant; the real problem is the copied key.",
            "de": "Admin-Consent wird pro App einmal im Tenant erteilt; das eigentliche Problem ist der kopierte Schlüssel."
          }
        }
      ],
      "explanation": {
        "en": "RFC 6749 allows the client credentials grant only for confidential clients, those that can keep their credential secret. Software on 500 user devices is a public client: any local administrator or piece of malware can copy the key, and from then on act as the app with all its app-wide rights, from anywhere. And because an app-only token names no person, the API cannot attribute an upload to an employee. The right design is a user flow for a public client (authorization code with PKCE through the system browser or a broker, where single sign-on avoids most prompts) with a delegated permission.",
        "de": "RFC 6749 erlaubt den Client Credentials Grant nur für Confidential Clients, also solche, die ihren Nachweis geheim halten können. Software auf 500 Geräten von Mitarbeitenden ist ein Public Client: Jeder lokale Administrator und jede Malware kann den Schlüssel kopieren und von da an als die App mit all ihren appweiten Rechten handeln, von überall. Und weil ein App-only-Token keine Person nennt, kann die API einen Upload keiner Person zuordnen. Richtig ist ein Ablauf mit Benutzer für einen Public Client (Authorization Code mit PKCE über den Systembrowser oder einen Broker, wobei Single Sign-on die meisten Abfragen erspart) mit einer delegierten Berechtigung."
      },
      "lab": [
        {
          "flow": "client-credentials",
          "step": 1
        }
      ],
      "source": "RFC 6749 §2.1, §4.4; MS Learn: Client credentials flow"
    }
  ]
};

export default QUIZ;
