// Quiz content (EN/DE): learning objectives, one lesson per objective and the
// question pool. Facts and sources were reviewed; keep both languages in step.
const QUIZ = {
  "id": "cross",
  "prefix": "X",
  "objectives": [
    {
      "id": "L1",
      "text": {
        "en": "Basics: OAuth vs. OpenID Connect, authentication vs. authorization, the four roles, ID, access and refresh tokens; JWT vs. opaque token and token introspection (RFC 7662).",
        "de": "Grundbegriffe: OAuth vs. OpenID Connect, Authentisierung vs. Autorisierung, die vier Rollen, ID-, Access und Refresh Token; JWT vs. opakes Token und Token Introspection (RFC 7662)."
      }
    },
    {
      "id": "L2",
      "text": {
        "en": "Choosing a flow: situation → flow, and why not the obvious alternative (implicit, ROPC, loopback redirect for native apps, BFF vs. SPA, OBO vs. client credentials, federation vs. secret).",
        "de": "Flow-Wahl: Situation → Ablauf, und warum nicht die naheliegende Alternative (Implicit, ROPC, Loopback-Redirect für native Apps, BFF vs. SPA, OBO vs. Client Credentials, Federation vs. Secret)."
      }
    },
    {
      "id": "L3",
      "text": {
        "en": "Permission model: delegated vs. application permissions, scp vs. roles, user and admin consent, one audience per API; why a token is valid for one API only.",
        "de": "Berechtigungsmodell: Delegated vs. Application Permissions, scp vs. roles, User- und Admin-Consent, ein Empfänger pro API; warum ein Token nur für eine API gilt."
      }
    },
    {
      "id": "L4",
      "text": {
        "en": "Bearer vs. sender-constrained: what a stolen bearer token allows; DPoP (RFC 9449) and mTLS-bound tokens (RFC 8705), what they prevent and what they do not.",
        "de": "Bearer vs. sender-gebunden: was ein gestohlenes Bearer Token erlaubt; DPoP (RFC 9449) und mTLS-gebundene Tokens (RFC 8705), was sie verhindern und was nicht."
      }
    },
    {
      "id": "L5",
      "text": {
        "en": "Hardening the authorization request: exact redirect URIs, open redirectors, PAR (RFC 9126), the mix-up attack and the iss parameter (RFC 9207).",
        "de": "Autorisierungsanfrage härten: exakte Redirect-URIs, offene Redirectors, PAR (RFC 9126), Mix-up-Angriff und der Parameter iss (RFC 9207)."
      }
    },
    {
      "id": "L6",
      "text": {
        "en": "Sessions and logout: app session vs. IdP session vs. token lifetime; RP-initiated, front-channel and back-channel logout (OIDC); what logout does not revoke.",
        "de": "Sitzungen und Logout: App-Sitzung vs. IdP-Sitzung vs. Token-Laufzeit; RP-Initiated, Front-Channel und Back-Channel Logout (OIDC); was ein Logout nicht widerruft."
      }
    },
    {
      "id": "L7",
      "text": {
        "en": "Multi-tenant apps and workload identities: issuer and tid checks in multi-tenant APIs; managed identity vs. workload identity federation vs. certificate or secret.",
        "de": "Multi-Tenant und Workload-Identitäten: Prüfung von Issuer und tid bei Multi-Tenant-APIs; Managed Identity vs. Workload Identity Federation vs. Zertifikat oder Secret."
      }
    },
    {
      "id": "L8",
      "text": {
        "en": "Tokens in the browser: storage (memory, web storage, cookie), XSS vs. CSRF, CORS; why a BFF is recommended today.",
        "de": "Tokens im Browser: Speicherort (Arbeitsspeicher, Web Storage, Cookie), XSS vs. CSRF, CORS; warum heute ein BFF empfohlen wird."
      }
    }
  ],
  "lessons": {
    "L1": {
      "title": {
        "en": "OAuth vs. OIDC, and what a token can tell whom",
        "de": "OAuth vs. OIDC, und was ein Token wem sagen kann"
      },
      "core": {
        "en": "OAuth 2.0 answers \"may this app call that API?\" (authorization) with access tokens meant for the resource server, which the client treats as opaque; OpenID Connect builds on it and answers \"who signed in?\" (authentication) with an ID token. The four roles are the resource owner (Mia), the client (the app), the authorization server (Entra) and the resource server (the API); OAuth itself already defines public clients, OIDC adds identity. An ID token is addressed to the client (aud = its client ID) and carries the nonce of this request, so the app can verify that this person has just signed in to it; an access token only proves something to the API it is for, and an app must not read or validate tokens for APIs it does not own (Entra). Access tokens come in two kinds: a JWT (RFC 9068) is self-contained and validated locally with the issuer's keys, but its signature stays valid until exp whatever happens at the server; an opaque token is a reference that the resource server checks by token introspection (RFC 7662), which answers from the server's current state (active true or false). Introspection is for the resource server, not the client, and the endpoint must authorize its callers so that nobody can test guessed or stolen tokens against it.",
        "de": "OAuth 2.0 beantwortet \"Darf diese App jene API aufrufen?\" (Autorisierung) mit Access Tokens, die für den Resource Server bestimmt sind und die der Client als undurchsichtig behandelt; OpenID Connect baut darauf auf und beantwortet \"Wer hat sich angemeldet?\" (Authentisierung) mit einem ID-Token. Die vier Rollen sind Resource Owner (Mia), Client (die App), Authorization Server (Entra) und Resource Server (die API); Public Clients definiert schon OAuth selbst, OIDC ergänzt die Identität. Ein ID-Token ist an den Client adressiert (aud = seine Client-ID) und trägt die nonce dieser Anfrage, so kann die App prüfen, dass sich diese Person gerade bei ihr angemeldet hat; ein Access Token beweist nur der API etwas, für die es bestimmt ist, und eine App soll Tokens für fremde APIs weder lesen noch prüfen (Entra). Access Tokens gibt es in zwei Arten: Ein JWT (RFC 9068) ist in sich geschlossen und wird lokal mit den Schlüsseln des Ausstellers geprüft, aber seine Signatur bleibt bis exp gültig, egal was beim Server geschieht; ein opakes Token ist eine Referenz, die der Resource Server per Token Introspection (RFC 7662) prüft, die aus dem aktuellen Stand des Servers antwortet (active true oder false). Introspection ist für den Resource Server da, nicht für den Client, und der Endpunkt muss seine Aufrufer autorisieren, damit niemand erratene oder gestohlene Tokens daran ausprobieren kann."
      },
      "pitfalls": [
        {
          "en": "\"A successful API call with an access token proves who signed in\" – any app holding a Graph token for Mia could hand it in; the problem is not missing user data (Entra access tokens often contain oid) but that the token was not issued to this app in this sign-in, and session length comes from the app and IdP sessions, not from the ID token.",
          "de": "\"Ein gelungener API-Aufruf mit einem Access Token beweist, wer sich angemeldet hat\" – jede App mit einem Graph-Token für Mia könnte es unterschieben; das Problem sind nicht fehlende Benutzerdaten (Access Tokens von Entra enthalten oft oid), sondern dass das Token nicht dieser App in dieser Anmeldung ausgestellt wurde, und wie lange jemand angemeldet bleibt, bestimmen die Sitzungen von App und IdP, nicht das ID-Token."
        },
        {
          "en": "\"Checking a JWT's signature against the current JWKS reveals a revocation, and opaque means encrypted and client-bound\" – a revocation does not change the signing keys, \"opaque\" only describes the holder's view, and binding to a client needs DPoP or mTLS.",
          "de": "\"Die Prüfung der JWT-Signatur gegen die aktuelle JWKS zeigt einen Widerruf, und opak heisst verschlüsselt und an den Client gebunden\" – ein Widerruf ändert die Signaturschlüssel nicht, \"opak\" beschreibt nur die Sicht des Besitzers, und eine Bindung an den Client braucht DPoP oder mTLS."
        }
      ],
      "takeaway": {
        "en": "The ID token tells the app who just signed in to it, the access token tells one API what the app may do, and only an API that asks the server (introspection) sees a revocation before exp.",
        "de": "Das ID-Token sagt der App, wer sich gerade bei ihr angemeldet hat, das Access Token sagt einer API, was die App darf, und nur eine API, die den Server fragt (Introspection), sieht einen Widerruf vor exp."
      },
      "deep": {
        "en": "(1) An internal Example Corp portal treats a successful call to Graph's /me as \"signed in\"; an attacker who got Mia's Graph token from any other app hands it in, and /me still succeeds. (2) With OIDC the portal sends a nonce, receives an ID token signed by Entra with aud = the portal's client ID and that nonce, and checks both; a token from elsewhere fails. (3) A partner API receives opaque tokens and asks its authorization server's introspection endpoint, authenticating itself; after a revocation the next answer is active: false (unless the API caches answers, then only when the cache entry expires). (4) The Expenses API validates Entra's JWTs locally, without a call per request, and accepts a revoked token until exp; that is why access tokens are short-lived. (5) The client in both cases learns expires_in and scope from the token response and never introspects its own tokens.",
        "de": "(1) Ein internes Portal von Example Corp wertet einen gelungenen Aufruf von /me bei Graph als \"angemeldet\"; ein Angreifer, der Mias Graph-Token aus irgendeiner anderen App hat, schiebt es unter, und /me gelingt trotzdem. (2) Mit OIDC schickt das Portal eine nonce, erhält ein von Entra signiertes ID-Token mit aud = Client-ID des Portals und dieser nonce und prüft beides; ein Token von anderswo scheitert. (3) Eine Partner-API erhält opake Tokens und fragt den Introspection-Endpunkt ihres Authorization Servers, wobei sie sich ausweist; nach einem Widerruf lautet die nächste Antwort active: false (ausser die API speichert Antworten zwischen, dann erst nach Ablauf des Cache-Eintrags). (4) Die Expenses API prüft die JWTs von Entra lokal, ohne Aufruf pro Anfrage, und nimmt ein widerrufenes Token bis exp an; darum sind Access Tokens kurzlebig. (5) Der Client erfährt in beiden Fällen expires_in und scope aus der Token-Antwort und schickt seine eigenen Tokens nie an die Introspection."
      },
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 11
        },
        {
          "flow": "refresh-token",
          "step": 3
        },
        {
          "overview": true
        }
      ],
      "source": "RFC 6749 §1.1, §1.4, §2.1; OIDC Core §1, §2, §3.1.3.7; RFC 7662 §1, §2.1, §2.2, §4; RFC 9068 §1, §4; MS Learn: Auth code flow"
    },
    "L2": {
      "title": {
        "en": "Choosing a flow: two questions decide",
        "de": "Flow-Wahl: zwei Fragen entscheiden"
      },
      "core": {
        "en": "Two questions decide the flow: is a person involved, and where can a credential or token be kept safely? No person: client credentials, ideally without a stored secret (certificate, managed identity, or federation for pipelines). A person in a browser app: authorization code + PKCE, and for a browser app with its own server and sensitive data a BFF, which RFC 10017 strongly recommends for business and sensitive applications; a person in a native or desktop app: the system browser with code + PKCE and a loopback redirect (RFC 8252), or on Entra the OS broker; a person on a device without a usable browser: device code; an API acting for the signed-in user: OBO. RFC 8252 requires an external user agent and forbids embedded WebViews for sign-in, because the hosting app can read keystrokes and cookies, users learn to type passwords into app windows, and single sign-on with the browser is lost. Two grants are off the table: implicit puts tokens into the URL (a SPA can redeem a code itself, with PKCE, via CORS), and ROPC has the app collect the password in a single back-channel request with no step in which Entra can talk to the user, so it fails as soon as MFA is required and RFC 9700 says it must not be used.",
        "de": "Zwei Fragen entscheiden den Ablauf: Ist eine Person beteiligt, und wo lässt sich ein Credential oder Token sicher aufbewahren? Keine Person: Client Credentials, am besten ohne gespeichertes Secret (Zertifikat, Managed Identity oder Federation für Pipelines). Eine Person in einer Browser-App: Authorization Code + PKCE, und für eine Browser-App mit eigenem Server und heiklen Daten ein BFF, das RFC 10017 für Geschäfts- und heikle Anwendungen ausdrücklich empfiehlt; eine Person in einer nativen oder Desktop-App: der Systembrowser mit Code + PKCE und Loopback-Redirect (RFC 8252) oder bei Entra der Broker des Betriebssystems; eine Person an einem Gerät ohne brauchbaren Browser: Device Code; eine API, die für die angemeldete Person handelt: OBO. RFC 8252 verlangt einen externen User Agent und verbietet eingebettete WebViews für die Anmeldung, weil die beherbergende App Tastatureingaben und Cookies lesen kann, Benutzer sich an Passwörter in App-Fenstern gewöhnen und das Single Sign-on mit dem Browser verloren geht. Zwei Grants fallen weg: Implicit legt Tokens in die URL (eine SPA kann einen Code selbst einlösen, mit PKCE, über CORS), und bei ROPC sammelt die App das Passwort in einer einzigen Back-Channel-Anfrage ein, ohne Schritt, in dem Entra mit der Person reden kann; es scheitert also, sobald MFA verlangt wird, und RFC 9700 sagt, es darf nicht verwendet werden."
      },
      "pitfalls": [
        {
          "en": "\"ROPC can be rescued: send the MFA code along, exempt the tool from MFA, or switch it to client credentials\" – the grant has no MFA parameter, an exemption weakens MFA while the app still sees passwords, and client credentials loses the user and reaches every user's data.",
          "de": "\"ROPC lässt sich retten: den MFA-Code mitschicken, das Tool von MFA ausnehmen oder auf Client Credentials umstellen\" – der Grant kennt keinen MFA-Parameter, eine Ausnahme schwächt MFA, während die App weiter Passwörter sieht, und Client Credentials verliert die Person und erreicht die Daten aller Benutzer."
        },
        {
          "en": "\"An API that is a confidential client can use client credentials to act for Mia\" – acting for a user is OBO, which keeps her as the user and limits access to her rights.",
          "de": "\"Eine API, die ein Confidential Client ist, kann mit Client Credentials für Mia handeln\" – für eine Person handeln ist OBO, das sie als Benutzerin behält und den Zugriff auf ihre Rechte begrenzt."
        }
      ],
      "takeaway": {
        "en": "Pick the flow by asking who the subject is and where secrets can live: no user means client credentials, a user means a redirect-based flow in a real browser (or device code without one), and never implicit or ROPC.",
        "de": "Den Ablauf wählt man mit den Fragen, wer das Subjekt ist und wo Geheimnisse sicher liegen: keine Person heisst Client Credentials, eine Person heisst ein Redirect-Ablauf in einem echten Browser (oder Device Code ohne Browser), und nie Implicit oder ROPC."
      },
      "deep": {
        "en": "Migrating an old Expenses reporting tool on employees' laptops: (1) Today it asks for the password in its own window and sends grant_type=password to Entra. (2) Example Corp introduces a Conditional Access policy requiring MFA; every sign-in now fails with invalid_grant and AADSTS50076, because the request has no step where Entra could prompt for MFA. (3) The fix is not an exception and not client credentials, but authorization code + PKCE in the system browser: the tool opens the browser, Entra runs sign-in and MFA itself, and the tool never sees the password. (4) The tool receives the code on http://127.0.0.1:{port} with a port chosen at runtime (the server accepts any port for loopback), or on Windows via the OS broker. (5) The tool stays a public client: a secret in the installer would be readable by every user, so PKCE is mandatory and no secret is used.",
        "de": "Ein altes Spesen-Reporting-Tool auf den Laptops der Mitarbeitenden umstellen: (1) Heute fragt es das Passwort in einem eigenen Fenster ab und schickt grant_type=password an Entra. (2) Example Corp führt eine Conditional-Access-Richtlinie mit MFA-Pflicht ein; jede Anmeldung scheitert jetzt mit invalid_grant und AADSTS50076, weil die Anfrage keinen Schritt hat, in dem Entra MFA verlangen könnte. (3) Die Lösung ist weder eine Ausnahme noch Client Credentials, sondern Authorization Code + PKCE im Systembrowser: Das Tool öffnet den Browser, Entra führt Anmeldung und MFA selbst durch, und das Tool sieht das Passwort nie. (4) Das Tool erhält den Code auf http://127.0.0.1:{port} mit einem zur Laufzeit gewählten Port (der Server nimmt für Loopback jeden Port an) oder unter Windows über den Broker des Betriebssystems. (5) Das Tool bleibt ein Public Client: Ein Secret im Installer könnte jede Person lesen, also ist PKCE Pflicht, und ein Secret gibt es nicht."
      },
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 4
        },
        {
          "overview": true
        }
      ],
      "source": "RFC 8252 §5, §7.3, §8.12; RFC 9700 §2.1.2, §2.4; RFC 6749 §2.1, §4.4; RFC 8628 §1; RFC 10017 §6.1.4.3; MS Learn: ROPC; MS Learn: OBO flow; MS Learn: AADSTS error codes"
    },
    "L3": {
      "title": {
        "en": "scp vs. roles, consent, and one audience per token",
        "de": "scp vs. roles, Consent und ein Empfänger pro Token"
      },
      "core": {
        "en": "A delegated permission lets an app act for a signed-in user and arrives in scp; the resource then applies the user's own rights on top, so the effective access is the overlap of the app's permission and what the user may do. An application permission lets an app act as itself, arrives in roles and reaches everything the permission covers, and only an admin can grant it. Consent decides who has to agree (each user, or an admin once for the whole organization), not how far access reaches; the token is still issued for the user (their oid) and never carries the rights of the admin who consented. Every access token is for exactly one API, named in aud, and an API must reject tokens addressed to anyone else (invalid_token), or any token of any app would open it. At Entra each token request yields a token for one resource: if a refresh request lists scopes of several resources, Entra issues the token for the resource of the first scope (Entra-specific), so the client makes one token request per API, while one /authorize request may still collect consent for several APIs and the refresh token works across all of them.",
        "de": "Eine delegierte Berechtigung lässt eine App für eine angemeldete Person handeln und kommt in scp an; die Ressource wendet zusätzlich die eigenen Rechte der Person an, wirksam ist also die Schnittmenge aus der Berechtigung der App und dem, was die Person darf. Eine Application Permission lässt eine App für sich selbst handeln, kommt in roles an und erreicht alles, was die Berechtigung umfasst, und nur ein Admin kann sie erteilen. Der Consent entscheidet, wer zustimmen muss (jede Person oder ein Admin einmal für die ganze Organisation), nicht wie weit der Zugriff reicht; das Token wird weiterhin für die Person ausgestellt (ihre oid) und trägt nie die Rechte des Admins, der zugestimmt hat. Jedes Access Token gilt für genau eine API, genannt in aud, und eine API muss Tokens für andere Empfänger ablehnen (invalid_token), sonst würde jedes Token jeder App sie öffnen. Bei Entra ergibt jeder Token-Request ein Token für eine Ressource: Nennt ein Refresh-Request Scopes mehrerer Ressourcen, stellt Entra das Token für die Ressource des ersten Scopes aus (Entra-spezifisch); der Client macht also einen Token-Request pro API, während eine einzige Anfrage an /authorize trotzdem den Consent für mehrere APIs einholen darf und das Refresh Token für alle gilt."
      },
      "pitfalls": [
        {
          "en": "\"The suffix .All plus admin consent lifts the limit of the user's own rights\" – .All describes the range of the permission; a delegated permission never reaches beyond the user, only the application permission reaches all data.",
          "de": "\"Das Suffix .All plus Admin Consent hebt die Grenze der eigenen Rechte der Person auf\" – .All beschreibt die Reichweite der Berechtigung; eine delegierte Berechtigung reicht nie über die Person hinaus, nur die Application Permission erreicht alle Daten."
        },
        {
          "en": "\"If the token came for the wrong API, consent was missing, or the API should accept both audiences\" – missing consent ends in an error such as consent_required, and accepting another API's audience defeats audience restriction; the order of the scopes decided.",
          "de": "\"Kam das Token für die falsche API, fehlte der Consent, oder die API soll beide Empfänger annehmen\" – fehlender Consent endet in einem Fehler wie consent_required, und die Audience einer anderen API anzunehmen, hebelt die Empfängerbindung aus; entschieden hat die Reihenfolge der Scopes."
        }
      ],
      "takeaway": {
        "en": "scp means \"this app, for this user, within the user's rights\", roles means \"this app on its own\", and every access token is for one API only.",
        "de": "scp heisst \"diese App, für diese Person, innerhalb ihrer Rechte\", roles heisst \"diese App für sich allein\", und jedes Access Token gilt nur für eine API."
      },
      "deep": {
        "en": "(1) An admin grants tenant-wide admin consent for the delegated Graph permission Files.Read.All to the app \"Example Search\". (2) Leo, an ordinary employee, uses the app; he is not asked for consent, and his token carries scp Files.Read.All and his own oid. (3) Graph applies Leo's rights: the app reads only files Leo himself may open; with the application permission Files.Read.All (roles, no user) it could read any file in the tenant. (4) Separately, the Expenses SPA renews its tokens with one refresh request listing https://graph.microsoft.com/User.Read first and Expenses.ReadWrite second. (5) Entra issues a token for Graph (aud 00000003-…, scp User.Read), and the Expenses API rightly answers 401 invalid_token. (6) The fix is two token requests, one per API, each with that API's scopes only.",
        "de": "(1) Ein Admin erteilt der App \"Example Search\" einen Admin Consent für den ganzen Tenant für die delegierte Graph-Berechtigung Files.Read.All. (2) Leo, ein gewöhnlicher Mitarbeiter, benutzt die App; er wird nicht um Zustimmung gefragt, und sein Token trägt scp Files.Read.All und seine eigene oid. (3) Graph wendet Leos Rechte an: Die App liest nur Dateien, die Leo selbst öffnen darf; mit der Application Permission Files.Read.All (roles, ohne Person) könnte sie jede Datei im Tenant lesen. (4) Unabhängig davon erneuert die Expenses-SPA ihre Tokens mit einem Refresh-Request, der zuerst https://graph.microsoft.com/User.Read und dann Expenses.ReadWrite nennt. (5) Entra stellt ein Token für Graph aus (aud 00000003-…, scp User.Read), und die Expenses API antwortet zu Recht mit 401 invalid_token. (6) Die Lösung sind zwei Token-Requests, einer pro API, jeder nur mit den Scopes dieser API."
      },
      "lab": [
        {
          "flow": "on-behalf-of",
          "step": 4
        },
        {
          "flow": "client-credentials",
          "step": 3
        },
        {
          "flow": "auth-code-pkce",
          "step": 11
        }
      ],
      "source": "MS Learn: Permissions and consent overview; MS Learn: Access token claims reference; MS Learn: Auth code flow; RFC 9700 §2.3; RFC 6750 §3.1"
    },
    "L4": {
      "title": {
        "en": "Bearer tokens are cash; sender-constrained tokens need the key",
        "de": "Bearer Tokens sind Bargeld, sender-gebundene Tokens brauchen den Schlüssel"
      },
      "core": {
        "en": "A bearer token works like cash: whoever has a copy, from a log or a proxy, can use it until exp (RFC 6750). Sender-constrained tokens are bound to a key the client holds, so a stolen copy without the key is useless. With DPoP (RFC 9449, application layer) the authorization server writes the thumbprint of the client's public key into cnf.jkt, and every request needs a fresh proof JWT signed by the client with its private key, covering method (htm), URL (htu), time (iat), a unique ID (jti) and the hash of the access token (ath); the token goes in Authorization with the scheme DPoP, the proof in the DPoP header, and the resource server checks all of it. With mTLS-bound tokens (RFC 8705, transport layer) cnf holds the client certificate's thumbprint (x5t#S256), which the API compares with the certificate presented in the TLS handshake. The limits: neither encrypts the token (it stays readable), neither stops code running inside the client, such as XSS, from having the key sign fresh proofs while the page is open, and neither replaces audience restriction, which RFC 9700 recommends in addition.",
        "de": "Ein Bearer Token funktioniert wie Bargeld: Wer eine Kopie hat, aus einem Log oder einem Proxy, kann es bis exp benutzen (RFC 6750). Sender-gebundene Tokens sind an einen Schlüssel des Clients gebunden, eine gestohlene Kopie ohne den Schlüssel ist also nutzlos. Bei DPoP (RFC 9449, Anwendungsebene) schreibt der Authorization Server den Fingerabdruck des öffentlichen Schlüssels des Clients in cnf.jkt, und jede Anfrage braucht einen frischen Proof-JWT, den der Client mit seinem Private Key signiert und der Methode (htm), URL (htu), Zeit (iat), eine eindeutige ID (jti) und den Hash des Access Tokens (ath) abdeckt; das Token steht mit dem Schema DPoP in Authorization, der Proof im DPoP-Header, und der Resource Server prüft alles. Bei mTLS-gebundenen Tokens (RFC 8705, Transportebene) enthält cnf den Fingerabdruck des Client-Zertifikats (x5t#S256), den die API mit dem im TLS-Handshake vorgelegten Zertifikat vergleicht. Die Grenzen: Keines von beiden verschlüsselt das Token (es bleibt lesbar), keines hindert Code im Client, etwa XSS, daran, den Schlüssel frische Proofs signieren zu lassen, solange die Seite offen ist, und keines ersetzt die Empfängerbindung, die RFC 9700 zusätzlich empfiehlt."
      },
      "pitfalls": [
        {
          "en": "\"A DPoP proof must be signed by the authorization server, or DPoP encrypts the token\" – the client signs the proof with its own key by design, and the binding is the comparison of that key with cnf.jkt; nothing is encrypted.",
          "de": "\"Ein DPoP-Proof muss vom Authorization Server signiert sein, oder DPoP verschlüsselt das Token\" – der Client signiert den Proof absichtlich mit seinem eigenen Schlüssel, und die Bindung ist der Vergleich dieses Schlüssels mit cnf.jkt; verschlüsselt wird nichts."
        },
        {
          "en": "\"DPoP with a non-extractable key stops XSS, and a bound token needs no audience\" – injected script can still have the browser sign new proofs, and sender binding and audience restriction protect against different things.",
          "de": "\"DPoP mit nicht exportierbarem Schlüssel stoppt XSS, und ein gebundenes Token braucht keinen Empfänger\" – eingeschleustes Script kann den Browser weiterhin neue Proofs signieren lassen, und Senderbindung und Empfängerbindung schützen vor Verschiedenem."
        }
      ],
      "takeaway": {
        "en": "A bearer token is usable by whoever holds it, a sender-constrained token only together with the client's private key, which stops replay of stolen copies but not malicious code inside the client.",
        "de": "Ein Bearer Token kann jeder benutzen, der es hat, ein sender-gebundenes Token nur zusammen mit dem Private Key des Clients; das stoppt die Wiederverwendung gestohlener Kopien, aber nicht bösartigen Code im Client."
      },
      "deep": {
        "en": "In a test setup the Expenses API accepts DPoP-bound tokens. (1) The client's request GET /reports carries the token (cnf.jkt = thumbprint of its key) and a proof with htm GET, htu …/reports, iat, jti and ath. (2) A proxy logs both headers; an attacker copies them. (3) He sends POST /reports/42/approve with the copied token and proof; signature, jwk match with cnf.jkt and iat are fine. (4) The API compares htm and htu with the actual request: POST and /reports/42/approve do not match, so it answers 401 invalid_dpop_proof. (5) Replaying the identical GET within the short iat window is caught if the API remembers jti values; outside it, iat fails. (6) A new valid proof would need the private key, which the attacker does not have; a plain bearer token from the same log would simply have worked until exp.",
        "de": "In einer Testumgebung akzeptiert die Expenses API DPoP-gebundene Tokens. (1) Die Anfrage GET /reports des Clients trägt das Token (cnf.jkt = Fingerabdruck seines Schlüssels) und einen Proof mit htm GET, htu …/reports, iat, jti und ath. (2) Ein Proxy protokolliert beide Header; ein Angreifer kopiert sie. (3) Er schickt POST /reports/42/approve mit dem kopierten Token und Proof; Signatur, Übereinstimmung von jwk mit cnf.jkt und iat stimmen. (4) Die API vergleicht htm und htu mit der tatsächlichen Anfrage: POST und /reports/42/approve passen nicht, also antwortet sie 401 invalid_dpop_proof. (5) Eine identische Wiederholung des GET im kurzen iat-Fenster erkennt die API, wenn sie jti-Werte speichert; ausserhalb scheitert iat. (6) Ein neuer gültiger Proof bräuchte den Private Key, den der Angreifer nicht hat; ein einfaches Bearer Token aus demselben Log hätte dagegen bis exp funktioniert."
      },
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 13
        }
      ],
      "source": "RFC 6750 §1.2; RFC 9449 §1, §4.2, §4.3, §6.1, §7.1, §11.1, §11.4; RFC 8705 §3, §3.1; RFC 9700 §2.2.1, §2.3"
    },
    "L5": {
      "title": {
        "en": "Hardening the authorization request: redirects, PAR, mix-up",
        "de": "Die Autorisierungsanfrage härten: Redirects, PAR, Mix-up"
      },
      "core": {
        "en": "Exact redirect URI matching is the base, but RFC 9700 also forbids clients and authorization servers to expose open redirectors (URLs that forward the browser to any address): as soon as any redirect check somewhere is looser, an attacker can route the authorization response through the redirector to his own server, so a forwarding page needs an allow list or relative paths only. Pushed authorization requests (PAR, RFC 9126) move the authorization parameters out of the browser URL: the client POSTs them to the PAR endpoint with client authentication, the server validates them before any user interaction and answers 201 with a short-lived, single-use request_uri, and the browser goes to /authorize with only client_id and request_uri. In a mix-up attack a client that uses several authorization servers receives the code correctly but then sends it, with its code_verifier, to the wrong token endpoint, because it cannot tell which server produced the response; state and PKCE do not help, and exact redirect URIs do not either. RFC 9207 adds the iss parameter to the authorization response, which the client compares with the issuer it asked before redeeming the code; RFC 9700 allows a distinct redirect URI per server as the defence only where iss is not available. Entra's discovery document does not announce the iss parameter, so a client using Entra next to other authorization servers needs a distinct redirect URI per server.",
        "de": "Der exakte Abgleich der Redirect-URI ist die Grundlage, aber RFC 9700 verbietet Clients und Authorization Servern ausserdem offene Redirectors (URLs, die den Browser an beliebige Adressen weiterleiten): Sobald irgendwo eine Redirect-Prüfung lockerer ist, kann ein Angreifer die Autorisierungsantwort über den Redirector zu seinem eigenen Server lenken; eine Weiterleitungsseite braucht also eine Zulassungsliste oder nur relative Pfade. Pushed Authorization Requests (PAR, RFC 9126) holen die Autorisierungsparameter aus der Browser-URL: Der Client schickt sie per POST mit Client-Authentisierung an den PAR-Endpunkt, der Server prüft sie vor jeder Benutzerinteraktion und antwortet mit 201 und einer kurzlebigen, nur einmal gültigen request_uri, und der Browser geht nur mit client_id und request_uri zu /authorize. Beim Mix-up-Angriff erhält ein Client, der mehrere Authorization Server nutzt, den Code korrekt, schickt ihn aber samt code_verifier an den falschen Token-Endpunkt, weil er nicht erkennen kann, welcher Server die Antwort erzeugt hat; state und PKCE helfen nicht, exakte Redirect-URIs ebenso wenig. RFC 9207 ergänzt die Autorisierungsantwort um den Parameter iss, den der Client vor dem Einlösen mit dem angefragten Aussteller vergleicht; eine eigene Redirect-URI pro Server lässt RFC 9700 als Abwehr nur zu, wo iss nicht verfügbar ist. Das Discovery-Dokument von Entra kündigt den Parameter iss nicht an; ein Client, der Entra neben anderen Authorization Servern nutzt, braucht also pro Server eine eigene Redirect-URI."
      },
      "pitfalls": [
        {
          "en": "\"Our redirect URI is exact and we use PKCE, so an open redirector is not an OAuth problem\" – exact matching protects only as long as every check stays exact, and registering the forwarding page or allowing only https targets makes nothing safer.",
          "de": "\"Unsere Redirect-URI ist exakt und wir nutzen PKCE, also ist ein offener Redirector kein OAuth-Problem\" – der exakte Abgleich schützt nur, solange jede Prüfung exakt bleibt, und die Weiterleitungsseite zu registrieren oder nur https-Ziele zu erlauben, macht nichts sicherer."
        },
        {
          "en": "\"state or PKCE stops mix-up\" – the attacker passes state through unchanged, and the client itself hands code and verifier to the attacker's endpoint, so a public client's code can then be redeemed at the honest server.",
          "de": "\"state oder PKCE stoppt Mix-up\" – der Angreifer reicht state unverändert weiter, und der Client selbst übergibt Code und Verifier an den Endpunkt des Angreifers; der Code eines Public Clients lässt sich dann beim ehrlichen Server einlösen."
        }
      ],
      "takeaway": {
        "en": "Lock down where the response may go (exact redirect URIs, no open redirectors), what the request may say (PAR), and where it came from (iss, or a distinct redirect URI per server where iss is not offered, as with Entra).",
        "de": "Festlegen, wohin die Antwort darf (exakte Redirect-URIs, keine offenen Redirectors), was die Anfrage sagen darf (PAR) und woher sie kam (iss, oder eine eigene Redirect-URI pro Server, wo iss nicht angeboten wird, wie bei Entra)."
      },
      "deep": {
        "en": "A confidential web client of Example Corp at an authorization server that supports PAR and sends iss: (1) The client POSTs redirect_uri, scope, state and code_challenge to the PAR endpoint and authenticates itself. (2) The server validates the request and answers 201 with a short-lived request_uri and expires_in. (3) The client sends the browser to /authorize with only client_id and request_uri; the browser can neither read nor change the parameters. (4) The user signs in; the server redirects back with code, state and iss. (5) The client checks iss against the server it asked and state against the browser session, and only then redeems the code with client authentication and its code_verifier. Checking iss after the redemption would be too late, because the code may already have gone to the wrong token endpoint.",
        "de": "Ein Confidential Web Client von Example Corp an einem Authorization Server, der PAR unterstützt und iss mitschickt: (1) Der Client schickt redirect_uri, scope, state und code_challenge per POST an den PAR-Endpunkt und weist sich aus. (2) Der Server prüft die Anfrage und antwortet mit 201, einer kurzlebigen request_uri und expires_in. (3) Der Client schickt den Browser nur mit client_id und request_uri zu /authorize; der Browser kann die Parameter weder lesen noch ändern. (4) Die Person meldet sich an; der Server leitet mit code, state und iss zurück. (5) Der Client prüft iss gegen den angefragten Server und state gegen die Browser-Sitzung und löst erst dann den Code mit Client-Authentisierung und seinem code_verifier ein. iss erst nach der Einlösung zu prüfen, wäre zu spät, weil der Code dann schon beim falschen Token-Endpunkt gelandet sein kann."
      },
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 4
        }
      ],
      "source": "RFC 9700 §2.1, §4.1.2, §4.4.1, §4.4.2, §4.11.1; RFC 9126 §1, §2.1, §2.2, §4; RFC 9207 §2, §2.4; Entra OpenID-Discovery-Dokument"
    },
    "L6": {
      "title": {
        "en": "Three layers: app session, IdP session, tokens",
        "de": "Drei Ebenen: App-Sitzung, IdP-Sitzung, Tokens"
      },
      "core": {
        "en": "A signed-in user lives on three layers: the app's session (for example the BFF's cookie), the identity provider's session (Entra's own cookie at login.microsoftonline.com, which makes single sign-on work) and the tokens (access tokens until exp, refresh tokens until revoked or expired). Deleting the app's cookie ends only the first layer: the next /authorize passes through Entra's single sign-on and returns a fresh code without a prompt. OIDC RP-initiated logout ends the second layer: the app sends the browser to the provider's end_session_endpoint with id_token_hint and a registered post_logout_redirect_uri. The provider then has to tell the other apps, because it cannot clear their cookies: front-channel logout goes through the user's browser (hidden iframes, unreliable when third-party cookies are blocked), back-channel logout sends a signed logout token directly to each app's registered back-channel logout URI. Logout ends sessions but does not recall self-contained access tokens, which stay valid until exp; the specs only say refresh tokens issued without offline_access should be revoked.",
        "de": "Eine angemeldete Person lebt auf drei Ebenen: der Sitzung der App (etwa das Cookie des BFF), der Sitzung des Identity Providers (das eigene Cookie von Entra auf login.microsoftonline.com, das Single Sign-on ermöglicht) und den Tokens (Access Tokens bis exp, Refresh Tokens bis zu Widerruf oder Ablauf). Das Cookie der App zu löschen, beendet nur die erste Ebene: Das nächste /authorize läuft über das Single Sign-on von Entra und liefert ohne Rückfrage einen frischen Code. OIDC RP-Initiated Logout beendet die zweite Ebene: Die App schickt den Browser zum end_session_endpoint des Providers, mit id_token_hint und einer registrierten post_logout_redirect_uri. Der Provider muss danach die anderen Apps informieren, weil er ihre Cookies nicht löschen kann: Front-Channel Logout läuft über den Browser der Person (versteckte iframes, unzuverlässig, wenn Drittanbieter-Cookies blockiert sind), Back-Channel Logout schickt ein signiertes Logout-Token direkt an die registrierte Back-Channel-Logout-URI jeder App. Logout beendet Sitzungen, holt aber in sich geschlossene Access Tokens nicht zurück, die bis exp gültig bleiben; die Spezifikationen sagen nur, dass ohne offline_access ausgestellte Refresh Tokens widerrufen werden sollen."
      },
      "pitfalls": [
        {
          "en": "\"Signing out of one app also voids the other apps' cookies\" – each app's cookie belongs to that app; the provider must notify every app, and RP-initiated logout alone does not.",
          "de": "\"Die Abmeldung bei einer App macht auch die Cookies der anderen Apps ungültig\" – das Cookie jeder App gehört dieser App; der Provider muss jede App benachrichtigen, und RP-Initiated Logout allein tut das nicht."
        },
        {
          "en": "\"Back-channel logout revokes the session's access tokens, and front-channel is the more reliable choice\" – APIs keep accepting access tokens until exp, and the front channel depends on the browser, which may block the iframe's cookies.",
          "de": "\"Back-Channel Logout widerruft die Access Tokens der Sitzung, und Front-Channel ist die zuverlässigere Wahl\" – APIs nehmen Access Tokens bis exp weiter an, und der Front Channel hängt vom Browser ab, der die Cookies im iframe blockieren kann."
        }
      ],
      "takeaway": {
        "en": "Logout has three layers: end the app session, end the IdP session with RP-initiated logout, let the provider notify the other apps (back-channel is the robust way), and remember that access tokens live on until exp.",
        "de": "Logout hat drei Ebenen: die App-Sitzung beenden, die IdP-Sitzung per RP-Initiated Logout beenden, den Provider die anderen Apps benachrichtigen lassen (Back Channel ist der robuste Weg), und daran denken, dass Access Tokens bis exp weiterleben."
      },
      "deep": {
        "en": "(1) Mia clicks \"Sign out\" in Example Expenses (BFF); the BFF deletes session 7f3a and sends Set-Cookie __Host-Http-session with Max-Age=0. (2) She clicks \"Sign in\"; /login arrives without a cookie and is redirected to Entra's /authorize. (3) Entra still has Mia's session cookie, so it issues a new code at once, with no sign-in page; the BFF redeems it and opens session 91bc. No refresh token, no old code and no ignored cookie were involved. (4) A complete logout would also send the browser to Entra's end_session_endpoint with id_token_hint and a registered post_logout_redirect_uri, ending Entra's session. (5) If Example Corp runs three server-side apps on one OpenID Provider, the provider would then POST a logout token (iss, aud, iat, exp, jti, events, sub and/or sid, never nonce) to each app's back-channel logout URI, and each app validates it and ends the matching session.",
        "de": "(1) Mia klickt in Example Expenses (BFF) auf \"Abmelden\"; das BFF löscht die Sitzung 7f3a und schickt Set-Cookie __Host-Http-session mit Max-Age=0. (2) Sie klickt auf \"Anmelden\"; /login kommt ohne Cookie an und wird zu /authorize bei Entra umgeleitet. (3) Entra hat Mias Sitzungs-Cookie noch, also stellt es sofort einen neuen Code aus, ohne Anmeldeseite; das BFF löst ihn ein und öffnet die Sitzung 91bc. Weder ein Refresh Token noch ein alter Code noch ein ignoriertes Cookie waren beteiligt. (4) Ein vollständiger Logout schickte den Browser zusätzlich zum end_session_endpoint von Entra, mit id_token_hint und einer registrierten post_logout_redirect_uri, und beendete so die Sitzung bei Entra. (5) Betreibt Example Corp drei serverseitige Apps an einem OpenID Provider, schickte der Provider dann per POST ein Logout-Token (iss, aud, iat, exp, jti, events, sub und/oder sid, nie nonce) an die Back-Channel-Logout-URI jeder App, und jede App prüft es und beendet die passende Sitzung."
      },
      "lab": [
        {
          "flow": "bff",
          "step": 4
        }
      ],
      "source": "OIDC RP-Initiated Logout 1.0 §2, §3; OIDC Back-Channel Logout 1.0 §2.4–§2.7; OIDC Front-Channel Logout 1.0 §2, §4.1; RFC 6749 §4.1.2"
    },
    "L7": {
      "title": {
        "en": "Multi-tenant checks and choosing a workload credential",
        "de": "Multi-Tenant-Prüfungen und die Wahl des Workload-Nachweises"
      },
      "core": {
        "en": "At Entra a multi-tenant app gets a service principal in every tenant whose user or admin consents, and Entra then issues tokens for it to that tenant's users; anyone can create a tenant and consent. A valid signature and the right aud therefore only prove \"Entra issued this for my API\", not \"for one of my customers\", and the form of aud changes nothing about who can obtain a token. Microsoft requires multi-tenant apps to check that iss matches the issuer for the token's tid instead of switching the issuer check off, and the API needs an explicit list of allowed tid values. For workloads without a user Microsoft's order is: on Azure compute a managed identity (Azure manages the credential, nobody sees it); outside Azure but with an identity provider Entra can trust, such as GitHub's OIDC tokens, workload identity federation (the federated credential can sit on an app registration or a user-assigned managed identity); only where neither works, a certificate, which beats a secret because the private key stays on the server and each assertion is short-lived. A server that is neither in Azure nor Azure Arc-enabled has no managed identity, and code running in Azure has no GitHub token to federate with.",
        "de": "Bei Entra erhält eine Multi-Tenant-App einen Service Principal in jedem Tenant, dessen Benutzer oder Admin zustimmt, und Entra stellt dann den Benutzern dieses Tenants Tokens für sie aus; jeder kann einen Tenant anlegen und zustimmen. Gültige Signatur und richtiges aud beweisen also nur \"Entra hat das für meine API ausgestellt\", nicht \"für einen meiner Kunden\", und die Form von aud ändert nichts daran, wer ein Token erhält. Microsoft verlangt von Multi-Tenant-Apps, zu prüfen, ob iss zum Aussteller für die tid des Tokens passt, statt die Issuer-Prüfung abzuschalten, und die API braucht eine ausdrückliche Liste erlaubter tid-Werte. Für Workloads ohne Benutzer gilt Microsofts Reihenfolge: auf Azure-Compute eine Managed Identity (Azure verwaltet den Nachweis, niemand sieht ihn); ausserhalb von Azure, aber mit einem Identity Provider, dem Entra vertrauen kann, etwa den OIDC-Tokens von GitHub, Workload Identity Federation (der Federated Credential kann an einer App-Registrierung oder einer User-assigned Managed Identity hängen); nur wo beides nicht geht, ein Zertifikat, das besser ist als ein Secret, weil der Private Key auf dem Server bleibt und jede Assertion kurzlebig ist. Ein Server, der weder in Azure läuft noch über Azure Arc angebunden ist, hat keine Managed Identity, und Code in Azure hat kein GitHub-Token für eine Federation."
      },
      "pitfalls": [
        {
          "en": "\"A token from a foreign tenant must be forged, or proves a paying customer\" – foreign tenants get genuine tokens as soon as someone there consents, including a tenant an attacker created for the purpose.",
          "de": "\"Ein Token aus einem fremden Tenant muss gefälscht sein oder beweist einen zahlenden Kunden\" – fremde Tenants erhalten echte Tokens, sobald dort jemand zustimmt, auch ein Tenant, den ein Angreifer eigens dafür angelegt hat."
        },
        {
          "en": "\"A secret is fine where a managed identity exists, and every server can have a managed identity\" – managed identities exist only for Azure (or Arc-enabled) compute, and where they exist a secret is avoidable.",
          "de": "\"Ein Secret ist in Ordnung, wo es eine Managed Identity gibt, und jeder Server kann eine Managed Identity haben\" – Managed Identities gibt es nur für Azure-Compute (oder per Arc angebundene Server), und wo es sie gibt, ist ein Secret vermeidbar."
        }
      ],
      "takeaway": {
        "en": "A multi-tenant API must check iss against tid and allow only listed tenants; a workload uses a managed identity in Azure, federation where it has a trusted token, and a certificate only where neither exists.",
        "de": "Eine Multi-Tenant-API muss iss mit tid abgleichen und nur gelistete Tenants zulassen; eine Workload nutzt in Azure eine Managed Identity, Federation, wo sie ein vertrautes Token hat, und ein Zertifikat nur, wo es beides nicht gibt."
      },
      "deep": {
        "en": "(1) Example Corp makes the Expenses API multi-tenant so that subsidiaries with their own tenants can use it; the validation uses the common keys endpoint, checks aud and lifetime, but skips the issuer because it \"differs per tenant\". (2) An attacker creates tenant 6b1f0c3e-…, consents to the API there and gets a genuine token with aud = the API's client ID, iss https://login.microsoftonline.com/6b1f0c3e-…/v2.0 and tid 6b1f0c3e-…. (3) The API accepts it. (4) The fix: check that iss matches the issuer for the token's tid, and accept only tid values on the subsidiaries' list. Separately, three workloads: (5) a container app in Example Corp's Azure subscription uses a managed identity; (6) a GitHub Actions deploy uses a federated credential that trusts GitHub; (7) an import job on an on-premises server without Azure Arc and without its own identity provider uses a certificate.",
        "de": "(1) Example Corp macht die Expenses API Multi-Tenant, damit Tochterfirmen mit eigenem Tenant sie nutzen können; die Prüfung verwendet den common-Schlüsselendpunkt, prüft aud und Laufzeit, lässt aber den Issuer aus, weil er \"pro Tenant verschieden\" sei. (2) Ein Angreifer legt den Tenant 6b1f0c3e-… an, stimmt dort der API zu und erhält ein echtes Token mit aud = Client-ID der API, iss https://login.microsoftonline.com/6b1f0c3e-…/v2.0 und tid 6b1f0c3e-…. (3) Die API nimmt es an. (4) Die Lösung: prüfen, ob iss zum Aussteller für die tid des Tokens passt, und nur tid-Werte von der Liste der Tochterfirmen annehmen. Unabhängig davon drei Workloads: (5) Eine Container-App in der Azure-Subscription von Example Corp nutzt eine Managed Identity; (6) ein Deployment aus GitHub Actions nutzt einen Federated Credential mit Vertrauen zu GitHub; (7) ein Import-Job auf einem lokalen Server ohne Azure Arc und ohne eigenen Identity Provider nutzt ein Zertifikat."
      },
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 16
        },
        {
          "flow": "workload-federation",
          "step": 4
        },
        {
          "flow": "client-credentials",
          "step": 1
        }
      ],
      "source": "MS Learn: Convert single-tenant app to multitenant; MS Learn: Access token claims reference; MS Learn: ROPC; MS Learn: Managed identities for Azure resources; MS Learn: Workload identity federation"
    },
    "L8": {
      "title": {
        "en": "Tokens in the browser: storage, cookies, CORS, BFF",
        "de": "Tokens im Browser: Speicherort, Cookies, CORS, BFF"
      },
      "core": {
        "en": "A SPA without a server keeps its tokens where its JavaScript can reach them (memory, sessionStorage, localStorage), so injected script (XSS) can read or use them, wherever they are kept. Moving them into an HttpOnly cookie is not possible for a SPA: only a server's response can set an HttpOnly cookie, the browser ignores one set through document.cookie, and the token reaches the SPA's JavaScript in the token response body anyway. Even a server-set HttpOnly cookie only stops reading, not use: the browser attaches it to requests that injected script sends while the page is open, and a cookie-based API needs CSRF protection, which a bearer token in a header does not. Once there is a server, it can keep the tokens itself and give the browser only a session cookie: that is the BFF, recommended by RFC 10017 for business and sensitive applications, which also calls storing tokens in cookies from a browser-based client NOT RECOMMENDED. CORS is decided by the server being called and enforced by the browser: it governs which origins' JavaScript may read a response and is not authentication; at Entra the token endpoint allows cross-origin redemption only for redirect URIs registered under the \"Single-page application\" platform.",
        "de": "Eine SPA ohne Server hält ihre Tokens dort, wo ihr JavaScript sie erreicht (Arbeitsspeicher, sessionStorage, localStorage), also kann eingeschleustes Script (XSS) sie lesen oder benutzen, egal wo sie liegen. Sie in ein HttpOnly-Cookie zu verschieben, geht für eine SPA nicht: Nur eine Serverantwort kann ein HttpOnly-Cookie setzen, der Browser ignoriert eines, das über document.cookie kommt, und das Token erreicht das JavaScript der SPA ohnehin im Body der Token-Antwort. Selbst ein vom Server gesetztes HttpOnly-Cookie verhindert nur das Lesen, nicht das Benutzen: Der Browser hängt es an Anfragen, die eingeschleustes Script schickt, solange die Seite offen ist, und eine Cookie-basierte API braucht CSRF-Schutz, den ein Bearer Token im Header nicht braucht. Gibt es einen Server, kann er die Tokens gleich selbst behalten und dem Browser nur ein Sitzungs-Cookie geben: Das ist das BFF, das RFC 10017 für Geschäfts- und heikle Anwendungen empfiehlt und das Ablegen von Tokens in Cookies durch einen browserbasierten Client als NOT RECOMMENDED bezeichnet. Über CORS entscheidet der aufgerufene Server, durchgesetzt wird es vom Browser: Es regelt, das JavaScript welcher Origins eine Antwort lesen darf, und ist keine Authentisierung; bei Entra erlaubt der Token-Endpunkt das Cross-Origin-Einlösen nur für Redirect-URIs, die unter der Plattform \"Single-page application\" registriert sind."
      },
      "pitfalls": [
        {
          "en": "\"The SPA can hide its token from XSS in an HttpOnly cookie, and that is the BFF pattern\" – script cannot create such a cookie, and in a BFF the token never reaches the browser at all.",
          "de": "\"Die SPA kann ihr Token in einem HttpOnly-Cookie vor XSS verstecken, und das ist das BFF-Muster\" – Script kann ein solches Cookie nicht anlegen, und beim BFF erreicht das Token den Browser gar nie."
        },
        {
          "en": "\"A CORS error at the token endpoint is fixed at the API, with the web app's secret, or with the implicit grant\" – only the called server (Entra) decides its CORS, Entra refuses client secrets in requests with an Origin header, and implicit puts tokens into the URL; the fix is the spa redirect URI type.",
          "de": "\"Ein CORS-Fehler am Token-Endpunkt wird bei der API, mit dem Secret der Web-App oder mit dem Implicit Grant behoben\" – nur der aufgerufene Server (Entra) bestimmt sein CORS, Entra lehnt Client Secrets in Anfragen mit Origin-Header ab, und Implicit legt Tokens in die URL; die Lösung ist der Redirect-URI-Typ spa."
        }
      ],
      "takeaway": {
        "en": "In a SPA, XSS can always use the tokens, wherever they are kept; only a BFF keeps tokens out of the browser, at the price of cookie sessions that need CSRF protection.",
        "de": "In einer SPA kann XSS die Tokens immer benutzen, egal wo sie liegen; nur ein BFF hält Tokens aus dem Browser heraus, um den Preis von Cookie-Sitzungen, die CSRF-Schutz brauchen."
      },
      "deep": {
        "en": "(1) A team moves an older Example Corp travel web app to a SPA with MSAL, leaving its redirect URI https://travel.example.com/auth/callback under the \"Web\" platform. (2) After sign-in the SPA's JavaScript POSTs the code to Entra's token endpoint with Origin https://travel.example.com. (3) Entra answers 400 invalid_request, AADSTS9002326: cross-origin redemption is only for the \"Single-page application\" client type, and Entra allows it only for redirect URIs registered under that platform. (4) The fix is to register the redirect URI under \"Single-page application\"; then Entra allows the origin through CORS, and the SPA redeems the code with PKCE. (5) The tokens now live in the SPA's JavaScript, so XSS remains the main risk; a pen test finding about XSS is not fixed by a cookie set from script, but by preventing XSS and, for sensitive data, by moving the OAuth client to a BFF.",
        "de": "(1) Ein Team stellt eine ältere Reise-Web-App von Example Corp auf eine SPA mit MSAL um und lässt ihre Redirect-URI https://travel.example.com/auth/callback unter der Plattform \"Web\". (2) Nach der Anmeldung schickt das JavaScript der SPA den Code per POST an den Token-Endpunkt von Entra, mit Origin https://travel.example.com. (3) Entra antwortet mit 400 invalid_request, AADSTS9002326: Cross-Origin-Einlösen gibt es nur für den Client-Typ \"Single-page application\", und Entra erlaubt es nur für Redirect-URIs, die unter dieser Plattform registriert sind. (4) Die Lösung ist, die Redirect-URI unter \"Single-page application\" zu registrieren; dann erlaubt Entra den Origin per CORS, und die SPA löst den Code mit PKCE ein. (5) Die Tokens liegen jetzt im JavaScript der SPA, XSS bleibt also das Hauptrisiko; ein Pentest-Befund zu XSS wird nicht durch ein Cookie aus dem Script behoben, sondern indem man XSS verhindert und bei heiklen Daten den OAuth-Client in ein BFF verlegt."
      },
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 9
        },
        {
          "flow": "bff",
          "step": 11
        }
      ],
      "source": "RFC 6265 §4.1.2.6, §5.3; RFC 10017 §6.1, §6.3, §8.1; RFC 9700 §2.1.2; MS Learn: Auth code flow"
    }
  },
  "questions": [
    {
      "id": "X-01",
      "objective": "L1",
      "type": "single",
      "kind": "reasoning",
      "prompt": {
        "en": "The team behind an internal Example Corp portal builds \"Sign in with Microsoft\" by requesting only an access token for Microsoft Graph: if the call to Graph's /me succeeds, the portal treats the person as signed in. An architect insists on OpenID Connect and the ID token. What is the decisive reason?",
        "de": "Das Team eines internen Portals von Example Corp baut \"Anmelden mit Microsoft\", indem es nur ein Access Token für Microsoft Graph anfordert: Gelingt der Aufruf von /me bei Graph, gilt die Person im Portal als angemeldet. Eine Architektin besteht auf OpenID Connect und dem ID-Token. Was ist der entscheidende Grund?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Access tokens carry no user identifiers at all, so the portal cannot tell from them who signed in; only the ID token names the user.",
            "de": "Access Tokens enthalten gar keine Benutzerkennungen, darum kann das Portal daraus nicht ablesen, wer sich angemeldet hat; nur das ID-Token nennt die Person."
          },
          "whyNot": {
            "en": "Entra access tokens usually do contain identifiers such as oid; the problem is not missing data but whom the token is for.",
            "de": "Access Tokens von Entra enthalten meist Kennungen wie oid; das Problem sind nicht fehlende Daten, sondern für wen das Token bestimmt ist."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "An access token is for the API and proves nothing to the portal; the ID token names the portal as aud and this sign-in via its nonce.",
            "de": "Ein Access Token ist für die API und beweist dem Portal nichts; das ID-Token nennt das Portal als aud und diese Anmeldung über die nonce."
          },
          "correct": true
        },
        {
          "key": "C",
          "text": {
            "en": "Access tokens expire after about an hour, whereas the ID token keeps the person signed in to the portal for the whole working day.",
            "de": "Access Tokens laufen nach etwa einer Stunde ab, das ID-Token hingegen hält die Person den ganzen Arbeitstag lang im Portal angemeldet."
          },
          "whyNot": {
            "en": "An ID token has an exp as well; how long someone stays signed in is decided by the app's session and the IdP's session, not by the ID token.",
            "de": "Auch ein ID-Token hat ein exp; wie lange jemand angemeldet bleibt, entscheiden die Sitzung der App und die Sitzung des IdP, nicht das ID-Token."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "Plain OAuth requires a client secret for every client, and OpenID Connect is the extension that allows public clients such as this portal.",
            "de": "Reines OAuth verlangt für jeden Client ein Client Secret, und OpenID Connect ist die Erweiterung, die Public Clients wie dieses Portal erlaubt."
          },
          "whyNot": {
            "en": "OAuth defines public clients itself (RFC 6749 §2.1); OpenID Connect adds identity, not support for public clients.",
            "de": "OAuth definiert Public Clients selbst (RFC 6749 §2.1); OpenID Connect ergänzt Identität, nicht die Unterstützung für Public Clients."
          }
        }
      ],
      "explanation": {
        "en": "OAuth answers \"may this app call that API?\": an access token is meant for the resource server and is opaque to the client (RFC 6749 §1.4). Any app that ever obtained a Graph token for Mia could hand it to the portal, and /me would still succeed; the portal cannot tell whether the token was issued to it, or in this sign-in. OpenID Connect adds the ID token: signed by the issuer, addressed to the portal's client ID (aud) and carrying the nonce of this request, so the portal can verify that this person has just authenticated to it. Entra adds that apps must not read or validate tokens for APIs they do not own.",
        "de": "OAuth beantwortet \"Darf diese App jene API aufrufen?\": Ein Access Token ist für den Resource Server bestimmt und für den Client undurchsichtig (RFC 6749 §1.4). Jede App, die je ein Graph-Token für Mia erhalten hat, könnte es dem Portal unterschieben, und /me würde trotzdem gelingen; das Portal kann nicht erkennen, ob das Token ihm ausgestellt wurde, und schon gar nicht, ob in dieser Anmeldung. OpenID Connect ergänzt das ID-Token: vom Aussteller signiert, an die Client-ID des Portals adressiert (aud) und mit der nonce dieser Anfrage, sodass das Portal prüfen kann, dass sich diese Person gerade bei ihm angemeldet hat. Entra hält zudem fest, dass Apps Tokens für fremde APIs weder lesen noch prüfen sollen."
      },
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 11
        },
        {
          "overview": true
        }
      ],
      "source": "OIDC Core §1, §2, §3.1.3.7; RFC 6749 §1.4, §2.1; MS Learn: Auth code flow"
    },
    {
      "id": "X-02",
      "objective": "L1",
      "type": "multi",
      "kind": "contrast",
      "prompt": {
        "en": "A partner's API receives opaque access tokens from its own authorization server and checks them through token introspection (RFC 7662). The Expenses API validates Entra's JWT access tokens locally. Which statements are correct? Select all that apply.",
        "de": "Die API eines Partners erhält opake Access Tokens von ihrem eigenen Authorization Server und prüft sie per Token Introspection (RFC 7662). Die Expenses API prüft die JWT-Access-Tokens von Entra lokal. Welche Aussagen stimmen? Wähle alle zutreffenden."
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "If the server revokes an opaque token, the API's next introspection call returns active: false, so the revocation shows at the next check.",
            "de": "Widerruft der Server ein opakes Token, liefert der nächste Introspection-Aufruf active: false; der Widerruf zeigt sich bei der nächsten Prüfung."
          },
          "correct": true
        },
        {
          "key": "B",
          "text": {
            "en": "The client calls the introspection endpoint before each API call to learn the token's scopes and expiry, so that it can avoid a 401.",
            "de": "Der Client ruft vor jedem API-Aufruf den Introspection-Endpunkt auf, um Scopes und Ablauf des Tokens zu erfahren und so ein 401 zu vermeiden."
          },
          "whyNot": {
            "en": "Introspection is for the protected resource; the client learns expires_in and scope from the token response and treats the token as opaque.",
            "de": "Introspection ist für den Resource Server da; der Client erfährt expires_in und scope aus der Token-Antwort und behandelt das Token als undurchsichtig."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "The introspection endpoint must not answer anonymous callers; otherwise anyone could test guessed or stolen token values against it.",
            "de": "Der Introspection-Endpunkt darf anonymen Aufrufern nicht antworten; sonst könnte jeder erratene oder gestohlene Token-Werte daran ausprobieren."
          },
          "correct": true
        },
        {
          "key": "D",
          "text": {
            "en": "The Expenses API sees a revocation at once as well, because it checks each JWT's signature against Entra's current JWKS on every call.",
            "de": "Auch die Expenses API sieht einen Widerruf sofort, weil sie die Signatur jedes JWT gegen die aktuelle JWKS von Entra prüft, bei jedem Aufruf."
          },
          "whyNot": {
            "en": "The JWKS check proves who signed the token, not whether it was revoked since; revoking a token does not change the signing keys.",
            "de": "Die JWKS-Prüfung beweist, wer das Token signiert hat, nicht ob es seither widerrufen wurde; ein Widerruf ändert die Signaturschlüssel nicht."
          }
        },
        {
          "key": "E",
          "text": {
            "en": "Opaque tokens are JWTs encrypted for the server, which binds them to the client that requested them, unlike plain signed JWTs.",
            "de": "Opake Tokens sind für den Server verschlüsselte JWTs; das bindet sie an den Client, der sie angefordert hat, anders als signierte JWTs."
          },
          "whyNot": {
            "en": "\"Opaque\" only describes the token from the holder's view, often a random reference; binding a token to a client needs DPoP or mTLS, not a format.",
            "de": "\"Opak\" beschreibt nur die Sicht des Besitzers, oft ist es eine zufällige Referenz; ein Token an einen Client zu binden, braucht DPoP oder mTLS, kein Format."
          }
        }
      ],
      "explanation": {
        "en": "An opaque token means nothing to its holder; the API has to ask the authorization server, which answers from its current state (active true or false). That costs a call per check, but a revocation shows at the next check (A); an API that caches the answers to save calls accepts a revoked token until its cache entry expires (RFC 7662 §4). Because the endpoint confirms valid tokens, RFC 7662 requires some form of authorization of its callers, such as client authentication or a separate access token, which stops token scanning (C). A JWT access token (RFC 9068) is self-contained: the API validates it without a call, but its signature stays valid until exp, whatever happened at the server in between.",
        "de": "Ein opakes Token sagt seinem Besitzer nichts; die API muss den Authorization Server fragen, der aus seinem aktuellen Stand antwortet (active true oder false). Das kostet einen Aufruf pro Prüfung, dafür zeigt sich ein Widerruf bei der nächsten Prüfung (A); eine API, die die Antworten zwischenspeichert, um Aufrufe zu sparen, nimmt ein widerrufenes Token an, bis ihr Cache-Eintrag abläuft (RFC 7662 §4). Weil der Endpunkt gültige Tokens bestätigt, verlangt RFC 7662 eine Form der Autorisierung seiner Aufrufer, etwa Client-Authentisierung oder ein eigenes Access Token; das verhindert das Durchprobieren von Tokens (C). Ein JWT-Access-Token (RFC 9068) ist in sich geschlossen: Die API prüft es ohne Aufruf, aber seine Signatur bleibt bis exp gültig, egal was beim Server inzwischen geschah."
      },
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 14
        },
        {
          "flow": "refresh-token",
          "step": 3
        }
      ],
      "source": "RFC 7662 §1, §2.1, §2.2, §4; RFC 9068 §1, §4; RFC 6749 §1.4"
    },
    {
      "id": "X-03",
      "objective": "L2",
      "type": "single",
      "kind": "diagnose",
      "prompt": {
        "en": "An old Expenses reporting tool on employees' laptops, each with a normal browser, asks for the user's password in its own window and sends it to Entra. Since Example Corp introduced a Conditional Access policy that requires MFA, every sign-in fails as shown. What is the cause, and what is the right fix?",
        "de": "Ein altes Spesen-Reporting-Tool auf den Laptops der Mitarbeitenden, jeder mit normalem Browser, fragt das Passwort in einem eigenen Fenster ab und schickt es an Entra. Seit Example Corp eine Conditional-Access-Richtlinie mit MFA-Pflicht eingeführt hat, scheitert jede Anmeldung wie gezeigt. Was ist die Ursache, und was ist die richtige Lösung?"
      },
      "code": [
        {
          "lang": "http",
          "text": "POST /8f2c6d1e-…/oauth2/v2.0/token\nHost: login.microsoftonline.com\n\ngrant_type=password&client_id=…&username=mia.keller@example.com\n&password=…&scope=api://a9e3b4c6-…/Expenses.ReadWrite\n\nHTTP/1.1 400 Bad Request\n{\"error\":\"invalid_grant\",\n \"error_description\":\"AADSTS50076: Due to a configuration change made by the admin such as a Conditional Access policy … the user must use multifactor authentication …\"}"
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "The tool must also send the user's one-time MFA code as an extra parameter of the password request, which Entra then checks.",
            "de": "Das Tool muss zusätzlich den MFA-Einmalcode der Person als weiteren Parameter des Passwort-Requests mitschicken, den Entra dann prüft."
          },
          "whyNot": {
            "en": "The grant has no such parameter, and an app that collects every factor itself is exactly what MFA should not depend on.",
            "de": "Der Grant kennt keinen solchen Parameter, und eine App, die jeden Faktor selbst einsammelt, ist genau das, wovon MFA nicht abhängen soll."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "Exclude the tool from the MFA policy: the password goes straight to Entra, so ROPC is acceptable for an in-house tool.",
            "de": "Das Tool von der MFA-Richtlinie ausnehmen: Das Passwort geht direkt an Entra, darum ist ROPC für ein eigenes Tool vertretbar."
          },
          "whyNot": {
            "en": "The exception weakens MFA for every account the tool touches, and the app still sees passwords; RFC 9700 forbids ROPC.",
            "de": "Die Ausnahme schwächt MFA für jedes Konto, das das Tool benutzt, und die App sieht weiterhin Passwörter; RFC 9700 verbietet ROPC."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "The password grant has no step where Entra can talk to the user; switch to authorization code + PKCE in the system browser.",
            "de": "Der Password Grant hat keinen Schritt, in dem Entra mit der Person redet; auf Authorization Code + PKCE im Systembrowser umstellen."
          },
          "correct": true
        },
        {
          "key": "D",
          "text": {
            "en": "Switch to client credentials with a secret, so the tool no longer needs anyone's password and MFA no longer applies to it.",
            "de": "Auf Client Credentials mit Secret umstellen, dann braucht das Tool kein Passwort mehr, und MFA gilt nicht mehr für es."
          },
          "whyNot": {
            "en": "Client credentials would give the tool app-only access to all users' data and lose the user context; Microsoft warns against service principal authentication when a user is present.",
            "de": "Client Credentials gäben dem Tool App-only-Zugriff auf die Daten aller Benutzer, und der Benutzerkontext ginge verloren; Microsoft rät von Service-Principal-Authentisierung ab, wenn eine Person da ist."
          }
        }
      ],
      "explanation": {
        "en": "In the resource owner password credentials grant (ROPC) the app collects the password and makes a single back-channel request; there is no browser step in which Entra could show an MFA prompt, so a user who needs MFA is blocked (Entra: ROPC is incompatible with MFA). RFC 9700 says ROPC must not be used at all. With authorization code + PKCE in the system browser, Entra runs the sign-in and MFA itself and the tool never sees the password; a desktop tool receives the code on a loopback redirect (RFC 8252), or on Windows via the OS broker.",
        "de": "Beim Resource Owner Password Credentials Grant (ROPC) sammelt die App das Passwort ein und macht eine einzige Anfrage im Back Channel; es gibt keinen Browser-Schritt, in dem Entra eine MFA-Abfrage zeigen könnte, darum wird eine Person mit MFA-Pflicht blockiert (Entra: ROPC ist mit MFA nicht vereinbar). RFC 9700 sagt, ROPC darf gar nicht verwendet werden. Mit Authorization Code + PKCE im Systembrowser führt Entra Anmeldung und MFA selbst durch, und das Tool sieht das Passwort nie; ein Desktop-Tool erhält den Code über einen Loopback-Redirect (RFC 8252) oder unter Windows über den Broker des Betriebssystems."
      },
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 4
        },
        {
          "overview": true
        }
      ],
      "source": "RFC 9700 §2.4; MS Learn: ROPC; MS Learn: AADSTS error codes; RFC 8252 §7.3"
    },
    {
      "id": "X-04",
      "objective": "L2",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "Example Corp builds a desktop version of Example Expenses. To keep users \"inside the app\", the team wants to show Entra's sign-in page in an embedded WebView and read the code from the WebView's redirect. What does RFC 8252 call for instead, and why?",
        "de": "Example Corp baut eine Desktop-Version von Example Expenses. Damit die Benutzer \"in der App bleiben\", will das Team die Anmeldeseite von Entra in einer eingebetteten WebView zeigen und den Code aus deren Redirect lesen. Was verlangt RFC 8252 stattdessen, und warum?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "The WebView is fine because it shows Entra's genuine page over https; the app only needs PKCE so that a stolen code is useless.",
            "de": "Die WebView ist in Ordnung, weil sie die echte Entra-Seite über https zeigt; die App braucht nur PKCE, damit ein gestohlener Code nutzlos ist."
          },
          "whyNot": {
            "en": "https protects the transport, not the user's input from the app that hosts the view; PKCE does not change that.",
            "de": "https schützt den Transport, nicht die Eingaben der Person vor der App, die die View beherbergt; PKCE ändert daran nichts."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "The device authorization grant, because a desktop app cannot receive a redirect and has to poll the token endpoint instead.",
            "de": "Den Device Authorization Grant, weil eine Desktop-App keinen Redirect empfangen kann und stattdessen den Token-Endpunkt abfragen muss."
          },
          "whyNot": {
            "en": "A desktop app with a browser can receive a loopback redirect; device code is for devices without a usable browser and is open to phishing.",
            "de": "Eine Desktop-App mit Browser kann einen Loopback-Redirect empfangen; Device Code ist für Geräte ohne brauchbaren Browser und anfällig für Phishing."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "The system browser, but with a client secret in the installer, since a desktop app on managed devices is a confidential client.",
            "de": "Den Systembrowser, aber mit Client Secret im Installer, weil eine Desktop-App auf verwalteten Geräten ein Confidential Client ist."
          },
          "whyNot": {
            "en": "Every user who installs the app can read a secret in the installer; RFC 6749 counts installed native apps as public clients.",
            "de": "Jede Person, die die App installiert, kann ein Secret im Installer lesen; RFC 6749 zählt installierte native Apps zu den Public Clients."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "The system browser with code + PKCE and a loopback redirect on a port chosen at runtime; the app never sees the password.",
            "de": "Den Systembrowser mit Code + PKCE und einem Loopback-Redirect auf einem zur Laufzeit gewählten Port; die App sieht das Passwort nie."
          },
          "correct": true
        }
      ],
      "explanation": {
        "en": "RFC 8252 says native apps must use an external user agent and must not use embedded ones: the app hosts the WebView, so it can read keystrokes and cookies, users learn to type passwords into app windows, and there is no single sign-on with the browser. In the system browser Entra runs sign-in and MFA, and the app receives only the code on http://127.0.0.1:{port}; the server must accept any port for loopback redirects, and PKCE is mandatory because the app is a public client. On Entra, MSAL can also use the operating system's broker, which is not an embedded browser either.",
        "de": "RFC 8252 sagt, native Apps müssen einen externen User Agent verwenden und dürfen keinen eingebetteten verwenden: Die App beherbergt die WebView, kann also Tastatureingaben und Cookies lesen, Benutzer gewöhnen sich an Passwörter in App-Fenstern, und es gibt kein Single Sign-on mit dem Browser. Im Systembrowser führt Entra Anmeldung und MFA durch, und die App erhält nur den Code auf http://127.0.0.1:{port}; der Server muss für Loopback-Redirects jeden Port annehmen, und PKCE ist Pflicht, weil die App ein Public Client ist. Bei Entra kann MSAL auch den Broker des Betriebssystems nutzen, der ebenfalls kein eingebetteter Browser ist."
      },
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 4
        },
        {
          "overview": true
        }
      ],
      "source": "RFC 8252 §5, §7.3, §8.12; RFC 6749 §2.1; MS Learn: ROPC"
    },
    {
      "id": "X-05",
      "objective": "L2",
      "type": "multi",
      "kind": "scenario",
      "prompt": {
        "en": "Which pairings of situation and flow are correct? Select all that apply.",
        "de": "Welche Zuordnungen von Situation und Ablauf stimmen? Wähle alle zutreffenden."
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "The Expenses API must load Mia's photo from Microsoft Graph while handling her request → client credentials, since the API is a confidential client.",
            "de": "Die Expenses API muss beim Bearbeiten von Mias Anfrage ihr Foto aus Microsoft Graph laden → Client Credentials, weil die API ein Confidential Client ist."
          },
          "whyNot": {
            "en": "The API acts for Mia: OBO keeps her as the user and limits access to her rights; client credentials would need an application permission that reaches every user's photo.",
            "de": "Die API handelt für Mia: OBO behält sie als Benutzerin und begrenzt den Zugriff auf ihre Rechte; Client Credentials bräuchten eine Application Permission, die das Foto jeder Person erreicht."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "A nightly job on an Example Corp server exports all expenses, and nobody signs in → client credentials with a certificate.",
            "de": "Ein nächtlicher Job auf einem Server von Example Corp exportiert alle Spesen, und niemand meldet sich an → Client Credentials mit Zertifikat."
          },
          "correct": true
        },
        {
          "key": "C",
          "text": {
            "en": "Mia runs a CLI over SSH on a server that has no browser → device authorization grant, with the sign-in on her phone.",
            "de": "Mia startet ein CLI über SSH auf einem Server ohne Browser → Device Authorization Grant, mit der Anmeldung auf ihrem Handy."
          },
          "correct": true
        },
        {
          "key": "D",
          "text": {
            "en": "A new SPA without a server of its own has to sign users in → implicit grant, since without a backend nobody can redeem a code.",
            "de": "Eine neue SPA ohne eigenen Server muss Benutzer anmelden → Implicit Grant, weil ohne Backend niemand einen Code einlösen kann."
          },
          "whyNot": {
            "en": "A SPA can redeem the code itself, with PKCE, at the token endpoint via CORS; the implicit grant puts tokens into the URL and should no longer be used (RFC 9700).",
            "de": "Eine SPA kann den Code selbst einlösen, mit PKCE, am Token-Endpunkt über CORS; der Implicit Grant legt Tokens in die URL und soll nicht mehr verwendet werden (RFC 9700)."
          }
        },
        {
          "key": "E",
          "text": {
            "en": "A browser app for salary data has its own server → BFF: the server is the OAuth client, and the browser only gets a cookie.",
            "de": "Eine Browser-App für Lohndaten hat einen eigenen Server → BFF: Der Server ist der OAuth-Client, der Browser erhält nur ein Cookie."
          },
          "correct": true
        }
      ],
      "explanation": {
        "en": "Two questions decide the flow: is a person involved, and where can a credential or token be kept safely? Nobody signs in: client credentials, ideally with a certificate (B). A person on a device without a usable browser: device code, with the sign-in on a second device (C). A browser app with sensitive data and its own server: BFF, which RFC 10017 strongly recommends for business and sensitive applications (E).",
        "de": "Zwei Fragen entscheiden den Ablauf: Ist eine Person beteiligt, und wo lässt sich ein Credential oder Token sicher aufbewahren? Niemand meldet sich an: Client Credentials, am besten mit Zertifikat (B). Eine Person an einem Gerät ohne brauchbaren Browser: Device Code, mit der Anmeldung auf einem zweiten Gerät (C). Eine Browser-App mit heiklen Daten und eigenem Server: BFF, das RFC 10017 für Geschäfts- und heikle Anwendungen ausdrücklich empfiehlt (E)."
      },
      "lab": [
        {
          "overview": true
        }
      ],
      "source": "RFC 6749 §4.4; RFC 8628 §1; RFC 9700 §2.1.2; RFC 10017 §6.1.4.3; MS Learn: OBO flow"
    },
    {
      "id": "X-06",
      "objective": "L3",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "An Example Corp admin has granted tenant-wide admin consent for the delegated Microsoft Graph permission Files.Read.All to the internal app \"Example Search\". Leo, an ordinary employee without admin roles, uses the app. Which files can the app read through Graph while it acts for Leo?",
        "de": "Ein Admin von Example Corp hat der internen App \"Example Search\" für die delegierte Microsoft-Graph-Berechtigung Files.Read.All einen Admin Consent für den ganzen Tenant erteilt. Leo, ein gewöhnlicher Mitarbeiter ohne Admin-Rollen, benutzt die App. Welche Dateien kann die App über Graph lesen, während sie für Leo handelt?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Only the files Leo himself may open; a delegated permission never reaches beyond the rights of the signed-in user.",
            "de": "Nur die Dateien, die Leo selbst öffnen darf; eine delegierte Berechtigung reicht nie über die Rechte der Person hinaus."
          },
          "correct": true
        },
        {
          "key": "B",
          "text": {
            "en": "All files in the tenant: the suffix .All together with admin consent lifts the limit that otherwise applies to Leo's own rights.",
            "de": "Alle Dateien im Tenant: Das Suffix .All hebt zusammen mit dem Admin Consent die Grenze auf, die sonst für Leos eigene Rechte gilt."
          },
          "whyNot": {
            "en": "\".All\" describes the range of the permission, not a lifted user limit; only the application permission reaches all files, and only an admin can grant that.",
            "de": "\".All\" beschreibt die Reichweite der Berechtigung, keine aufgehobene Benutzergrenze; nur die Application Permission erreicht alle Dateien, und die kann nur ein Admin erteilen."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "None until Leo consents himself, because an admin's consent always applies to the admin's own account only.",
            "de": "Keine, bis Leo selbst zustimmt, denn der Consent eines Admins gilt immer nur für das eigene Konto des Admins."
          },
          "whyNot": {
            "en": "An admin can consent for the whole organization; then no user is asked anymore.",
            "de": "Ein Admin kann für die ganze Organisation zustimmen; dann wird keine Person mehr gefragt."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "All files the admin can open, because the token carries the permissions of whoever granted the consent.",
            "de": "Alle Dateien, die der Admin öffnen kann, weil das Token die Rechte dessen trägt, der den Consent erteilt hat."
          },
          "whyNot": {
            "en": "The token is issued for Leo (his oid); the rights of the admin who consented are not passed on.",
            "de": "Das Token wird für Leo ausgestellt (seine oid); die Rechte des Admins, der zugestimmt hat, werden nicht weitergegeben."
          }
        }
      ],
      "explanation": {
        "en": "With delegated access both the app and the user must be authorized: the app needs the delegated permission (it arrives in scp), and the resource applies the user's own rights on top, so the effective access is the overlap of both. Microsoft's own example is exactly this one: with delegated Files.Read.All the app reads only files the user can access personally, whereas the application permission Files.Read.All (roles, no user) reads any file in the tenant. Admin consent decides who has to agree, not how far access reaches.",
        "de": "Bei delegiertem Zugriff müssen App und Person beide berechtigt sein: Die App braucht die delegierte Berechtigung (sie kommt in scp an), und die Ressource wendet zusätzlich die eigenen Rechte der Person an; wirksam ist also die Schnittmenge. Microsofts eigenes Beispiel ist genau dieses: Mit delegiertem Files.Read.All liest die App nur Dateien, auf die die Person selbst zugreifen kann, mit der Application Permission Files.Read.All (roles, ohne Person) dagegen jede Datei im Tenant. Der Admin Consent entscheidet, wer zustimmen muss, nicht wie weit der Zugriff reicht."
      },
      "lab": [
        {
          "flow": "on-behalf-of",
          "step": 4
        },
        {
          "flow": "client-credentials",
          "step": 3
        }
      ],
      "source": "MS Learn: Permissions and consent overview; MS Learn: Access token claims"
    },
    {
      "id": "X-07",
      "objective": "L3",
      "type": "single",
      "kind": "diagnose",
      "prompt": {
        "en": "The Expenses SPA renews its tokens with the request below and sends the new access token to the Expenses API, which answers 401. Which explanation is correct?",
        "de": "Die Expenses-SPA erneuert ihre Tokens mit der Anfrage unten und schickt das neue Access Token an die Expenses API, die mit 401 antwortet. Welche Erklärung stimmt?"
      },
      "code": [
        {
          "lang": "http",
          "text": "POST /8f2c6d1e-…/oauth2/v2.0/token\ngrant_type=refresh_token&client_id=c1a5e7d2-…&refresh_token=…\n&scope=https://graph.microsoft.com/User.Read api://a9e3b4c6-…/Expenses.ReadWrite\n\nGET https://api.expenses.example.com/reports   (Authorization: Bearer <new access token>)\n→ 401  WWW-Authenticate: Bearer error=\"invalid_token\"\n\nnew access token, payload (excerpt):\n{ \"aud\": \"00000003-0000-0000-c000-000000000000\",   // Microsoft Graph\n  \"scp\": \"User.Read\", … }"
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "The SPA lacks consent for Expenses.ReadWrite, so Entra silently dropped that scope and kept only User.Read.",
            "de": "Der SPA fehlt der Consent für Expenses.ReadWrite, darum hat Entra diesen Scope stillschweigend weggelassen und nur User.Read behalten."
          },
          "whyNot": {
            "en": "Missing consent ends in an error (consent_required), not in a token for another resource; here the order of the scopes decided.",
            "de": "Fehlender Consent endet in einem Fehler (consent_required), nicht in einem Token für eine andere Ressource; hier hat die Reihenfolge der Scopes entschieden."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "The API is too strict: it should also list Microsoft Graph as a valid audience, since both scopes were requested together.",
            "de": "Die API ist zu streng: Sie sollte auch Microsoft Graph als gültigen Empfänger führen, da beide Scopes zusammen angefordert wurden."
          },
          "whyNot": {
            "en": "Accepting tokens for another API defeats audience restriction: any Graph token of any app in the tenant would then open the Expenses API.",
            "de": "Tokens für eine andere API anzunehmen, hebelt die Empfängerbindung aus: Dann würde jedes Graph-Token jeder App im Tenant die Expenses API öffnen."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "The refresh token only works for the resource of the original sign-in, so Entra fell back to Microsoft Graph.",
            "de": "Das Refresh Token gilt nur für die Ressource der ursprünglichen Anmeldung, darum ist Entra auf Microsoft Graph ausgewichen."
          },
          "whyNot": {
            "en": "A refresh token is valid for all permissions the client has consent for, across resources (MS Learn).",
            "de": "Ein Refresh Token gilt für alle Berechtigungen, für die der Client Consent hat, über Ressourcen hinweg (MS Learn)."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "An Entra access token is for one resource only; given scopes of two resources, Entra issues it for the first one.",
            "de": "Ein Access Token von Entra gilt nur für eine Ressource; bei Scopes zweier Ressourcen stellt Entra es für die erste aus."
          },
          "correct": true
        }
      ],
      "explanation": {
        "en": "aud names the one API a token is for, and an API must reject tokens addressed to someone else (RFC 9700 §2.3, RFC 6750 invalid_token). At Entra each token request yields an access token for exactly one resource: the scopes of a code redemption must come from a single resource, and if a refresh request spans several, Entra returns a token for the resource of the first scope (Entra-specific). The fix is one token request per API; the /authorize request may still list scopes of several APIs to collect consent in one go.",
        "de": "aud nennt die eine API, für die ein Token bestimmt ist, und eine API muss Tokens für andere Empfänger ablehnen (RFC 9700 §2.3, RFC 6750 invalid_token). Bei Entra ergibt jeder Token-Request ein Access Token für genau eine Ressource: Die Scopes einer Code-Einlösung müssen von einer einzigen Ressource stammen, und umfasst ein Refresh-Request mehrere, liefert Entra ein Token für die Ressource des ersten Scopes (Entra-spezifisch). Die Lösung ist ein Token-Request pro API; die Anfrage an /authorize darf trotzdem Scopes mehrerer APIs nennen, um den Consent auf einmal einzuholen."
      },
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 11
        },
        {
          "flow": "on-behalf-of",
          "step": 6
        }
      ],
      "source": "MS Learn: Auth code flow; RFC 9700 §2.3; RFC 6750 §3.1"
    },
    {
      "id": "X-08",
      "objective": "L4",
      "type": "single",
      "kind": "diagnose",
      "prompt": {
        "en": "In a test setup the Expenses API accepts DPoP-bound access tokens (RFC 9449) from an authorization server that supports DPoP. An attacker has copied such a token and the DPoP proof of an earlier request from a proxy log and sends both as shown. The proof's signature is valid, its jwk matches cnf.jkt in the token, and iat is within the accepted window. The API answers 401 with error=\"invalid_dpop_proof\". Why?",
        "de": "In einer Testumgebung akzeptiert die Expenses API DPoP-gebundene Access Tokens (RFC 9449) von einem Authorization Server, der DPoP unterstützt. Ein Angreifer hat ein solches Token und den DPoP-Proof einer früheren Anfrage aus einem Proxy-Log kopiert und schickt beides wie gezeigt. Die Signatur des Proofs ist gültig, sein jwk passt zu cnf.jkt im Token, und iat liegt im erlaubten Zeitfenster. Die API antwortet mit 401 und error=\"invalid_dpop_proof\". Warum?"
      },
      "code": [
        {
          "lang": "http",
          "text": "POST /reports/42/approve HTTP/1.1\nHost: api.expenses.example.com\nAuthorization: DPoP eyJhbGciOiJSUzI1NiIs…    (access token with \"cnf\": {\"jkt\": \"0ZcOCORZNYy…\"})\nDPoP: eyJ0eXAiOiJkcG9wK2p3dCIs…\n\nDPoP proof, decoded:\nheader  {\"typ\":\"dpop+jwt\",\"alg\":\"ES256\",\"jwk\":{\"kty\":\"EC\",\"crv\":\"P-256\",…}}\npayload {\"jti\":\"e1j3V_bKic8-LAEB\",\"htm\":\"GET\",\n         \"htu\":\"https://api.expenses.example.com/reports\",\n         \"iat\":1797499800,\"ath\":\"fUHyO2r2Z3DZ53EsNrWBb0xWXoaNy59IiKCAqksmQEo\"}"
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "A DPoP proof must be signed by the authorization server; this one carries its own public key, so it is self-made and worthless.",
            "de": "Ein DPoP-Proof muss vom Authorization Server signiert sein; dieser trägt seinen eigenen Public Key, ist also selbst gemacht und wertlos."
          },
          "whyNot": {
            "en": "The client signs the proof with its own key by design; the public key in the header is compared with cnf.jkt, and that comparison is the binding.",
            "de": "Der Client signiert den Proof absichtlich mit seinem eigenen Schlüssel; der Public Key im Header wird mit cnf.jkt verglichen, und dieser Vergleich ist die Bindung."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "The proof was made for GET /reports; htm and htu do not match this request, and a new proof needs the private key.",
            "de": "Der Proof gilt für GET /reports; htm und htu passen nicht zu dieser Anfrage, und ein neuer Proof braucht den Private Key."
          },
          "correct": true
        },
        {
          "key": "C",
          "text": {
            "en": "The access token belongs in the DPoP header and the proof in Authorization; the attacker has swapped the two headers.",
            "de": "Das Access Token gehört in den DPoP-Header und der Proof in Authorization; der Angreifer hat die beiden Header vertauscht."
          },
          "whyNot": {
            "en": "RFC 9449 puts the access token into Authorization with the scheme DPoP and the proof into the DPoP header, exactly as shown.",
            "de": "RFC 9449 setzt das Access Token mit dem Schema DPoP in Authorization und den Proof in den DPoP-Header, genau wie gezeigt."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "ath must be the hash of the refresh token, which the attacker does not have; that alone makes the proof invalid here.",
            "de": "ath muss der Hash des Refresh Tokens sein, das der Angreifer nicht hat; schon das allein macht den Proof hier ungültig."
          },
          "whyNot": {
            "en": "ath is the hash of the access token, which the attacker has; refresh tokens are never sent to the resource server.",
            "de": "ath ist der Hash des Access Tokens, das der Angreifer hat; Refresh Tokens gehen nie an den Resource Server."
          }
        }
      ],
      "explanation": {
        "en": "DPoP binds a token to a key pair of the client: the authorization server writes the key's thumbprint into cnf.jkt, and every request needs a fresh proof JWT signed with the private key, covering method (htm), URL (htu), time (iat), a unique ID (jti) and the hash of the access token (ath). The resource server checks all of them, so a proof for another method or URL fails; an identical replay is limited by the short acceptance window for iat and can be caught by remembering jti values within it. The attacker holds the token and an old proof, but not the private key that a new proof needs.",
        "de": "DPoP bindet ein Token an ein Schlüsselpaar des Clients: Der Authorization Server schreibt den Fingerabdruck des Schlüssels in cnf.jkt, und jede Anfrage braucht einen frischen Proof-JWT, signiert mit dem Private Key, der Methode (htm), URL (htu), Zeit (iat), eine eindeutige ID (jti) und den Hash des Access Tokens (ath) abdeckt. Der Resource Server prüft alles, darum scheitert ein Proof für eine andere Methode oder URL; eine identische Wiederholung begrenzt das kurze Zeitfenster für iat, und wer die jti-Werte darin speichert, erkennt sie. Der Angreifer hat das Token und einen alten Proof, aber nicht den Private Key, den ein neuer Proof braucht."
      },
      "lab": [],
      "source": "RFC 9449 §4.2, §4.3, §6.1, §7.1, §11.1"
    },
    {
      "id": "X-09",
      "objective": "L4",
      "type": "multi",
      "kind": "contrast",
      "prompt": {
        "en": "Example Corp evaluates sender-constrained access tokens instead of plain bearer tokens. Which statements are correct? Select all that apply.",
        "de": "Example Corp prüft sender-gebundene Access Tokens statt einfacher Bearer Tokens. Welche Aussagen stimmen? Wähle alle zutreffenden."
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "DPoP encrypts the access token with the client's public key, so whoever copies it from a log can no longer read any of its claims.",
            "de": "DPoP verschlüsselt das Access Token mit dem Public Key des Clients, darum kann niemand, der es aus einem Log kopiert, seine Claims noch lesen."
          },
          "whyNot": {
            "en": "DPoP signs, it does not encrypt; the token stays as readable as before, the binding is the thumbprint.",
            "de": "DPoP signiert, es verschlüsselt nicht; das Token bleibt so lesbar wie vorher, die Bindung ist der Fingerabdruck."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "A bearer token from a log works for anyone until it expires; with DPoP each call also needs a proof signed with the client's key.",
            "de": "Ein Bearer Token aus einem Log gilt bis zum Ablauf für jeden; mit DPoP braucht jeder Aufruf auch einen Proof mit dem Schlüssel des Clients."
          },
          "correct": true
        },
        {
          "key": "C",
          "text": {
            "en": "DPoP also stops XSS in the SPA: as long as the private key is non-extractable, injected script can no longer use the token.",
            "de": "DPoP stoppt auch XSS in der SPA: Solange der Private Key nicht exportierbar ist, kann eingeschleustes Script das Token nicht mehr benutzen."
          },
          "whyNot": {
            "en": "Non-extractable only means the key cannot be exported; injected script can still have the browser sign fresh proofs while the page is open (RFC 9449 §11.4).",
            "de": "Nicht exportierbar heisst nur, dass sich der Schlüssel nicht exportieren lässt; eingeschleustes Script kann den Browser weiterhin frische Proofs signieren lassen, solange die Seite offen ist (RFC 9449 §11.4)."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "With mTLS-bound tokens (RFC 8705), the API compares the certificate hash in cnf with the client certificate of the TLS connection.",
            "de": "Bei mTLS-gebundenen Tokens (RFC 8705) vergleicht die API den Zertifikats-Hash in cnf mit dem Client-Zertifikat der TLS-Verbindung."
          },
          "correct": true
        },
        {
          "key": "E",
          "text": {
            "en": "A sender-constrained token no longer needs an audience: since only its holder can use it, every API may accept it safely.",
            "de": "Ein sender-gebundenes Token braucht keinen Empfänger mehr: Da nur sein Besitzer es benutzen kann, darf jede API es gefahrlos annehmen."
          },
          "whyNot": {
            "en": "Sender binding and audience restriction protect against different things; RFC 9700 recommends both, and an API must reject tokens meant for another API.",
            "de": "Senderbindung und Empfängerbindung schützen vor Verschiedenem; RFC 9700 empfiehlt beide, und eine API muss Tokens für eine andere API ablehnen."
          }
        }
      ],
      "explanation": {
        "en": "A bearer token works like cash: whoever has it can use it until exp (B). Sender-constrained tokens are bound to a key the client holds: DPoP at the application layer, with a signed proof per request and the key thumbprint in cnf.jkt; mTLS at the transport layer, with the certificate thumbprint in cnf (x5t#S256), which the API compares with the certificate presented in the TLS handshake (D). A stolen copy without the key is useless. The limit: code that runs inside the client can have the key sign new proofs while the app is online.",
        "de": "Ein Bearer Token funktioniert wie Bargeld: Wer es hat, kann es bis exp benutzen (B). Sender-gebundene Tokens sind an einen Schlüssel des Clients gebunden: DPoP auf Anwendungsebene, mit einem signierten Proof pro Anfrage und dem Fingerabdruck des Schlüssels in cnf.jkt; mTLS auf Transportebene, mit dem Fingerabdruck des Zertifikats in cnf (x5t#S256), den die API mit dem im TLS-Handshake vorgelegten Zertifikat vergleicht (D). Eine gestohlene Kopie ohne Schlüssel ist nutzlos. Die Grenze: Code, der im Client läuft, kann den Schlüssel neue Proofs signieren lassen, solange die App online ist."
      },
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 13
        }
      ],
      "source": "RFC 6750 §1.2; RFC 9449 §1, §6.1, §11.4; RFC 8705 §3, §3.1; RFC 9700 §2.2.1, §2.3"
    },
    {
      "id": "X-10",
      "objective": "L5",
      "type": "order",
      "kind": "sequence",
      "prompt": {
        "en": "A confidential web client of Example Corp uses an authorization server that supports pushed authorization requests (PAR, RFC 9126) and sends the iss parameter (RFC 9207). Put the steps of a sign-in into the correct order.",
        "de": "Ein Confidential Web Client von Example Corp nutzt einen Authorization Server, der Pushed Authorization Requests (PAR, RFC 9126) unterstützt und den Parameter iss mitschickt (RFC 9207). Bringe die Schritte einer Anmeldung in die richtige Reihenfolge."
      },
      "items": [
        {
          "en": "The client POSTs all authorization parameters (redirect_uri, scope, state, code_challenge) to the PAR endpoint and authenticates itself.",
          "de": "Der Client schickt alle Autorisierungsparameter (redirect_uri, scope, state, code_challenge) per POST an den PAR-Endpunkt und weist sich aus."
        },
        {
          "en": "The authorization server checks the request and answers 201 with a short-lived request_uri and expires_in.",
          "de": "Der Authorization Server prüft die Anfrage und antwortet mit 201, einer kurzlebigen request_uri und expires_in."
        },
        {
          "en": "The client sends the browser to /authorize with only client_id and request_uri.",
          "de": "Der Client schickt den Browser mit nur client_id und request_uri zu /authorize."
        },
        {
          "en": "The user signs in; the server sends the browser back to the redirect URI with code, state and iss.",
          "de": "Die Person meldet sich an; der Server schickt den Browser mit code, state und iss zur Redirect-URI zurück."
        },
        {
          "en": "The client checks iss and state, then redeems the code with client authentication and its code_verifier.",
          "de": "Der Client prüft iss und state und löst dann den Code mit Client-Authentisierung und seinem code_verifier ein."
        }
      ],
      "explanation": {
        "en": "PAR moves the authorization parameters out of the browser URL into a direct, authenticated request: the server knows which client asks for what before any user interaction, the browser can neither read nor alter the parameters, and URL length no longer matters. The browser carries only a reference (request_uri), which is short-lived and used once. The response is then handled as usual: first iss (against mix-up) and state, then the code redemption with PKCE.",
        "de": "PAR verlegt die Autorisierungsparameter aus der Browser-URL in eine direkte, authentisierte Anfrage: Der Server weiss vor jeder Benutzerinteraktion, welcher Client was verlangt, der Browser kann die Parameter weder lesen noch ändern, und die URL-Länge spielt keine Rolle mehr. Der Browser trägt nur eine Referenz (request_uri), die kurzlebig ist und nur einmal gilt. Die Antwort wird dann wie üblich behandelt: zuerst iss (gegen Mix-up) und state, dann die Code-Einlösung mit PKCE."
      },
      "whyNot": [
        {
          "en": "3 before 1–2 – The request_uri only exists after the push; sending the full parameters to /authorize instead gives up what PAR adds.",
          "de": "3 vor 1–2 – Die request_uri gibt es erst nach dem Push; schickt man stattdessen alle Parameter an /authorize, verschenkt man, was PAR bringt."
        },
        {
          "en": "1 after 4 – The server is meant to authenticate the client and validate the parameters before the user interacts; afterwards is too late.",
          "de": "1 nach 4 – Der Server soll den Client authentisieren und die Parameter prüfen, bevor die Person interagiert; danach ist es zu spät."
        },
        {
          "en": "5 before 4, or iss checked after redeeming – Checking iss only after the redemption is too late: the code may already have gone to the wrong token endpoint.",
          "de": "5 vor 4, oder iss erst nach dem Einlösen geprüft – iss erst nach der Einlösung zu prüfen, ist zu spät: Der Code kann dann schon beim falschen Token-Endpunkt gelandet sein."
        }
      ],
      "lab": [],
      "source": "RFC 9126 §1, §2.1, §2.2, §4; RFC 9207 §2.4; RFC 7636 §4.5"
    },
    {
      "id": "X-11",
      "objective": "L5",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "Example Corp's travel app, a single-page app (public client), lets staff sign in either with Example Corp's own authorization server or with a partner's, and uses the same redirect URI for both. The partner's server has been compromised. Mia chooses \"partner\"; the attacker sends her browser on to Example Corp's server, where she signs in normally. The code comes back to the travel app, which redeems it, with its code_verifier, at the token endpoint of the partner it thinks it is talking to. Which measure stops this mix-up attack?",
        "de": "Die Reise-App von Example Corp, eine Single-Page-App (Public Client), lässt Mitarbeitende sich entweder beim eigenen Authorization Server von Example Corp oder bei dem eines Partners anmelden und nutzt für beide dieselbe Redirect-URI. Der Server des Partners ist kompromittiert. Mia wählt \"Partner\"; der Angreifer leitet ihren Browser weiter zum Server von Example Corp, wo sie sich normal anmeldet. Der Code kommt zur Reise-App zurück, die ihn mit ihrem code_verifier beim Token-Endpunkt des Partners einlöst, mit dem sie zu sprechen glaubt. Welche Massnahme stoppt diesen Mix-up-Angriff?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Check state: the attacker cannot know the value, so a response routed through the partner's server fails the comparison.",
            "de": "state prüfen: Der Angreifer kennt den Wert nicht, darum scheitert eine über den Partner-Server umgeleitete Antwort am Vergleich."
          },
          "whyNot": {
            "en": "The app created state for this browser, and the attacker passes it on unchanged, so the comparison succeeds.",
            "de": "Die App hat state für diesen Browser erzeugt, und der Angreifer reicht ihn unverändert weiter, also gelingt der Vergleich."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "Use PKCE with S256: the server binds the code to the challenge, so the attacker cannot redeem the code without the verifier.",
            "de": "PKCE mit S256 verwenden: Der Server bindet den Code an die Challenge, darum kann der Angreifer ihn ohne Verifier nicht einlösen."
          },
          "whyNot": {
            "en": "The app itself sends the code together with its verifier to the endpoint it believes in, which is the attacker's; for a public client the attacker can then redeem both at Example Corp's server (RFC 9700 §4.4.1).",
            "de": "Die App selbst schickt den Code samt Verifier an den Endpunkt, den sie für richtig hält, also an den des Angreifers; bei einem Public Client kann dieser dann beides beim Server von Example Corp einlösen (RFC 9700 §4.4.1)."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "Check the iss parameter (RFC 9207): it names Example Corp's server, not the partner the app asked, so the app stops.",
            "de": "Den Parameter iss prüfen (RFC 9207): Er nennt den Server von Example Corp, nicht den angefragten Partner, also bricht die App ab."
          },
          "correct": true
        },
        {
          "key": "D",
          "text": {
            "en": "Register the redirect URI exactly, without wildcards, at both servers, so that the code can only ever reach the app itself.",
            "de": "Die Redirect-URI bei beiden Servern exakt registrieren, ohne Platzhalter, damit der Code immer nur bei der App selbst ankommt."
          },
          "whyNot": {
            "en": "The redirect URI was matched exactly and the code did reach the app; the problem is where the app sends it next.",
            "de": "Die Redirect-URI wurde exakt abgeglichen, und der Code kam bei der App an; das Problem ist, wohin die App ihn danach schickt."
          }
        }
      ],
      "explanation": {
        "en": "In a mix-up attack the code really does come back to the right client; the client itself then sends it to the wrong token endpoint, because it cannot tell which server produced the response. With RFC 9207 every authorization response carries the issuer's identifier in iss; the client compares it with the issuer it sent the request to and aborts on a mismatch. RFC 9700 requires clients that talk to more than one authorization server to defend against mix-up this way; a distinct redirect URI per server should only be used if iss is not available. That matters at Entra: its discovery document does not announce iss support (no authorization_response_iss_parameter_supported), so a client that uses Entra next to other servers needs its own redirect URI per server.",
        "de": "Beim Mix-up-Angriff kommt der Code tatsächlich zum richtigen Client zurück; der Client selbst schickt ihn dann zum falschen Token-Endpunkt, weil er nicht erkennen kann, welcher Server die Antwort erzeugt hat. Mit RFC 9207 trägt jede Autorisierungsantwort die Kennung des Ausstellers in iss; der Client vergleicht sie mit dem Aussteller, an den er die Anfrage geschickt hat, und bricht bei Abweichung ab. RFC 9700 verlangt von Clients, die mit mehr als einem Authorization Server sprechen, diese Abwehr gegen Mix-up; eine eigene Redirect-URI pro Server soll nur dienen, wenn iss nicht verfügbar ist. Das betrifft Entra: Sein Discovery-Dokument kündigt iss nicht an (kein authorization_response_iss_parameter_supported), ein Client, der Entra neben anderen Servern nutzt, braucht also pro Server eine eigene Redirect-URI."
      },
      "lab": [],
      "source": "RFC 9700 §4.4.1, §4.4.2; RFC 9207 §2, §2.4; Entra OpenID-Discovery-Dokument"
    },
    {
      "id": "X-12",
      "objective": "L5",
      "type": "single",
      "kind": "reasoning",
      "prompt": {
        "en": "A pen test of Example Expenses finds that https://expenses.example.com/go?url=<any address> forwards the browser to any address. The registered redirect URI is exactly https://expenses.example.com/auth/callback, and the app uses code + PKCE. The team argues: \"Not an OAuth problem, our redirect URI is exact.\" How do you assess this, based on RFC 9700?",
        "de": "Ein Pentest von Example Expenses zeigt, dass https://expenses.example.com/go?url=<beliebige Adresse> den Browser an jede beliebige Adresse weiterleitet. Die registrierte Redirect-URI ist exakt https://expenses.example.com/auth/callback, und die App nutzt Code + PKCE. Das Team meint: \"Kein OAuth-Problem, unsere Redirect-URI ist exakt.\" Wie beurteilst du das, gestützt auf RFC 9700?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Disagree: clients must not expose open redirectors; as soon as any redirect check is looser, they leak codes or tokens.",
            "de": "Widersprechen: Clients dürfen keine offenen Redirectors anbieten; sobald eine Redirect-Prüfung lockerer ist, leaken Codes oder Tokens."
          },
          "correct": true
        },
        {
          "key": "B",
          "text": {
            "en": "Agree: with exact matching and PKCE, an open redirector cannot touch the OAuth flow, so it is purely a usability topic.",
            "de": "Zustimmen: Mit exaktem Abgleich und PKCE kann ein offener Redirector den OAuth-Ablauf nicht berühren; es ist ein reines Usability-Thema."
          },
          "whyNot": {
            "en": "Exact matching protects only as long as every check stays exact; the RFC does not make an exception for clients that already match exactly.",
            "de": "Der exakte Abgleich schützt nur, solange jede Prüfung exakt bleibt; der RFC macht keine Ausnahme für Clients, die bereits exakt abgleichen."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "Disagree, but the fix is to register /go as a second redirect URI so that Entra checks every forwarding target.",
            "de": "Widersprechen, aber die Lösung ist, /go als zweite Redirect-URI zu registrieren, damit Entra jedes Weiterleitungsziel prüft."
          },
          "whyNot": {
            "en": "Registering /go would point the OAuth response straight at the forwarding page and make the leak easier, not harder.",
            "de": "/go zu registrieren, würde die OAuth-Antwort direkt auf die Weiterleitungsseite lenken und das Leck einfacher machen, nicht schwerer."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "Agree, as long as /go only forwards to https addresses, because then no code can leak over an unencrypted connection.",
            "de": "Zustimmen, solange /go nur an https-Adressen weiterleitet, denn dann kann kein Code über eine unverschlüsselte Verbindung leaken."
          },
          "whyNot": {
            "en": "The attacker's own server can use https; the problem is who receives the code, not the encryption of the connection.",
            "de": "Auch der Server des Angreifers kann https nutzen; das Problem ist, wer den Code erhält, nicht die Verschlüsselung der Verbindung."
          }
        }
      ],
      "explanation": {
        "en": "RFC 9700 says clients and authorization servers must not expose URLs that forward the browser to arbitrary URIs, and that a client should only redirect to allowed targets. The reason: as soon as some redirect URI check is looser (a pattern, an extra registered URI, a later change, another server the app uses), the attacker can route the authorization response through the redirector to their own server; tokens in a fragment are even carried along by the browser on a redirect. The fix is an allow list or relative paths only for /go.",
        "de": "RFC 9700 sagt, Clients und Authorization Server dürfen keine URLs anbieten, die den Browser an beliebige URIs weiterleiten, und ein Client soll nur an erlaubte Ziele weiterleiten. Der Grund: Sobald irgendeine Prüfung der Redirect-URI lockerer ist (ein Muster, eine zusätzliche registrierte URI, eine spätere Änderung, ein anderer Server, den die App nutzt), kann der Angreifer die Autorisierungsantwort über den Redirector zu seinem eigenen Server lenken; Tokens im Fragment nimmt der Browser bei einer Weiterleitung sogar mit. Die Lösung ist eine Zulassungsliste oder nur relative Pfade für /go."
      },
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 4
        }
      ],
      "source": "RFC 9700 §2.1, §4.1.2, §4.11.1"
    },
    {
      "id": "X-13",
      "objective": "L6",
      "type": "single",
      "kind": "diagnose",
      "prompt": {
        "en": "Mia clicks \"Sign out\" in Example Expenses (BFF), then \"Sign in\" again, and is signed in at once without seeing a sign-in page. The BFF's log shows the following. What is the cause?",
        "de": "Mia klickt in Example Expenses (BFF) auf \"Abmelden\", dann wieder auf \"Anmelden\", und ist sofort angemeldet, ohne eine Anmeldeseite zu sehen. Das Log des BFF zeigt Folgendes. Was ist die Ursache?"
      },
      "code": [
        {
          "lang": "text",
          "text": "10:00:01 POST /logout          session 7f3a deleted; Set-Cookie: __Host-Http-session=; Max-Age=0\n10:00:05 GET  /login           no session cookie → 302 https://login.microsoftonline.com/8f2c6d1e-…/oauth2/v2.0/authorize?…\n10:00:06 GET  /auth/callback   code=1.AXkAq9…(new), state ok → POST /token → 200\n10:00:06 new session 91bc for mia.keller@example.com"
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "The BFF still held Mia's refresh token and quietly used it to open the new session without asking Entra.",
            "de": "Das BFF hatte Mias Refresh Token noch und hat damit still die neue Sitzung geöffnet, ohne Entra zu fragen."
          },
          "whyNot": {
            "en": "The log shows a new round trip through /authorize and a new code; no refresh token was involved.",
            "de": "Das Log zeigt einen neuen Umweg über /authorize und einen neuen Code; kein Refresh Token war beteiligt."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "The browser ignored Max-Age=0 for the __Host-Http- cookie and sent the old session cookie along with the login request.",
            "de": "Der Browser hat Max-Age=0 beim __Host-Http--Cookie ignoriert und das alte Sitzungs-Cookie mit dem Login-Request mitgeschickt."
          },
          "whyNot": {
            "en": "Max-Age=0 deletes the cookie, and the log shows that /login arrived without one.",
            "de": "Max-Age=0 löscht das Cookie, und das Log zeigt, dass /login ohne Cookie ankam."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "The browser replayed the old authorization code from its history, and Entra accepted that code a second time.",
            "de": "Der Browser hat den alten Authorization Code aus dem Verlauf erneut geschickt, und Entra hat diesen Code ein zweites Mal akzeptiert."
          },
          "whyNot": {
            "en": "Authorization codes are short-lived and single-use; the log shows a fresh code from a new authorization request.",
            "de": "Authorization Codes sind kurzlebig und nur einmal gültig; das Log zeigt einen frischen Code aus einer neuen Autorisierungsanfrage."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "Only the BFF's session ended; Mia's session at Entra is still alive, so Entra issued a new code without asking.",
            "de": "Nur die Sitzung des BFF endete; Mias Sitzung bei Entra lebt noch, darum stellte Entra ohne Rückfrage einen neuen Code aus."
          },
          "correct": true
        }
      ],
      "explanation": {
        "en": "There are three layers: the app's session (the BFF cookie), the identity provider's session (Entra's own cookie at login.microsoftonline.com) and the tokens. This logout ended only the first, so the next /authorize ran through Entra's single sign-on and produced a new code at once. A complete logout also sends the browser to Entra's end_session_endpoint (OIDC RP-initiated logout), with id_token_hint and a registered post_logout_redirect_uri; Entra then ends its session and can notify other apps.",
        "de": "Es gibt drei Ebenen: die Sitzung der App (das BFF-Cookie), die Sitzung des Identity Providers (das eigene Cookie von Entra auf login.microsoftonline.com) und die Tokens. Dieser Logout beendete nur die erste, darum lief das nächste /authorize über das Single Sign-on von Entra und ergab sofort einen neuen Code. Ein vollständiger Logout schickt den Browser zusätzlich zum end_session_endpoint von Entra (OIDC RP-Initiated Logout), mit id_token_hint und einer registrierten post_logout_redirect_uri; Entra beendet dann seine Sitzung und kann andere Apps benachrichtigen."
      },
      "lab": [
        {
          "flow": "bff",
          "step": 4
        }
      ],
      "source": "OIDC RP-Initiated Logout 1.0 §2, §3; RFC 6749 §4.1.2"
    },
    {
      "id": "X-14",
      "objective": "L6",
      "type": "single",
      "kind": "contrast",
      "prompt": {
        "en": "Example Corp runs three server-side web apps on one OpenID Provider. When Mia signs out of one of them, the other two should end their sessions as well. Which statement about the OIDC logout mechanisms is correct?",
        "de": "Example Corp betreibt drei serverseitige Web-Apps an einem OpenID Provider. Meldet sich Mia bei einer davon ab, sollen auch die beiden anderen ihre Sitzung beenden. Welche Aussage über die Logout-Mechanismen von OIDC stimmt?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "RP-initiated logout alone is enough: once the first app redirects to the end_session_endpoint, the other apps' session cookies are void too.",
            "de": "RP-Initiated Logout allein genügt: Sobald die erste App zum end_session_endpoint umleitet, sind auch die Sitzungs-Cookies der anderen Apps ungültig."
          },
          "whyNot": {
            "en": "Each app's cookie belongs to that app; the provider cannot clear it and has to notify each app.",
            "de": "Das Cookie jeder App gehört dieser App; der Provider kann es nicht löschen und muss jede App benachrichtigen."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "In back-channel logout the provider POSTs a signed logout token to each app's server, without going through Mia's browser.",
            "de": "Beim Back-Channel Logout schickt der Provider ein signiertes Logout-Token an den Server jeder App, ohne Umweg über Mias Browser."
          },
          "correct": true
        },
        {
          "key": "C",
          "text": {
            "en": "Front-channel logout is the more reliable choice, because it runs in Mia's browser, which sends every app's cookies even in hidden iframes.",
            "de": "Front-Channel Logout ist die zuverlässigere Wahl, weil er in Mias Browser läuft, der die Cookies jeder App auch in versteckten iframes mitschickt."
          },
          "whyNot": {
            "en": "It is the other way round: the front channel depends on the browser, and when third-party cookies are blocked the iframe may not see the app's session; the spec warns about this.",
            "de": "Es ist umgekehrt: Der Front Channel hängt vom Browser ab, und wenn Drittanbieter-Cookies blockiert sind, sieht das iframe die Sitzung der App womöglich nicht; die Spezifikation warnt davor."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "Back-channel logout also revokes the access tokens issued in that session, so APIs reject them at once without any extra check.",
            "de": "Back-Channel Logout widerruft auch die in dieser Sitzung ausgestellten Access Tokens, darum lehnen APIs sie sofort ab, ohne zusätzliche Prüfung."
          },
          "whyNot": {
            "en": "The logout specs end sessions (and say refresh tokens without offline_access should be revoked); self-contained access tokens stay valid until exp.",
            "de": "Die Logout-Spezifikationen beenden Sitzungen (und sagen, Refresh Tokens ohne offline_access sollen widerrufen werden); in sich geschlossene Access Tokens bleiben bis exp gültig."
          }
        }
      ],
      "explanation": {
        "en": "RP-initiated logout ends the session at the provider; the provider then has to tell the other apps, either through the browser (front channel) or directly (back channel). In back-channel logout it sends a logout token, a signed JWT with iss, aud, iat, exp, jti, an events claim for back-channel logout and sub and/or sid, but never a nonce, to each app's registered back-channel logout URI; the app validates it and ends the matching session. This works without the user's browser.",
        "de": "RP-Initiated Logout beendet die Sitzung beim Provider; der Provider muss danach die anderen Apps informieren, entweder über den Browser (Front Channel) oder direkt (Back Channel). Beim Back-Channel Logout schickt er ein Logout-Token, ein signiertes JWT mit iss, aud, iat, exp, jti, einem events-Claim für Back-Channel Logout und sub und/oder sid, aber nie mit nonce, an die registrierte Back-Channel-Logout-URI jeder App; die App prüft es und beendet die passende Sitzung. Das funktioniert ohne den Browser der Person."
      },
      "lab": [],
      "source": "OIDC RP-Initiated Logout 1.0 §2; OIDC Back-Channel Logout 1.0 §2.4–§2.7; OIDC Front-Channel Logout 1.0 §2, §4.1"
    },
    {
      "id": "X-15",
      "objective": "L7",
      "type": "single",
      "kind": "diagnose",
      "prompt": {
        "en": "Example Corp has made the Expenses API multi-tenant (\"Accounts in any organizational directory\") so that subsidiaries with their own tenants can use it. An audit finds that the API accepted the token below; tenant 6b1f0c3e-… belongs to none of the subsidiaries. What is the flaw?",
        "de": "Example Corp hat die Expenses API Multi-Tenant gemacht (\"Accounts in any organizational directory\"), damit Tochterfirmen mit eigenem Tenant sie nutzen können. Ein Audit zeigt, dass die API das Token unten angenommen hat; der Tenant 6b1f0c3e-… gehört zu keiner Tochterfirma. Wo liegt der Fehler?"
      },
      "code": [
        {
          "lang": "text",
          "text": "Validation settings of the Expenses API (excerpt):\n  signing keys     https://login.microsoftonline.com/common/discovery/v2.0/keys\n  audience         a9e3b4c6-1d2f-4a7e-b8c9-0e1f2a3b4c5d\n  lifetime         validated\n  issuer           not validated   // \"differs per tenant\"\n\nAccepted token, payload (excerpt):\n{ \"aud\": \"a9e3b4c6-1d2f-4a7e-b8c9-0e1f2a3b4c5d\",\n  \"iss\": \"https://login.microsoftonline.com/6b1f0c3e-…/v2.0\",\n  \"tid\": \"6b1f0c3e-…\", \"scp\": \"Expenses.ReadWrite\", \"ver\": \"2.0\" }"
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "The token must be forged: Entra only issues tokens for an API to users of the tenant in which the API is registered.",
            "de": "Das Token muss gefälscht sein: Entra stellt Tokens für eine API nur Benutzern des Tenants aus, in dem die API registriert ist."
          },
          "whyNot": {
            "en": "Foreign tenants do get tokens once the app is consented there; that is what multi-tenant means.",
            "de": "Fremde Tenants erhalten Tokens, sobald der App dort zugestimmt wurde; genau das bedeutet Multi-Tenant."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "Nothing is wrong: a valid signature and the right aud show that an admin of that tenant consented, so it is a customer.",
            "de": "Nichts ist falsch: Gültige Signatur und richtiges aud zeigen, dass ein Admin dieses Tenants zugestimmt hat, also ist es ein Kunde."
          },
          "whyNot": {
            "en": "Consent can come from any tenant, including one the attacker created for this purpose.",
            "de": "Der Consent kann aus jedem Tenant kommen, auch aus einem, den der Angreifer eigens dafür angelegt hat."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "Any Entra tenant can consent to a multi-tenant API; the API must check iss against tid and allow only listed tenants.",
            "de": "Jeder Entra-Tenant kann einer Multi-Tenant-API zustimmen; die API muss iss mit tid abgleichen und nur gelistete Tenants zulassen."
          },
          "correct": true
        },
        {
          "key": "D",
          "text": {
            "en": "The aud check is too weak: with the App ID URI instead of the client ID as aud, a foreign tenant could not get a token.",
            "de": "Die aud-Prüfung ist zu schwach: Mit der App ID URI statt der Client-ID als aud bekäme ein fremder Tenant kein Token."
          },
          "whyNot": {
            "en": "In v2 tokens aud is always the API's client ID; the form of aud does not change who can obtain a token.",
            "de": "In v2-Tokens ist aud immer die Client-ID der API; die Form von aud ändert nichts daran, wer ein Token erhält."
          }
        }
      ],
      "explanation": {
        "en": "At Entra a multi-tenant app gets a service principal in every tenant whose user or admin consents, and Entra then issues tokens for it to that tenant's users; anyone can create a tenant and consent. A valid signature and the right aud therefore only prove \"Entra issued this for my API\", not \"for one of my customers\". Microsoft requires multi-tenant apps to check that iss matches the issuer for the token's tid and recommends using the tenant GUID to restrict who may sign in; the API needs an explicit list of allowed tid values.",
        "de": "Bei Entra erhält eine Multi-Tenant-App einen Service Principal in jedem Tenant, dessen Benutzer oder Admin zustimmt, und Entra stellt dann den Benutzern dieses Tenants Tokens für sie aus; jeder kann einen Tenant anlegen und zustimmen. Gültige Signatur und richtiges aud beweisen also nur \"Entra hat das für meine API ausgestellt\", nicht \"für einen meiner Kunden\". Microsoft verlangt, dass Multi-Tenant-Apps prüfen, ob iss zum Aussteller für die tid des Tokens passt, und empfiehlt, mit der Tenant-GUID einzuschränken, wer sich anmelden darf; die API braucht eine ausdrückliche Liste erlaubter tid-Werte."
      },
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 16
        }
      ],
      "source": "MS Learn: Convert single-tenant app to multitenant; MS Learn: Access token claims"
    },
    {
      "id": "X-16",
      "objective": "L7",
      "type": "single",
      "kind": "contrast",
      "prompt": {
        "en": "Three workloads need Entra tokens without a user: (1) a container app in Example Corp's Azure subscription that calls the Expenses API, (2) a GitHub Actions workflow that deploys to Azure, (3) an import job on an on-premises server that is not Azure Arc-enabled and has no identity provider of its own. Which assignment follows Microsoft's guidance?",
        "de": "Drei Workloads brauchen Entra-Tokens ohne Benutzer: (1) eine Container-App in der Azure-Subscription von Example Corp, die die Expenses API aufruft, (2) ein GitHub-Actions-Workflow, der nach Azure deployt, (3) ein Import-Job auf einem lokalen Server, der nicht über Azure Arc angebunden ist und keinen eigenen Identity Provider hat. Welche Zuordnung folgt den Empfehlungen von Microsoft?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "(1) client secret in the app settings, (2) federated credential that trusts GitHub, (3) managed identity.",
            "de": "(1) Client Secret in den App-Einstellungen, (2) Federated Credential mit Vertrauen zu GitHub, (3) Managed Identity."
          },
          "whyNot": {
            "en": "A secret is avoidable where a managed identity is available, and a server that is neither in Azure nor Arc-enabled has no managed identity.",
            "de": "Ein Secret ist vermeidbar, wo eine Managed Identity verfügbar ist, und ein Server, der weder in Azure läuft noch über Azure Arc angebunden ist, hat keine Managed Identity."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "(1) managed identity, (2) client secret in the GitHub secrets, (3) client secret in the job's configuration file.",
            "de": "(1) Managed Identity, (2) Client Secret in den GitHub Secrets, (3) Client Secret in der Konfigurationsdatei des Jobs."
          },
          "whyNot": {
            "en": "Secrets in GitHub and in a configuration file are long-lived and can leak; federation and a certificate remove or protect that credential.",
            "de": "Secrets in GitHub und in einer Konfigurationsdatei sind langlebig und können leaken; Federation und Zertifikat beseitigen oder schützen dieses Credential."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "(1) federated credential that trusts GitHub, (2) certificate in the GitHub secrets, (3) managed identity.",
            "de": "(1) Federated Credential mit Vertrauen zu GitHub, (2) Zertifikat in den GitHub Secrets, (3) Managed Identity."
          },
          "whyNot": {
            "en": "The container app runs in Azure and has no GitHub token to federate with, and the on-premises server without Azure Arc has no managed identity.",
            "de": "Die Container-App läuft in Azure und hat kein GitHub-Token für eine Federation, und der lokale Server ohne Azure Arc hat keine Managed Identity."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "(1) managed identity, (2) federated credential that trusts GitHub, (3) certificate (signed client assertion).",
            "de": "(1) Managed Identity, (2) Federated Credential mit Vertrauen zu GitHub, (3) Zertifikat (signierte Client Assertion)."
          },
          "correct": true
        }
      ],
      "explanation": {
        "en": "Microsoft's order for identities without a user: on Azure compute use a managed identity, where Azure manages the credential and nobody can see it (1). Outside Azure, but with an identity provider Entra can trust, such as GitHub's OIDC tokens, use workload identity federation: Entra accepts the external token if issuer, subject and audience match the federated credential, which can sit on an app registration or on a user-assigned managed identity (2). Only where neither is possible use a certificate credential (3), which is stronger than a secret because the private key never leaves the server and each assertion is short-lived.",
        "de": "Microsofts Reihenfolge für Identitäten ohne Benutzer: Auf Azure-Compute eine Managed Identity, bei der Azure das Credential verwaltet und niemand es sieht (1). Ausserhalb von Azure, aber mit einem Identity Provider, dem Entra vertrauen kann, etwa den OIDC-Tokens von GitHub: Workload Identity Federation; Entra akzeptiert das fremde Token, wenn Issuer, Subject und Audience zum Federated Credential passen, das an einer App-Registrierung oder an einer User-assigned Managed Identity hängen kann (2). Nur wo beides nicht geht, ein Zertifikat (3); es ist stärker als ein Secret, weil der Private Key den Server nie verlässt und jede Assertion kurzlebig ist."
      },
      "lab": [
        {
          "flow": "workload-federation",
          "step": 4
        },
        {
          "flow": "client-credentials",
          "step": 1
        }
      ],
      "source": "MS Learn: ROPC; MS Learn: Managed identities for Azure resources; MS Learn: Workload identity federation"
    },
    {
      "id": "X-17",
      "objective": "L8",
      "type": "single",
      "kind": "reasoning",
      "prompt": {
        "en": "The Example Expenses SPA has no server of its own and keeps its access token in localStorage. After a pen test finding about XSS, a developer proposes: \"From now on the SPA puts the token into a cookie with HttpOnly; then no script can read it any more.\" What is the decisive problem with this plan?",
        "de": "Die SPA von Example Expenses hat keinen eigenen Server und legt ihr Access Token im localStorage ab. Nach einem Pentest-Befund zu XSS schlägt ein Entwickler vor: \"Ab jetzt legt die SPA das Token in ein Cookie mit HttpOnly; dann kann es kein Script mehr lesen.\" Was ist das entscheidende Problem dieses Plans?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Script cannot create an HttpOnly cookie, the browser ignores it; only a server's response can set one, so the plan needs a backend.",
            "de": "Script kann kein HttpOnly-Cookie anlegen, der Browser ignoriert es; nur eine Serverantwort kann eines setzen, der Plan braucht also ein Backend."
          },
          "correct": true
        },
        {
          "key": "B",
          "text": {
            "en": "None, it closes the XSS gap: with the token in an HttpOnly cookie, injected script can neither read it nor act in Mia's name.",
            "de": "Keines, er schliesst die XSS-Lücke: Liegt das Token in einem HttpOnly-Cookie, kann eingeschleustes Script es weder lesen noch in Mias Namen handeln."
          },
          "whyNot": {
            "en": "Even a cookie set by a server only stops reading, not use: the browser attaches it to requests that injected script makes while the page is open, and a cookie-based API then needs CSRF protection.",
            "de": "Auch ein vom Server gesetztes Cookie verhindert nur das Lesen, nicht das Benutzen: Der Browser hängt es an Anfragen, die eingeschleustes Script schickt, solange die Seite offen ist, und eine Cookie-basierte API braucht dann CSRF-Schutz."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "HttpOnly turns the cookie into a session cookie that the browser deletes with the tab, so Mia has to sign in again in every new tab.",
            "de": "HttpOnly macht das Cookie zu einem Sitzungs-Cookie, das der Browser mit dem Tab löscht, darum muss sich Mia in jedem neuen Tab neu anmelden."
          },
          "whyNot": {
            "en": "Whether a cookie survives the tab depends on Expires or Max-Age, not on HttpOnly.",
            "de": "Ob ein Cookie den Tab überlebt, hängt von Expires oder Max-Age ab, nicht von HttpOnly."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "None, it is the BFF pattern of RFC 10017: the SPA sets an HttpOnly cookie with the token right after it has redeemed the code.",
            "de": "Keines, es ist das BFF-Muster aus RFC 10017: Die SPA setzt gleich nach dem Einlösen des Codes ein HttpOnly-Cookie mit dem Token."
          },
          "whyNot": {
            "en": "In a BFF the token never reaches the browser; the server keeps it and the cookie carries only a session reference.",
            "de": "Beim BFF erreicht das Token den Browser nie; der Server behält es, und das Cookie trägt nur einen Verweis auf die Sitzung."
          }
        }
      ],
      "explanation": {
        "en": "HttpOnly limits a cookie to HTTP requests, and the cookie specification tells the browser to ignore an HttpOnly cookie that arrives through a non-HTTP API such as document.cookie; so a SPA cannot hide a token from its own scripts this way. Besides, the token reaches the SPA's JavaScript in the body of the token response anyway. Only a server can set such a cookie, and once there is a server, it can just as well keep the tokens and hand the browser a session cookie: that is the BFF. RFC 10017 calls storing tokens in cookies from a browser-based client NOT RECOMMENDED.",
        "de": "HttpOnly beschränkt ein Cookie auf HTTP-Anfragen, und die Cookie-Spezifikation weist den Browser an, ein HttpOnly-Cookie zu ignorieren, das über eine Nicht-HTTP-Schnittstelle wie document.cookie kommt; so kann eine SPA ein Token also nicht vor ihren eigenen Scripts verstecken. Ausserdem erreicht das Token das JavaScript der SPA ohnehin im Body der Token-Antwort. Nur ein Server kann ein solches Cookie setzen, und gibt es einen Server, kann er die Tokens gleich selbst behalten und dem Browser ein Sitzungs-Cookie geben: Das ist das BFF. RFC 10017 bezeichnet es als NOT RECOMMENDED, dass ein browserbasierter Client Tokens in Cookies ablegt."
      },
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 9
        },
        {
          "flow": "bff",
          "step": 11
        }
      ],
      "source": "RFC 6265 §4.1.2.6, §5.3; RFC 10017 §6.1, §8.1"
    },
    {
      "id": "X-18",
      "objective": "L8",
      "type": "single",
      "kind": "diagnose",
      "prompt": {
        "en": "A team moves an older Example Corp web app to a SPA with MSAL. Its redirect URI https://travel.example.com/auth/callback is still registered under the \"Web\" platform. After sign-in, the token request from the browser fails as shown. What fixes it?",
        "de": "Ein Team stellt eine ältere Web-App von Example Corp auf eine SPA mit MSAL um. Ihre Redirect-URI https://travel.example.com/auth/callback ist noch unter der Plattform \"Web\" registriert. Nach der Anmeldung scheitert der Token-Request aus dem Browser wie gezeigt. Was behebt das?"
      },
      "code": [
        {
          "lang": "http",
          "text": "POST /8f2c6d1e-…/oauth2/v2.0/token\nHost: login.microsoftonline.com\nOrigin: https://travel.example.com\n\nHTTP/1.1 400 Bad Request\n{\"error\":\"invalid_request\",\n \"error_description\":\"AADSTS9002326: Cross-origin token redemption is permitted only for the 'Single-Page Application' client-type. …\"}"
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Add an Access-Control-Allow-Origin header for travel.example.com to the API that the SPA wants to call later.",
            "de": "Der API, die die SPA später aufrufen will, einen Header Access-Control-Allow-Origin für travel.example.com hinzufügen."
          },
          "whyNot": {
            "en": "The failing call goes to Entra's token endpoint, not to the API, and only the called server decides its own CORS headers.",
            "de": "Der scheiternde Aufruf geht an den Token-Endpunkt von Entra, nicht an die API, und nur der aufgerufene Server bestimmt seine CORS-Header."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "Register the redirect URI under the \"Single-page application\" platform, so that Entra allows cross-origin redemption for it.",
            "de": "Die Redirect-URI unter der Plattform \"Single-page application\" registrieren, damit Entra dafür das Cross-Origin-Einlösen erlaubt."
          },
          "correct": true
        },
        {
          "key": "C",
          "text": {
            "en": "Send the web app's existing client secret with the token request, so that Entra treats the browser as a confidential client.",
            "de": "Das bestehende Client Secret der Web-App im Token-Request mitschicken, damit Entra den Browser als Confidential Client behandelt."
          },
          "whyNot": {
            "en": "Entra refuses client credentials in requests that carry an Origin header, and a secret in the browser is not secret anyway.",
            "de": "Entra lehnt Client-Credentials in Anfragen mit Origin-Header ab, und ein Secret im Browser ist ohnehin kein Geheimnis."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "Switch to the implicit grant: it returns the tokens in the redirect, so no cross-origin call to the token endpoint is needed.",
            "de": "Auf den Implicit Grant umstellen: Er liefert die Tokens im Redirect, darum braucht es keinen Cross-Origin-Aufruf des Token-Endpunkts."
          },
          "whyNot": {
            "en": "The implicit grant puts tokens into the URL and should no longer be used (RFC 9700); the spa redirect type is the intended path.",
            "de": "Der Implicit Grant legt Tokens in die URL und soll nicht mehr verwendet werden (RFC 9700); der Redirect-Typ spa ist der vorgesehene Weg."
          }
        }
      ],
      "explanation": {
        "en": "The SPA's JavaScript calls login.microsoftonline.com from another origin; the browser lets it read the answer only if Entra allows that origin through CORS. Entra does that only for redirect URIs of type spa (Entra-specific); for a \"Web\" redirect URI it expects the redemption from a server, so Entra refuses the cross-origin redemption. CORS is decided by the server that is called and enforced by the browser: it governs which origins' JavaScript may read a response, it is not an authentication mechanism.",
        "de": "Das JavaScript der SPA ruft login.microsoftonline.com von einem anderen Origin aus auf; der Browser lässt es die Antwort nur lesen, wenn Entra diesen Origin per CORS erlaubt. Das tut Entra nur für Redirect-URIs vom Typ spa (Entra-spezifisch); bei einer Redirect-URI vom Typ \"Web\" erwartet es die Einlösung von einem Server, darum lehnt Entra das Cross-Origin-Einlösen ab. Über CORS entscheidet der aufgerufene Server, durchgesetzt wird es vom Browser: Es regelt, das JavaScript welcher Origins eine Antwort lesen darf, und ist kein Authentisierungsmechanismus."
      },
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 9
        }
      ],
      "source": "MS Learn: Auth code flow; RFC 9700 §2.1.2; RFC 10017 §6.3"
    },
    {
      "id": "X-19",
      "objective": "L1",
      "type": "single",
      "kind": "reasoning",
      "prompt": {
        "en": "Interview question: in the on-behalf-of flow the Expenses API receives Mia's token A from the SPA and then obtains token B to call Microsoft Graph for her. Which of the four OAuth roles does the Expenses API play?",
        "de": "Interviewfrage: Im On-Behalf-Of-Ablauf erhält die Expenses API von der SPA Mias Token A und holt danach Token B, um für sie Microsoft Graph aufzurufen. Welche der vier OAuth-Rollen spielt die Expenses API?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Resource owner, because the expense data it holds belongs to it, and a client toward Microsoft Graph.",
            "de": "Resource Owner, weil ihr die Spesendaten gehören, die sie hält, und Client gegenüber Microsoft Graph."
          },
          "whyNot": {
            "en": "The resource owner is the entity that can grant access, here Mia; hosting data makes the API a resource server, not its owner.",
            "de": "Resource Owner ist, wer den Zugriff gewähren kann, hier Mia; Daten zu beherbergen macht die API zum Resource Server, nicht zu ihrem Besitzer."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "Resource server toward the SPA, which presents token A, and client toward Entra and Graph for token B.",
            "de": "Resource Server gegenüber der SPA, die Token A vorlegt, und Client gegenüber Entra und Graph für Token B."
          },
          "correct": true
        },
        {
          "key": "C",
          "text": {
            "en": "Authorization server toward Graph, because it turns Mia's token A into a new token B for Microsoft Graph.",
            "de": "Authorization Server gegenüber Graph, weil sie aus Mias Token A ein neues Token B für Microsoft Graph macht."
          },
          "whyNot": {
            "en": "Only Entra issues and signs token B; the API asks for it with token A as assertion and its own client credential.",
            "de": "Nur Entra stellt Token B aus und signiert es; die API verlangt es mit Token A als Assertion und ihrem eigenen Client-Nachweis."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "Resource server only: Entra exchanges token A, calls Graph itself and hands the result to the API.",
            "de": "Nur Resource Server: Entra tauscht Token A, ruft Graph selbst auf und gibt der API das Ergebnis."
          },
          "whyNot": {
            "en": "Entra only issues token B; the API calls Graph with it itself.",
            "de": "Entra stellt nur Token B aus; die API ruft Graph damit selbst auf."
          }
        }
      ],
      "explanation": {
        "en": "The roles of RFC 6749 describe positions in one exchange, not kinds of systems, so one component can hold two of them. Toward the SPA the Expenses API is the resource server: it hosts the protected resource and accepts token A, whose aud names it. Toward Graph it is a client: it authenticates itself at Entra's token endpoint, receives token B and presents it to Graph; Entra stays the authorization server, and Mia, who can grant access, stays the resource owner in both exchanges.",
        "de": "Die Rollen aus RFC 6749 beschreiben Positionen in einem Austausch, nicht Arten von Systemen; eine Komponente kann also zwei davon innehaben. Gegenüber der SPA ist die Expenses API der Resource Server: Sie beherbergt die geschützte Ressource und nimmt Token A an, dessen aud sie nennt. Gegenüber Graph ist sie ein Client: Sie weist sich am Token-Endpunkt von Entra aus, erhält Token B und legt es Graph vor; Entra bleibt der Authorization Server, und Mia, die den Zugriff gewähren kann, bleibt in beiden Austauschen der Resource Owner."
      },
      "lab": [
        {
          "flow": "on-behalf-of",
          "step": 1
        },
        {
          "overview": true
        }
      ],
      "source": "RFC 6749 §1.1; MS Learn: OBO flow"
    },
    {
      "id": "X-20",
      "objective": "L3",
      "type": "single",
      "kind": "diagnose",
      "prompt": {
        "en": "The Expenses API exposes the delegated scopes Expenses.Read and Expenses.ReadWrite. For POST /reports/42/approve it requires Expenses.ReadWrite and, in addition, looks up in its own database whether the user may approve; Mia is listed as an approver. The SPA sends the request with the token below. How should the API answer?",
        "de": "Die Expenses API bietet die delegierten Scopes Expenses.Read und Expenses.ReadWrite an. Für POST /reports/42/approve verlangt sie Expenses.ReadWrite und schaut zusätzlich in ihrer eigenen Datenbank nach, ob die Person freigeben darf; Mia ist dort als Freigeberin eingetragen. Die SPA schickt die Anfrage mit dem Token unten. Wie soll die API antworten?"
      },
      "code": [
        {
          "lang": "text",
          "text": "POST /reports/42/approve   Authorization: Bearer <token>\n\ntoken payload (excerpt):\n{ \"aud\": \"a9e3b4c6-1d2f-4a7e-b8c9-0e1f2a3b4c5d\",   // Expenses API\n  \"iss\": \"https://login.microsoftonline.com/8f2c6d1e-…/v2.0\",\n  \"azp\": \"c1a5e7d2-…\",                              // Expenses SPA\n  \"scp\": \"Expenses.Read\",\n  \"oid\": \"3d7e1a9c-…\", \"tid\": \"8f2c6d1e-…\" }        // Mia, Example Corp"
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Allow it: Mia may approve, and scp only restricts tokens that an app obtained for itself, with no user signed in.",
            "de": "Zulassen: Mia darf freigeben, und scp beschränkt nur Tokens, die eine App für sich selbst erhalten hat, ohne angemeldete Person."
          },
          "whyNot": {
            "en": "Microsoft names scp as the check of the app that acts for a user; app-only tokens carry no scp at all and are checked through roles.",
            "de": "Microsoft nennt scp als Prüfung der App, die für eine Person handelt; App-Tokens enthalten gar kein scp und werden über roles geprüft."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "Allow it: Expenses.Read was granted by admin consent for the whole tenant, which extends it to write access as well.",
            "de": "Zulassen: Expenses.Read wurde per Admin Consent für den ganzen Tenant erteilt, was es auch auf Schreibzugriff ausdehnt."
          },
          "whyNot": {
            "en": "Consent decides who agrees to a permission, not how far it reaches; a read permission stays read-only.",
            "de": "Der Consent entscheidet, wer einer Berechtigung zustimmt, nicht wie weit sie reicht; eine Leseberechtigung bleibt eine Leseberechtigung."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "401 invalid_token: the token is not valid for this API, because its aud would have to name the scope the endpoint requires.",
            "de": "401 invalid_token: Das Token gilt nicht für diese API, weil sein aud den Scope nennen müsste, den der Endpunkt verlangt."
          },
          "whyNot": {
            "en": "aud names the API (its client ID), not a scope; this token is for the right API but lacks the permission.",
            "de": "aud nennt die API (ihre Client-ID), keinen Scope; dieses Token ist für die richtige API, aber ohne die nötige Berechtigung."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "403 insufficient_scope: Mia may approve, but the SPA holds no permission to write for her and needs Expenses.ReadWrite.",
            "de": "403 insufficient_scope: Mia darf freigeben, aber die SPA darf nicht für sie schreiben und braucht Expenses.ReadWrite."
          },
          "correct": true
        }
      ],
      "explanation": {
        "en": "A delegated token carries two answers: scp says what this app may do for the user, and the user's own rights say what the user may do; the API needs both, so the effective access is the overlap. Here Mia may approve, but the SPA was only given read access for her, so the API must refuse. The token itself is valid (signature, iss and aud fit), so the right answer is not 401 invalid_token but 403 with error=\"insufficient_scope\" (RFC 6750); the SPA then requests a token with Expenses.ReadWrite, after consent where needed.",
        "de": "Ein delegiertes Token trägt zwei Antworten: scp sagt, was diese App für die Person tun darf, und die eigenen Rechte der Person sagen, was die Person darf; die API braucht beides, wirksam ist also die Schnittmenge. Hier darf Mia freigeben, aber die SPA hat für sie nur Lesezugriff erhalten, also muss die API ablehnen. Das Token selbst ist gültig (Signatur, iss und aud passen), richtig ist also nicht 401 invalid_token, sondern 403 mit error=\"insufficient_scope\" (RFC 6750); die SPA verlangt dann ein Token mit Expenses.ReadWrite, wo nötig nach einem Consent."
      },
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 16
        },
        {
          "flow": "on-behalf-of",
          "step": 6
        }
      ],
      "source": "RFC 6750 §3.1; MS Learn: Secure applications and APIs by validating claims; MS Learn: Permissions and consent overview"
    },
    {
      "id": "X-21",
      "objective": "L4",
      "type": "single",
      "kind": "reasoning",
      "prompt": {
        "en": "The Example Expenses SPA, a public client, uses DPoP (RFC 9449) with an authorization server that supports it; its private key is a non-extractable key in the browser. A bug makes the SPA's error reporting send its refresh token to a third-party logging service, where an attacker copies it. Can the attacker redeem the copy at the token endpoint?",
        "de": "Die SPA von Example Expenses, ein Public Client, verwendet DPoP (RFC 9449) mit einem Authorization Server, der es unterstützt; ihr Private Key ist ein nicht exportierbarer Schlüssel im Browser. Wegen eines Fehlers schickt die Fehlermeldefunktion der SPA ihr Refresh Token an einen fremden Logging-Dienst, wo ein Angreifer es kopiert. Kann der Angreifer die Kopie am Token-Endpunkt einlösen?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "No: for a public client the server binds the refresh token to the DPoP key, and redeeming it needs a proof signed with that key.",
            "de": "Nein: Beim Public Client bindet der Server das Refresh Token an den DPoP-Schlüssel; Einlösen braucht einen Proof mit diesem Schlüssel."
          },
          "correct": true
        },
        {
          "key": "B",
          "text": {
            "en": "Yes: DPoP only protects calls to resource servers; at the token endpoint a public client's refresh token needs just its client_id.",
            "de": "Ja: DPoP schützt nur Aufrufe an Resource Server; am Token-Endpunkt braucht das Refresh Token eines Public Clients nur dessen client_id."
          },
          "whyNot": {
            "en": "The token endpoint is where DPoP starts: the client sends a proof there, and the server records the key binding for the refresh token as well.",
            "de": "Am Token-Endpunkt beginnt DPoP: Der Client schickt dort einen Proof, und der Server hält die Bindung an den Schlüssel auch für das Refresh Token fest."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "No: DPoP encrypts the refresh token with the SPA's public key, so the copy in the log cannot be read or used by anyone else.",
            "de": "Nein: DPoP verschlüsselt das Refresh Token mit dem Public Key der SPA, darum kann niemand sonst die Kopie im Log lesen oder benutzen."
          },
          "whyNot": {
            "en": "DPoP signs proofs and encrypts nothing; the binding is the key the server records for the token.",
            "de": "DPoP signiert Proofs und verschlüsselt nichts; die Bindung ist der Schlüssel, den der Server für das Token festhält."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "Yes, once: DPoP makes refresh tokens single-use, so the SPA's next refresh fails, which reveals the theft afterwards.",
            "de": "Ja, einmal: DPoP macht Refresh Tokens zu Einmal-Tokens, darum scheitert die nächste Erneuerung der SPA, was den Diebstahl nachträglich zeigt."
          },
          "whyNot": {
            "en": "Single use is refresh token rotation, a separate mechanism (RFC 9700); DPoP makes the copy unusable without the key, not single-use.",
            "de": "Einmalige Verwendung ist Refresh-Token-Rotation, ein eigener Mechanismus (RFC 9700); DPoP macht die Kopie ohne Schlüssel unbrauchbar, nicht einmalig."
          }
        }
      ],
      "explanation": {
        "en": "RFC 9449 binds more than access tokens: when a public client obtains a refresh token with a DPoP proof, the server must bind the refresh token to that key, and every redemption needs a proof made with the same key. That closes the gap a public client otherwise has, since it redeems refresh tokens with nothing but its client_id; RFC 9700 requires refresh tokens of public clients to be sender-constrained or rotated. A confidential client's refresh tokens are bound through its client authentication instead. The limit is the same as for access tokens: script injected into the running SPA can have the browser sign proofs and use the token while the page is open.",
        "de": "RFC 9449 bindet mehr als Access Tokens: Erhält ein Public Client ein Refresh Token mit einem DPoP-Proof, muss der Server das Refresh Token an diesen Schlüssel binden, und jedes Einlösen braucht einen Proof mit demselben Schlüssel. Das schliesst die Lücke, die ein Public Client sonst hat, denn er löst Refresh Tokens mit nichts als seiner client_id ein; RFC 9700 verlangt, dass Refresh Tokens von Public Clients sender-gebunden sind oder rotiert werden. Bei einem Confidential Client bindet stattdessen seine Client-Authentisierung die Refresh Tokens. Die Grenze ist dieselbe wie bei Access Tokens: Script, das in die laufende SPA eingeschleust wurde, kann den Browser Proofs signieren lassen und das Token benutzen, solange die Seite offen ist."
      },
      "lab": [
        {
          "flow": "refresh-token",
          "step": 1
        }
      ],
      "source": "RFC 9449 §1, §5, §11.4; RFC 9700 §2.2.2, §4.14.2; RFC 6749 §6"
    },
    {
      "id": "X-22",
      "objective": "L6",
      "type": "single",
      "kind": "read",
      "prompt": {
        "en": "Example Corp's travel app, a server-side web app that keeps its sessions on the server, has registered a back-channel logout URI with an OpenID Provider that supports back-channel logout. After Mia signs out at the provider from another app, the provider sends the request below. Signature, iss, aud, iat and exp check out. What must the travel app do?",
        "de": "Die Reise-App von Example Corp, eine serverseitige Web-App, die ihre Sitzungen auf dem Server hält, hat bei einem OpenID Provider, der Back-Channel Logout unterstützt, eine Back-Channel-Logout-URI registriert. Nachdem sich Mia aus einer anderen App heraus beim Provider abgemeldet hat, schickt der Provider die Anfrage unten. Signatur, iss, aud, iat und exp stimmen. Was muss die Reise-App tun?"
      },
      "code": [
        {
          "lang": "http",
          "text": "POST /backchannel-logout HTTP/1.1\nHost: travel.example.com\nContent-Type: application/x-www-form-urlencoded\n\nlogout_token=eyJhbGciOiJSUzI1NiIs…\n\nlogout token, payload (decoded):\n{ \"iss\": \"https://op.example.com\", \"aud\": \"travel-app\",\n  \"iat\": 1797500000, \"exp\": 1797500120, \"jti\": \"bWJq\",\n  \"sid\": \"08a5019c-17e1-4977-8f42-65a12843ea02\",\n  \"events\": { \"http://schemas.openid.net/event/backchannel-logout\": {} } }"
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Answer with Set-Cookie: session=; Max-Age=0, so that Mia's browser deletes the travel app's session cookie.",
            "de": "Mit Set-Cookie: session=; Max-Age=0 antworten, damit Mias Browser das Sitzungs-Cookie der Reise-App löscht."
          },
          "whyNot": {
            "en": "The response goes to the provider, not to Mia's browser; a Set-Cookie in it deletes nothing.",
            "de": "Die Antwort geht an den Provider, nicht an Mias Browser; ein Set-Cookie darin löscht nichts."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "Reject the token with 400: it has neither sub nor nonce, so it cannot be matched to the ID token of a sign-in.",
            "de": "Das Token mit 400 ablehnen: Es hat weder sub noch nonce, also lässt es sich keinem ID-Token einer Anmeldung zuordnen."
          },
          "whyNot": {
            "en": "A logout token needs sub or sid, not both, and must never contain a nonce; this one is valid.",
            "de": "Ein Logout-Token braucht sub oder sid, nicht beides, und darf nie eine nonce enthalten; dieses ist gültig."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "End its server-side session for this sid, then answer 200 OK; Mia's cookie then points to nothing.",
            "de": "Ihre Sitzung zu dieser sid auf dem Server beenden, dann mit 200 OK antworten; Mias Cookie zeigt dann ins Leere."
          },
          "correct": true
        },
        {
          "key": "D",
          "text": {
            "en": "Answer with a 302 to the provider's end_session_endpoint, so that Mia's session at the provider ends as well.",
            "de": "Mit einem 302 zum end_session_endpoint des Providers antworten, damit auch Mias Sitzung beim Provider endet."
          },
          "whyNot": {
            "en": "No browser follows this response, and the provider has already ended its own session before it notifies the apps.",
            "de": "Dieser Antwort folgt kein Browser, und der Provider hat seine eigene Sitzung schon beendet, bevor er die Apps benachrichtigt."
          }
        }
      ],
      "explanation": {
        "en": "In back-channel logout the provider talks to the app's server directly; Mia's browser is not involved, so neither cookies nor redirects in the response can reach it. The app validates the logout token (signature, iss, aud, iat, exp, an events member for back-channel logout, sub or sid, and no nonce), ends the sessions it holds for that sid, and answers 200 OK (providers should also accept 204). This is why the mechanism suits apps with server-side sessions: the app ends the session on its own side, and the cookie still in Mia's browser then refers to nothing.",
        "de": "Beim Back-Channel Logout spricht der Provider direkt mit dem Server der App; Mias Browser ist nicht beteiligt, also können ihn weder Cookies noch Redirects in der Antwort erreichen. Die App prüft das Logout-Token (Signatur, iss, aud, iat, exp, ein events-Eintrag für Back-Channel Logout, sub oder sid und keine nonce), beendet die Sitzungen, die sie zu dieser sid hält, und antwortet mit 200 OK (Provider sollen auch 204 annehmen). Darum passt der Mechanismus zu Apps mit Sitzungen auf dem Server: Die App beendet die Sitzung auf ihrer eigenen Seite, und das Cookie, das noch in Mias Browser liegt, verweist dann auf nichts."
      },
      "lab": [
        {
          "flow": "bff",
          "step": 12
        }
      ],
      "source": "OIDC Back-Channel Logout 1.0 §1, §2.4–§2.8"
    },
    {
      "id": "X-23",
      "objective": "L7",
      "type": "single",
      "kind": "contrast",
      "prompt": {
        "en": "Example Corp wants its GitHub deploy without any app registration. Leo proposes a user-assigned managed identity id-expenses-deploy with a federated credential for the repository's main branch; the workflow runs on GitHub-hosted runners. Mia objects: \"A managed identity only works on Azure compute, and a GitHub runner is not Azure compute.\" Who is right?",
        "de": "Example Corp will sein GitHub-Deploy ganz ohne App-Registrierung. Leo schlägt eine User-assigned Managed Identity id-expenses-deploy mit einem Federated Credential für den Branch main des Repositorys vor; der Workflow läuft auf von GitHub gehosteten Runnern. Mia wendet ein: \"Eine Managed Identity funktioniert nur auf Azure-Compute, und ein GitHub-Runner ist kein Azure-Compute.\" Wer hat recht?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Mia: a managed identity gets tokens only through a local endpoint of an Azure resource, which a GitHub runner does not have.",
            "de": "Mia: Eine Managed Identity erhält Tokens nur über einen lokalen Endpunkt einer Azure-Ressource, den ein GitHub-Runner nicht hat."
          },
          "whyNot": {
            "en": "That describes the identity's own credential on Azure compute; federation is a second way in that does not use it.",
            "de": "Das beschreibt den eigenen Nachweis der Identität auf Azure-Compute; Federation ist ein zweiter Zugang, der ihn nicht verwendet."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "Mia: a managed identity can trust GitHub only together with a client secret, which then has to be kept in GitHub after all.",
            "de": "Mia: Eine Managed Identity kann GitHub nur zusammen mit einem Client Secret vertrauen, das dann doch in GitHub liegen muss."
          },
          "whyNot": {
            "en": "A managed identity has no secret that could be stored anywhere; with federation, GitHub's token is the only proof.",
            "de": "Eine Managed Identity hat kein Secret, das man irgendwo ablegen könnte; mit Federation ist das Token von GitHub der einzige Nachweis."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "Leo, but only if the job runs on a self-hosted runner on an Azure VM to which the identity is assigned as well.",
            "de": "Leo, aber nur, wenn der Job auf einem selbst gehosteten Runner auf einer Azure-VM läuft, der die Identität ebenfalls zugewiesen ist."
          },
          "whyNot": {
            "en": "A self-hosted runner on such a VM could use the assigned identity directly, but federation does not need that; GitHub-hosted runners work.",
            "de": "Ein selbst gehosteter Runner auf einer solchen VM könnte die zugewiesene Identität direkt nutzen, aber Federation braucht das nicht; von GitHub gehostete Runner funktionieren."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "Leo: the runner shows GitHub's token to Entra, which checks the identity's federated credential; no Azure compute is needed.",
            "de": "Leo: Der Runner legt Entra das GitHub-Token vor, Entra prüft den Federated Credential der Identität; Azure-Compute braucht es nicht."
          },
          "correct": true
        }
      ],
      "explanation": {
        "en": "A user-assigned managed identity can be used in two ways. On Azure compute that it is assigned to, code fetches tokens from a local endpoint of the platform, and Azure manages the credential; that path does need Azure compute. Like an app registration, the identity can also carry federated credentials: the external workload presents its identity provider's token, Entra checks issuer, subject and audience and issues a token for the identity, wherever the workload runs. Microsoft lists GitHub Actions with a user-assigned managed identity as a supported scenario, and in neither case is there a secret to store.",
        "de": "Eine User-assigned Managed Identity lässt sich auf zwei Wegen nutzen. Auf Azure-Compute, dem sie zugewiesen ist, holt der Code Tokens von einem lokalen Endpunkt der Plattform, und Azure verwaltet den Nachweis; dieser Weg braucht tatsächlich Azure-Compute. Wie eine App-Registrierung kann die Identität aber auch Federated Credentials tragen: Die externe Workload legt das Token ihres Identity Providers vor, Entra prüft Issuer, Subject und Audience und stellt ein Token für die Identität aus, egal wo die Workload läuft. Microsoft führt GitHub Actions mit einer User-assigned Managed Identity als unterstütztes Szenario auf, und in keinem der beiden Fälle gibt es ein Secret zu verwahren."
      },
      "lab": [
        {
          "flow": "workload-federation",
          "step": 4
        },
        {
          "flow": "client-credentials",
          "step": 1
        }
      ],
      "source": "MS Learn: Workload identity federation; MS Learn: Configure a user-assigned managed identity to trust an external identity provider; MS Learn: Managed identities for Azure resources"
    },
    {
      "id": "X-24",
      "objective": "L8",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "The Example Expenses BFF on expenses.example.com sets its session cookie with SameSite=Strict. To simplify the frontend, the team drops the check of the X-CSRF header, arguing: \"Our CORS policy allows only https://expenses.example.com.\" An attacker takes over a forgotten subdomain, promo.example.com, and places a form there that POSTs to https://expenses.example.com/api/reports/42/approve; the endpoint needs no request body. Mia, signed in, opens that page. What happens?",
        "de": "Das BFF von Example Expenses auf expenses.example.com setzt sein Sitzungs-Cookie mit SameSite=Strict. Um das Frontend zu vereinfachen, streicht das Team die Prüfung des Headers X-CSRF, mit der Begründung: \"Unsere CORS-Richtlinie erlaubt nur https://expenses.example.com.\" Ein Angreifer übernimmt eine vergessene Subdomain, promo.example.com, und legt dort ein Formular ab, das per POST an https://expenses.example.com/api/reports/42/approve schickt; der Endpunkt braucht keinen Request-Body. Mia ist angemeldet und öffnet diese Seite. Was passiert?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "The browser first sends a preflight, the BFF refuses the foreign origin, and so the POST itself is never sent to the BFF at all.",
            "de": "Der Browser schickt zuerst einen Preflight, das BFF lehnt den fremden Origin ab, und so wird der POST selbst gar nie an das BFF gesendet."
          },
          "whyNot": {
            "en": "Preflights are only for requests a form could not send, such as ones with custom headers or a JSON body; a form POST goes out directly.",
            "de": "Preflights gibt es nur für Anfragen, die ein Formular nicht schicken könnte, etwa mit eigenen Headern oder JSON-Body; ein Formular-POST geht direkt hinaus."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "SameSite=Strict keeps the cookie off, because the request comes from another origin, so the BFF sees an anonymous request.",
            "de": "SameSite=Strict hält das Cookie zurück, weil die Anfrage von einem anderen Origin kommt, also sieht das BFF eine anonyme Anfrage."
          },
          "whyNot": {
            "en": "Strict holds cookies back on cross-site POSTs; another origin on the same site still gets them attached.",
            "de": "Strict hält Cookies bei Cross-Site-POSTs zurück; ein anderer Origin auf derselben Site bekommt sie trotzdem angehängt."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "The POST is sent with Mia's cookie and approves the report: the page is same-site, and CORS only hides the answer from it.",
            "de": "Der POST geht mit Mias Cookie hinaus und gibt die Spesen frei: Die Seite ist same-site, und CORS verbirgt ihr nur die Antwort."
          },
          "correct": true
        },
        {
          "key": "D",
          "text": {
            "en": "The page cannot read the HttpOnly cookie and so cannot attach it; the BFF receives the request without a session.",
            "de": "Die Seite kann das HttpOnly-Cookie nicht lesen und darum nicht anhängen; das BFF erhält die Anfrage ohne Sitzung."
          },
          "whyNot": {
            "en": "The browser attaches cookies by itself; the attacker's page never needs to read them.",
            "de": "Der Browser hängt Cookies selbst an; die Seite des Angreifers muss sie nie lesen."
          }
        }
      ],
      "explanation": {
        "en": "CORS governs whether script from another origin may read a response, and it adds a preflight only for requests a plain form could not send; a form POST is CORS-safelisted, so the browser sends it without asking and only withholds the answer. SameSite compares sites, not origins: promo.example.com and expenses.example.com share the registrable domain example.com, so even Strict attaches the cookie. RFC 10017 therefore requires a BFF to implement a proper CSRF defence and says it should require a custom request header such as X-CSRF on every request: a form cannot add one, and script from another origin could add one only after a preflight that the BFF refuses.",
        "de": "CORS regelt, ob Script eines anderen Origins eine Antwort lesen darf, und schaltet einen Preflight nur vor Anfragen, die ein einfaches Formular nicht schicken könnte; ein Formular-POST ist CORS-safelisted, also schickt der Browser ihn ohne Nachfrage und hält nur die Antwort zurück. SameSite vergleicht Sites, nicht Origins: promo.example.com und expenses.example.com teilen die registrierbare Domain example.com, also hängt selbst Strict das Cookie an. RFC 10017 verlangt darum von einem BFF eine richtige CSRF-Abwehr und sagt, es soll bei jeder Anfrage einen eigenen Header wie X-CSRF verlangen: Ein Formular kann keinen anfügen, und Script eines anderen Origins könnte es nur nach einem Preflight, den das BFF ablehnt."
      },
      "lab": [
        {
          "flow": "bff",
          "step": 13
        }
      ],
      "source": "RFC 10017 §6.1.3.3, §6.1.3.3.1, §6.1.3.3.2; WHATWG Fetch"
    }
  ]
};

export default QUIZ;
