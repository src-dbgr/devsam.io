// Quiz content (EN/DE): learning objectives, one lesson per objective and the
// question pool. Facts and sources were reviewed; keep both languages in step.
const QUIZ = {
  "id": "on-behalf-of",
  "prefix": "OBO",
  "objectives": [
    {
      "id": "L1",
      "text": {
        "en": "Why token A must not and cannot be passed on to Graph: audience binding.",
        "de": "Warum Token A nicht an Graph weitergereicht werden darf und kann: Bindung an den Empfänger (aud)."
      }
    },
    {
      "id": "L2",
      "text": {
        "en": "Mechanics of the exchange: jwt-bearer grant, assertion, requested_token_use, client authentication of the API (confidential client).",
        "de": "Mechanik des Tauschs: jwt-bearer-Grant, assertion, requested_token_use, Client-Authentisierung der API (Confidential Client)."
      }
    },
    {
      "id": "L3",
      "text": {
        "en": "Reading token B: same user (oid), new aud, new app (azp/appid), only the API's delegated permissions for Graph; least privilege.",
        "de": "Token B lesen: dieselbe Person (oid), neues aud, neue App (azp/appid), nur die delegierten Berechtigungen der API für Graph; Least Privilege."
      }
    },
    {
      "id": "L4",
      "text": {
        "en": "Error cases: consent_required, interaction_required (Conditional Access); why the API cannot show UI and must return the error to the client.",
        "de": "Fehlerfälle: consent_required, interaction_required (Conditional Access); warum die API keine UI zeigen kann und den Fehler an den Client zurückgeben muss."
      }
    },
    {
      "id": "L5",
      "text": {
        "en": "Contrast: OBO vs. client credentials (user context) vs. passing the token on; OBO needs a user token.",
        "de": "Abgrenzung: OBO vs. Client Credentials (Benutzerkontext) vs. Token weiterreichen; OBO braucht ein Benutzer-Token."
      }
    }
  ],
  "lessons": {
    "L1": {
      "title": {
        "en": "Every token has exactly one recipient, at every hop",
        "de": "Jedes Token hat genau einen Empfänger, auf jeder Etappe"
      },
      "core": {
        "en": "Every access token is addressed to exactly one resource (aud), and every resource must reject tokens addressed to someone else. Token A has aud = Expenses API, so Graph rejects it; the signature would verify (Entra signs all these tokens), the audience would not. This is a protocol guarantee, not a Microsoft policy and not a format question: if APIs accepted each other's tokens, any API Mia ever called could replay her token elsewhere. Entra applies the same rule to the exchange itself: only the app named in token A's aud may exchange it, with its own client_id and credential. In a chain of services every hop therefore needs a token addressed to itself and exchanges it for the next one.",
        "de": "Jedes Access Token ist an genau eine Ressource adressiert (aud), und jede Ressource muss Tokens ablehnen, die an jemand anderen gehen. Token A hat aud = Expenses API, darum lehnt Graph es ab; die Signatur wäre gültig (Entra signiert alle diese Tokens), der Empfänger nicht. Das ist eine Garantie des Protokolls, keine Richtlinie von Microsoft und keine Frage des Formats: Nähmen APIs die Tokens der anderen an, könnte jede API, die Mia je aufgerufen hat, ihr Token anderswo einsetzen. Entra wendet dieselbe Regel auf den Tausch selbst an: Nur die App im aud von Token A darf es tauschen, mit eigener client_id und eigenem Nachweis. In einer Kette von Diensten braucht darum jede Etappe ein Token, das an sie selbst adressiert ist, und tauscht es für die nächste."
      },
      "pitfalls": [
        {
          "en": "\"Forwarding fails because of the token version or a key only the API knows\": the format follows the target resource, and Entra's signature is valid everywhere; only aud does not fit.",
          "de": "\"Das Weiterreichen scheitert an der Token-Version oder an einem Schlüssel, den nur die API kennt\": Das Format folgt aus der Zielressource, und Entras Signatur ist überall gültig; nur aud passt nicht."
        },
        {
          "en": "\"In a chain, a downstream API can exchange token A, or the middle tier can forward token B\": token A may only be exchanged by its audience, and tokens may only go to their own audience.",
          "de": "\"In einer Kette kann eine nachgelagerte API Token A tauschen, oder die mittlere Schicht reicht Token B weiter\": Token A darf nur sein Empfänger tauschen, und Tokens dürfen nur an ihren eigenen Empfänger gehen."
        }
      ],
      "takeaway": {
        "en": "A token is valid only for the resource in its aud; OBO does not bend that rule, it applies it at every hop by exchanging instead of forwarding.",
        "de": "Ein Token gilt nur für die Ressource in seinem aud; OBO biegt diese Regel nicht, es wendet sie auf jeder Etappe an, indem es tauscht statt weiterreicht."
      },
      "deep": {
        "en": "Example Corp splits off a Receipts API: 1. The SPA calls the Expenses API with token A (aud = Expenses API). 2. Wrong: the Expenses API forwards token A to the Receipts API, which tries its own exchange; Entra refuses, because token A is not addressed to the Receipts API. 3. Right: the Expenses API exchanges token A via OBO for a token addressed to the Receipts API (which exposes a scope; the Expenses API holds the delegated permission and consent). 4. The Receipts API validates that token as its own and exchanges it for a Graph token. 5. Mia's identity and delegated permissions travel down the chain, and no service ever holds a token not addressed to it.",
        "de": "Example Corp lagert eine Receipts API aus: 1. Die SPA ruft die Expenses API mit Token A auf (aud = Expenses API). 2. Falsch: Die Expenses API reicht Token A an die Receipts API weiter, die einen eigenen Tausch versucht; Entra lehnt ab, weil Token A nicht an die Receipts API adressiert ist. 3. Richtig: Die Expenses API tauscht Token A per OBO gegen ein Token, das an die Receipts API adressiert ist (die einen Scope anbietet; die Expenses API hat die delegierte Berechtigung und den Consent). 4. Die Receipts API prüft dieses Token als ihr eigenes und tauscht es gegen ein Graph-Token. 5. Mias Identität und die delegierten Berechtigungen reisen die Kette hinunter, und kein Dienst hält je ein Token, das nicht an ihn adressiert ist."
      },
      "lab": [
        {
          "flow": "on-behalf-of",
          "step": 2
        }
      ],
      "source": "RFC 7519 §4.1.3; RFC 9068 §4; MS Learn: OBO flow"
    },
    "L2": {
      "title": {
        "en": "Two JWTs, two jobs: assertion is the user, client_assertion is the API",
        "de": "Zwei JWTs, zwei Aufgaben: assertion ist die Person, client_assertion die API"
      },
      "core": {
        "en": "The Expenses API posts to Entra's token endpoint with grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer, assertion = token A exactly as received (unchanged, still signed by Entra), the target scope (for example Graph User.Read) and requested_token_use=on_behalf_of. As a confidential client it also authenticates itself, here with client_assertion, a short JWT signed with its own private key (aud = token endpoint); a thief holding only token A lacks that key. Entra checks token A (genuine, unexpired, aud = the client_id asking), the client's identity, and the API's own delegated permission on Graph plus consent, and it evaluates Conditional Access for Graph; Mia is not asked again. The API validates token A before it exchanges it, and token A must still be valid at the moment of the exchange. If work has to happen later, the API requests offline_access in the exchange and keeps the refresh token it gets back (\"long-running OBO\" in MSAL) instead of storing token A.",
        "de": "Die Expenses API schickt an den Token-Endpunkt von Entra grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer, assertion = Token A genau so, wie sie es erhalten hat (unverändert, weiterhin von Entra signiert), den Ziel-Scope (etwa Graph User.Read) und requested_token_use=on_behalf_of. Als Confidential Client weist sie sich zudem aus, hier mit client_assertion, einem kurzen JWT, das sie mit ihrem eigenen privaten Schlüssel signiert (aud = Token-Endpunkt); ein Dieb mit nur Token A hat diesen Schlüssel nicht. Entra prüft Token A (echt, nicht abgelaufen, aud = die fragende client_id), die Identität des Clients und die eigene delegierte Berechtigung der API für Graph samt Consent, und es wertet Conditional Access für Graph aus; Mia wird nicht nochmals gefragt. Die API prüft Token A, bevor sie es tauscht, und Token A muss im Moment des Tauschs noch gültig sein. Muss die Arbeit später geschehen, verlangt die API beim Tausch offline_access und behält das zurückgegebene Refresh Token (\"long-running OBO\" in MSAL), statt Token A aufzubewahren."
      },
      "pitfalls": [
        {
          "en": "Swapping the two parameters, or putting the ID token or a re-signed token A into assertion: assertion is Entra's unchanged access token A, client_assertion is the API's own signed proof.",
          "de": "Die beiden Parameter vertauschen oder das ID-Token oder ein neu signiertes Token A in assertion setzen: assertion ist Entras unverändertes Access Token A, client_assertion der eigene signierte Nachweis der API."
        },
        {
          "en": "\"Token A must already contain User.Read for Graph\" or \"a fresh client assertion revives an expired token A\": the Graph right comes from the API's own registration, and AADSTS500133 concerns the user assertion, which a new signature does not extend.",
          "de": "\"Token A muss schon User.Read für Graph enthalten\" oder \"eine frische Client Assertion belebt ein abgelaufenes Token A\": Das Recht auf Graph kommt aus der eigenen Registrierung der API, und AADSTS500133 betrifft die User Assertion, die eine neue Signatur nicht verlängert."
        }
      ],
      "takeaway": {
        "en": "OBO = JWT bearer grant with the user's still valid token A as assertion, the API's own client authentication, the target scope and requested_token_use=on_behalf_of; Entra checks token, client and the API's delegated permission plus consent.",
        "de": "OBO = JWT Bearer Grant mit Mias noch gültigem Token A als assertion, der eigenen Client-Authentisierung der API, dem Ziel-Scope und requested_token_use=on_behalf_of; Entra prüft Token, Client und die delegierte Berechtigung der API samt Consent."
      },
      "deep": {
        "en": "1. Step 1: the SPA calls GET /profile with token A. 2. Step 2: the API validates token A (it must not exchange a token it would not accept itself) and sees that it needs Graph. 3. Step 3: it posts token A, its client assertion, scope Graph User.Read and requested_token_use=on_behalf_of. 4. Steps 4–5: Entra checks token A, the API's identity and consent and returns token B for Graph. 5. Steps 7–9: the API calls Graph with token B and answers the SPA, which never sees token B. Counter-example: a queued job stores token A at 14:00 and exchanges at 16:30; token A expired at 15:14, so Entra answers AADSTS500133. Fix: exchange while the request is live, with offline_access if the job really must run later; the SPA's refresh token is bound to the SPA and useless to the API.",
        "de": "1. Schritt 1: Die SPA ruft GET /profile mit Token A auf. 2. Schritt 2: Die API prüft Token A (sie darf kein Token tauschen, das sie selbst nicht annehmen würde) und sieht, dass sie Graph braucht. 3. Schritt 3: Sie schickt Token A, ihre Client Assertion, den Scope Graph User.Read und requested_token_use=on_behalf_of. 4. Schritte 4–5: Entra prüft Token A, die Identität der API und den Consent und gibt Token B für Graph zurück. 5. Schritte 7–9: Die API ruft Graph mit Token B auf und antwortet der SPA, die Token B nie sieht. Gegenbeispiel: Ein Job in der Warteschlange speichert Token A um 14:00 und tauscht um 16:30; Token A lief um 15:14 ab, also antwortet Entra mit AADSTS500133. Lösung: tauschen, solange die Anfrage läuft, mit offline_access, falls der Job wirklich später laufen muss; das Refresh Token der SPA ist an die SPA gebunden und für die API nutzlos."
      },
      "lab": [
        {
          "flow": "on-behalf-of",
          "step": 1
        }
      ],
      "source": "MS Learn: OBO flow; MS Learn: On-behalf-of flows with MSAL.NET; MS Learn: Error codes; RFC 7523 §2.1, §2.2"
    },
    "L3": {
      "title": {
        "en": "Same person, new recipient, new app, fewer permissions",
        "de": "Dieselbe Person, neuer Empfänger, neue App, weniger Berechtigungen"
      },
      "core": {
        "en": "Token B keeps the person and changes everything else: oid is Mia's tenant-wide object ID in both tokens, aud is now Graph, and the requesting app (azp in token A, appid in the v1.0 token B) is now the Expenses API. sub differs because Entra issues it pairwise per application, so it is no sign of a different principal. scp in token B holds only the delegated permissions the Expenses API has for Graph (here User.Read); effectively the API may do the intersection of what Mia may do and what was delegated. Application permissions of the API never enter a token issued in Mia's name; least privilege means requesting only the delegated scope the API needs. Token B belongs to Graph: Graph decides its format (here v1.0 with issuer sts.windows.net, still Entra), Microsoft documents that Graph tokens use a proprietary format and says not to validate or read tokens for APIs you don't own, so the API passes token B on as an opaque string.",
        "de": "Token B behält die Person und ändert alles andere: oid ist in beiden Tokens Mias tenantweite Objekt-ID, aud ist jetzt Graph, und die anfordernde App (azp in Token A, appid im v1.0-Token B) ist jetzt die Expenses API. sub unterscheidet sich, weil Entra ihn pro Anwendung paarweise ausstellt; das ist kein Zeichen für einen anderen Principal. scp in Token B enthält nur die delegierten Berechtigungen, die die Expenses API für Graph hat (hier User.Read); faktisch darf die API die Schnittmenge aus dem, was Mia darf, und dem, was delegiert wurde. Application Permissions der API gelangen nie in ein Token, das in Mias Namen ausgestellt wird; Least Privilege heisst, nur den delegierten Scope zu verlangen, den die API braucht. Token B gehört Graph: Graph bestimmt sein Format (hier v1.0 mit Aussteller sts.windows.net, weiterhin Entra), Microsoft dokumentiert, dass Graph-Tokens ein proprietäres Format haben, und sagt, man solle Tokens für fremde APIs weder prüfen noch lesen; die API reicht Token B also als undurchsichtige Zeichenkette weiter."
      },
      "pitfalls": [
        {
          "en": "\"A changed sub or iss means another principal or that Graph issued token B\": sub is pairwise per app, sts.windows.net is Entra's v1.0 issuer, and oid shows it is still Mia.",
          "de": "\"Ein geänderter sub oder iss heisst, es ist ein anderer Principal oder Graph hat Token B ausgestellt\": sub ist pro App paarweise, sts.windows.net ist Entras v1.0-Aussteller, und oid zeigt, dass es immer noch Mia ist."
        },
        {
          "en": "\"In Mia's name means everything Mia may do, plus the API's application permissions\": token B carries only the delegated scopes, never roles of the acting app.",
          "de": "\"In Mias Namen heisst alles, was Mia darf, plus die Application Permissions der API\": Token B trägt nur die delegierten Scopes, nie roles der handelnden App."
        }
      ],
      "takeaway": {
        "en": "Token B is still Mia (oid), now for Graph (aud), requested by the Expenses API (appid), limited to the API's delegated scopes (scp); and it is Graph's token, so the API does not read or validate it.",
        "de": "Token B ist immer noch Mia (oid), jetzt für Graph (aud), von der Expenses API angefordert (appid), beschränkt auf deren delegierte Scopes (scp); und es ist Graphs Token, die API liest und prüft es also nicht."
      },
      "deep": {
        "en": "Step 6 shows both tokens side by side: 1. aud: Expenses API → https://graph.microsoft.com. 2. azp = SPA → appid = Expenses API. 3. scp: Expenses.ReadWrite → User.Read. 4. oid: unchanged; sub: different (pairwise). 5. ver 2.0 → 1.0 and iss login.microsoftonline.com/…/v2.0 → sts.windows.net/…/, because the resource decides the format. Two traps: giving the API User.Read.All as an application permission does not change token B (still only scp User.Read); tenant-wide reads would be a separate, app-only decision via client credentials. And code in the API that validates token B fails although Graph accepts it; the right conclusion is to stop checking token B and to log from token A, which the API did validate (Mia's oid, time of the call).",
        "de": "Schritt 6 zeigt beide Tokens nebeneinander: 1. aud: Expenses API → https://graph.microsoft.com. 2. azp = SPA → appid = Expenses API. 3. scp: Expenses.ReadWrite → User.Read. 4. oid: unverändert; sub: anders (paarweise). 5. ver 2.0 → 1.0 und iss login.microsoftonline.com/…/v2.0 → sts.windows.net/…/, weil die Ressource das Format bestimmt. Zwei Fallen: Erhält die API User.Read.All als Application Permission, ändert das Token B nicht (weiterhin nur scp User.Read); tenantweites Lesen wäre ein separater App-only-Entscheid über Client Credentials. Und Code in der API, der Token B prüft, scheitert, obwohl Graph es annimmt; der richtige Schluss ist, Token B nicht zu prüfen und aus Token A zu protokollieren, das die API geprüft hat (Mias oid, Zeitpunkt des Aufrufs)."
      },
      "lab": [
        {
          "flow": "on-behalf-of",
          "step": 5
        }
      ],
      "source": "MS Learn: Access token claims reference; MS Learn: OBO flow; MS Learn: Access tokens"
    },
    "L4": {
      "title": {
        "en": "The API has no UI, so it hands the error back to the client",
        "de": "Die API hat keine Oberfläche, darum gibt sie den Fehler an den Client zurück"
      },
      "core": {
        "en": "OBO is non-interactive: if Entra needs the user, it returns an error instead of a token. The Expenses API is called by fetch, has no user interface and no session with Mia at Entra, so it can neither run a sign-in nor show a consent page; it must return the error to its client. interaction_required (for example AADSTS50076 when Conditional Access for Graph demands MFA) comes with a claims value: the API answers 401 with a WWW-Authenticate claims challenge, the SPA passes the challenge to Entra in an interactive request, Mia completes MFA, and the new token A lets the exchange succeed. consent_required (invalid_grant, AADSTS65001) means consent for the middle tier's own delegated Graph permission is missing; it must be given upfront, by an admin for the tenant, or by Mia during her sign-in to the SPA if the API lists the SPA in knownClientApplications and the SPA requests the API's /.default scope (combined consent).",
        "de": "OBO läuft ohne Interaktion: Braucht Entra die Person, gibt es statt eines Tokens einen Fehler zurück. Die Expenses API wird per fetch aufgerufen, hat keine Oberfläche und keine Sitzung mit Mia bei Entra; sie kann also weder eine Anmeldung durchführen noch eine Zustimmungsseite zeigen und muss den Fehler an ihren Client zurückgeben. interaction_required (etwa AADSTS50076, wenn Conditional Access für Graph MFA verlangt) kommt mit einem Wert claims: Die API antwortet mit 401 und einer Claims Challenge im WWW-Authenticate-Header, die SPA gibt die Challenge in einer interaktiven Anfrage an Entra weiter, Mia erledigt MFA, und mit dem neuen Token A gelingt der Tausch. consent_required (invalid_grant, AADSTS65001) heisst, dass der Consent für die eigene delegierte Graph-Berechtigung der mittleren Schicht fehlt; er muss vorher erteilt werden, von einem Admin für den Tenant oder von Mia bei ihrer Anmeldung in der SPA, wenn die API die SPA in knownClientApplications führt und die SPA den Scope /.default der API verlangt (kombinierter Consent)."
      },
      "pitfalls": [
        {
          "en": "\"The API redirects to /authorize or returns a consent page itself\": the SPA called it with fetch, so a redirect or HTML in an error body is no interactive flow at Entra.",
          "de": "\"Die API leitet selbst zu /authorize um oder liefert eine Zustimmungsseite\": Die SPA hat sie per fetch aufgerufen, ein Redirect oder HTML in einem Fehler-Body ist also kein interaktiver Ablauf bei Entra."
        },
        {
          "en": "\"Retry, switch the credential, or fall back to client credentials\": nothing changes until the missing proof or consent exists, and client credentials would bypass Conditional Access with the API's broader rights.",
          "de": "\"Wiederholen, den Nachweis wechseln oder auf Client Credentials ausweichen\": Nichts ändert sich, bis der fehlende Nachweis oder Consent vorliegt, und Client Credentials umginge Conditional Access mit den breiteren Rechten der API."
        }
      ],
      "takeaway": {
        "en": "Whatever needs the user (MFA, consent) can only happen in the client's interactive sign-in, so the API returns interaction_required as a 401 claims challenge and solves consent_required upfront, via admin or combined consent.",
        "de": "Was die Person braucht (MFA, Consent), geht nur in der interaktiven Anmeldung des Clients, darum gibt die API interaction_required als 401-Claims-Challenge zurück und löst consent_required vorher, über Admin- oder kombinierten Consent."
      },
      "deep": {
        "en": "Option result=ca: 1. Mia signed in to the SPA with password only; token A is valid. 2. Step 4: Entra evaluates the Conditional Access rule for Graph, which requires MFA. 3. Step 5: instead of token B, Entra returns interaction_required, AADSTS50076 and a claims value. 4. The API answers the SPA with 401 and the claims challenge in WWW-Authenticate. 5. The SPA sends Mia to Entra with the challenge, she completes MFA, and the SPA repeats the call with the new token A; now the exchange succeeds. Option result=consent: the same path ends with consent_required, and the fix is admin consent for the API's User.Read on Graph, or combined consent through the SPA.",
        "de": "Option result=ca: 1. Mia hat sich in der SPA nur mit Passwort angemeldet; Token A ist gültig. 2. Schritt 4: Entra wertet die Conditional-Access-Regel für Graph aus, die MFA verlangt. 3. Schritt 5: Statt Token B gibt Entra interaction_required, AADSTS50076 und einen Wert claims zurück. 4. Die API antwortet der SPA mit 401 und der Claims Challenge im WWW-Authenticate-Header. 5. Die SPA schickt Mia mit der Challenge zu Entra, sie erledigt MFA, und die SPA wiederholt den Aufruf mit dem neuen Token A; jetzt gelingt der Tausch. Option result=consent: Derselbe Weg endet mit consent_required, und die Lösung ist ein Admin-Consent für User.Read der API auf Graph oder ein kombinierter Consent über die SPA."
      },
      "lab": [
        {
          "flow": "on-behalf-of",
          "step": 4,
          "opts": {
            "result": "ca"
          }
        },
        {
          "flow": "on-behalf-of",
          "step": 4,
          "opts": {
            "result": "consent"
          }
        }
      ],
      "source": "MS Learn: OBO flow; RFC 6750 §3.1"
    },
    "L5": {
      "title": {
        "en": "OBO needs a user; without one it is client credentials",
        "de": "OBO braucht eine Person; ohne Person ist es Client Credentials"
      },
      "core": {
        "en": "\"On behalf of\" needs someone to act for: OBO passes a user's identity and delegated permissions down the chain, and Microsoft documents that it works only for user principals; an app-only token from client credentials cannot be exchanged. Client credentials is a different, deliberate decision: the API acts as itself with application permissions (roles), gets no refresh token and no user, and Graph sees only the app. Replacing OBO with client credentials plus User.Read.All would give the API tenant-wide rights, so one bug or breach exposes every profile, and Mia's context and her Conditional Access rules disappear; OBO's \"inconveniences\" (consent, MFA challenges) are exactly those controls. Simply passing the token on is no alternative either, because of the audience. Outside Entra the standard counterpart is OAuth 2.0 Token Exchange (RFC 8693): grant_type urn:ietf:params:oauth:grant-type:token-exchange, the user's token in subject_token (subject_token_type …:access_token), the optional actor_token for the acting party, audience, resource or scope for the target, and normal client authentication; requested_token_use is a Microsoft parameter.",
        "de": "\"Im Namen von\" braucht jemanden, für den man handelt: OBO gibt die Identität und die delegierten Berechtigungen einer Person in der Kette weiter, und Microsoft dokumentiert, dass es nur für User Principals funktioniert; ein App-only-Token aus Client Credentials lässt sich nicht tauschen. Client Credentials ist ein anderer, bewusster Entscheid: Die API handelt als sie selbst mit Application Permissions (roles), erhält kein Refresh Token und keine Person, und Graph sieht nur die App. OBO durch Client Credentials plus User.Read.All zu ersetzen, gäbe der API tenantweite Rechte; ein Fehler oder Einbruch legt dann alle Profile offen, und Mias Kontext und ihre Conditional-Access-Regeln verschwinden; die \"Umstände\" von OBO (Consent, MFA-Challenges) sind genau diese Kontrollen. Das Token einfach weiterzureichen, ist wegen des Empfängers auch keine Alternative. Ausserhalb von Entra ist das standardisierte Gegenstück OAuth 2.0 Token Exchange (RFC 8693): grant_type urn:ietf:params:oauth:grant-type:token-exchange, das Token der Person in subject_token (subject_token_type …:access_token), das optionale actor_token für die handelnde Partei, audience, resource oder scope für das Ziel und die normale Client-Authentisierung; requested_token_use ist ein Parameter von Microsoft."
      },
      "pitfalls": [
        {
          "en": "\"OBO with an app-only token issues token B for the service principal or adds the API's roles\": OBO never turns an app identity into a delegation and never issues application permissions.",
          "de": "\"OBO mit einem App-only-Token stellt Token B für den Service Principal aus oder ergänzt die roles der API\": OBO macht aus einer App-Identität nie eine Delegation und stellt nie Application Permissions aus."
        },
        {
          "en": "\"Client credentials is just OBO without the hassle\": it removes the user, puts tenant-wide rights in the API and bypasses the user's Conditional Access.",
          "de": "\"Client Credentials ist OBO ohne die Umstände\": Es entfernt die Person, legt tenantweite Rechte in die API und umgeht das Conditional Access der Person."
        }
      ],
      "takeaway": {
        "en": "OBO = user token in, user token out, limited to delegated scopes; client credentials = the app as itself with roles; and the standard name for OBO's idea is Token Exchange, RFC 8693.",
        "de": "OBO = Personen-Token rein, Personen-Token raus, beschränkt auf delegierte Scopes; Client Credentials = die App als sie selbst mit roles; und der Standardname für die Idee von OBO ist Token Exchange, RFC 8693."
      },
      "deep": {
        "en": "1. The Expenses Exporter (nightly job) gets an app-only token via client credentials and calls /profile, which uses OBO internally. 2. The API sends that token as assertion; Entra refuses, because there is no user whose name token B could carry; consent is not the obstacle. 3. If the API truly must call Graph without a user, it uses client credentials with its own application permission and admin consent, and that grant deserves a least-privilege review. 4. For Mia's interactive request OBO stays right: token B is Mia's, /me means Mia, and her rules apply. 5. At a partner's RFC 8693 server the same move is a token-exchange request with Mia's access token as subject_token, not a jwt-bearer grant with requested_token_use, and not a bearer token in the Authorization header (which at the token endpoint is for client authentication).",
        "de": "1. Der Expenses Exporter (Nachtjob) holt sich über Client Credentials ein App-only-Token und ruft /profile auf, das intern OBO verwendet. 2. Die API schickt dieses Token als assertion; Entra lehnt ab, weil es keine Person gibt, auf deren Namen Token B lauten könnte; der Consent ist nicht das Hindernis. 3. Muss die API Graph wirklich ohne Person aufrufen, verwendet sie Client Credentials mit ihrer eigenen Application Permission und Admin-Consent, und diese Freigabe gehört unter Least Privilege geprüft. 4. Für Mias interaktive Anfrage bleibt OBO richtig: Token B gehört Mia, /me bedeutet Mia, und ihre Regeln gelten. 5. Bei einem RFC-8693-Server eines Partners ist derselbe Schritt eine Token-Exchange-Anfrage mit Mias Access Token als subject_token, kein jwt-bearer-Grant mit requested_token_use und kein Bearer Token im Authorization-Header (der am Token-Endpunkt der Client-Authentisierung dient)."
      },
      "lab": [
        {
          "flow": "on-behalf-of",
          "step": 4
        },
        {
          "flow": "client-credentials",
          "step": 4
        }
      ],
      "source": "MS Learn: OBO flow; MS Learn: Client credentials flow; RFC 8693 §1.1, §2.1, §3; RFC 7523 §2.1"
    }
  },
  "questions": [
    {
      "id": "OBO-01",
      "objective": "L1",
      "type": "single",
      "kind": "reasoning",
      "prompt": {
        "en": "The Expenses API holds Mia's token A and needs her photo from Microsoft Graph. Why can it not simply forward token A to Graph?",
        "de": "Die Expenses API hält Mias Token A und braucht ihr Foto aus Microsoft Graph. Warum kann sie Token A nicht einfach an Graph weiterreichen?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Token A is a v2.0 token and Graph reads only v1.0; with v1.0 tokens configured, forwarding would work.",
            "de": "Token A ist ein v2.0-Token, und Graph liest nur v1.0; mit konfigurierten v1.0-Tokens würde das Weiterreichen funktionieren."
          },
          "whyNot": {
            "en": "the format follows from the target resource; even a v1.0 token for the Expenses API would carry the wrong aud for Graph.",
            "de": "Das Format folgt aus der Zielressource; auch ein v1.0-Token für die Expenses API hätte für Graph das falsche aud."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "Token A is signed with a key that only the Expenses API knows, so Graph cannot verify the signature.",
            "de": "Token A ist mit einem Schlüssel signiert, den nur die Expenses API kennt, darum kann Graph die Signatur nicht prüfen."
          },
          "whyNot": {
            "en": "Entra signs all these tokens with its published keys; the signature would verify, the audience would not.",
            "de": "Entra signiert alle diese Tokens mit seinen veröffentlichten Schlüsseln; die Signatur wäre gültig, der Empfänger nicht."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "Token A's aud is the Expenses API, and Graph rejects every token whose aud is not Graph itself.",
            "de": "Das aud von Token A ist die Expenses API, und Graph lehnt jedes Token ab, dessen aud nicht Graph selbst ist."
          },
          "correct": true
        },
        {
          "key": "D",
          "text": {
            "en": "It would work technically, but Microsoft forbids it by policy; OBO mainly adds an audit trail of who forwarded the token.",
            "de": "Technisch ginge es, aber Microsoft verbietet es per Richtlinie; OBO fügt vor allem einen Nachweis hinzu, wer das Token weitergereicht hat."
          },
          "whyNot": {
            "en": "it fails technically, because Graph checks aud; this is a protocol guarantee, not a policy.",
            "de": "Es scheitert technisch, weil Graph aud prüft; das ist eine Garantie des Protokolls, keine Richtlinie."
          }
        }
      ],
      "explanation": {
        "en": "Every access token is addressed to exactly one resource (aud), and every resource must reject tokens addressed to someone else. That is deliberate: if APIs accepted each other's tokens, any API Mia ever called could replay her token against Graph, mail or anything else. OBO keeps this rule intact: the API trades token A at Entra for token B, which is addressed to Graph.",
        "de": "Jedes Access Token ist an genau eine Ressource adressiert (aud), und jede Ressource muss Tokens ablehnen, die an jemand anderen gehen. Das ist Absicht: Nähmen APIs die Tokens der anderen an, könnte jede API, die Mia je aufgerufen hat, ihr Token bei Graph, bei Mails oder sonstwo einsetzen. OBO hält diese Regel ein: Die API tauscht Token A bei Entra gegen Token B, das an Graph adressiert ist."
      },
      "lab": [
        {
          "flow": "on-behalf-of",
          "step": 2
        }
      ],
      "source": "RFC 7519 §4.1.3; RFC 9068 §4; MS Learn: OBO flow"
    },
    {
      "id": "OBO-02",
      "objective": "L2",
      "type": "single",
      "kind": "read",
      "prompt": {
        "en": "This is the body of the Expenses API's request to Entra (shortened). What is in `assertion` and what is in `client_assertion`?",
        "de": "Das ist der Inhalt der Anfrage der Expenses API an Entra (gekürzt). Was steckt in `assertion` und was in `client_assertion`?"
      },
      "code": [
        {
          "lang": "text",
          "text": "POST /8f2c…/oauth2/v2.0/token\ngrant_type=urn:ietf:params:oauth:grant-type:jwt-bearer\n&client_id=a9e3b4c6-…\n&client_assertion_type=urn:ietf:params:oauth:client-assertion-type:jwt-bearer\n&client_assertion=eyJhbGciOiJQUzI1NiIs…\n&assertion=eyJ0eXAiOiJKV1QiLCJhbGci…\n&scope=https://graph.microsoft.com/User.Read\n&requested_token_use=on_behalf_of"
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "assertion is a JWT the API signed about Mia; client_assertion is token A, proving that Mia herself called the API.",
            "de": "assertion ist ein JWT, das die API über Mia signiert hat; client_assertion ist Token A, der Beweis, dass Mia selbst die API aufgerufen hat."
          },
          "whyNot": {
            "en": "the roles are swapped: the user's proof is Entra's token A, not something the API signs.",
            "de": "Die Rollen sind vertauscht: Der Nachweis der Person ist Entras Token A, nicht etwas, das die API signiert."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "assertion is token A, unchanged from the SPA; client_assertion is a JWT the API signed with the private key of its certificate.",
            "de": "assertion ist Token A, unverändert von der SPA; client_assertion ist ein JWT, das die API mit dem privaten Schlüssel ihres Zertifikats signiert hat."
          },
          "correct": true
        },
        {
          "key": "C",
          "text": {
            "en": "assertion is Mia's ID token from the SPA's sign-in; client_assertion is the API's client secret wrapped in a signed JWT.",
            "de": "assertion ist Mias ID-Token aus der Anmeldung der SPA; client_assertion ist das Client Secret der API, in ein signiertes JWT verpackt."
          },
          "whyNot": {
            "en": "OBO takes the access token the API received, and a certificate-based client sends a signed assertion, not a secret.",
            "de": "OBO nimmt das Access Token, das die API erhalten hat, und ein Client mit Zertifikat schickt eine signierte Assertion, kein Secret."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "assertion is token A re-signed with the API's own certificate; client_assertion is the SPA's proof that it is a registered client.",
            "de": "assertion ist Token A, mit dem eigenen Zertifikat der API neu signiert; client_assertion ist der Nachweis der SPA, dass sie ein registrierter Client ist."
          },
          "whyNot": {
            "en": "token A is passed unchanged; re-signing it would break Entra's signature, and the SPA plays no part in this request.",
            "de": "Token A wird unverändert weitergegeben; neu signiert wäre Entras Signatur zerstört, und die SPA spielt bei dieser Anfrage keine Rolle."
          }
        }
      ],
      "explanation": {
        "en": "Two JWTs, two jobs. `assertion` is the grant: Mia's token A exactly as the API received it (signed by Entra, aud = Expenses API), which tells Entra who the user is and that she called this API. `client_assertion` is client authentication: a short JWT the API signs with its own private key (aud = Entra's token endpoint), which proves the caller is the real Expenses API. Together with `requested_token_use=on_behalf_of` they make the exchange; a thief with only token A lacks the private key.",
        "de": "Zwei JWTs, zwei Aufgaben. `assertion` ist der Grant: Mias Token A genau so, wie die API es erhalten hat (von Entra signiert, aud = Expenses API); es sagt Entra, wer die Person ist und dass sie diese API aufgerufen hat. `client_assertion` ist die Client-Authentisierung: ein kurzes JWT, das die API mit ihrem eigenen privaten Schlüssel signiert (aud = Token-Endpunkt von Entra) und das beweist, dass die echte Expenses API fragt. Zusammen mit `requested_token_use=on_behalf_of` ergibt das den Tausch; ein Dieb mit nur Token A hat den privaten Schlüssel nicht."
      },
      "lab": [
        {
          "flow": "on-behalf-of",
          "step": 3
        }
      ],
      "source": "MS Learn: OBO flow; RFC 7523 §2.1, §2.2"
    },
    {
      "id": "OBO-03",
      "objective": "L2",
      "type": "multi",
      "kind": "reasoning",
      "prompt": {
        "en": "Which of these does Entra check before it issues token B? Select all that apply.",
        "de": "Welche dieser Punkte prüft Entra, bevor es Token B ausstellt? Wähle alle zutreffenden."
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Token A is valid and its aud is the app named in client_id, so only the API it was meant for can exchange it.",
            "de": "Token A ist gültig, und sein aud ist die App aus client_id, also kann nur die API tauschen, für die es bestimmt war."
          },
          "correct": true
        },
        {
          "key": "B",
          "text": {
            "en": "Mia confirms the exchange on her phone, because a new token is issued in her name.",
            "de": "Mia bestätigt den Tausch auf ihrem Handy, weil ein neues Token in ihrem Namen ausgestellt wird."
          },
          "whyNot": {
            "en": "OBO is non-interactive; if user interaction is needed, Entra returns an error instead.",
            "de": "OBO läuft ohne Interaktion; braucht es die Person, gibt Entra stattdessen einen Fehler zurück."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "The client assertion is signed with a certificate registered for the Expenses API.",
            "de": "Die Client Assertion ist mit einem Zertifikat signiert, das für die Expenses API registriert ist."
          },
          "correct": true
        },
        {
          "key": "D",
          "text": {
            "en": "Token A's scp already contains User.Read for Graph, so the API can only pass on what the SPA was given.",
            "de": "Das scp von Token A enthält bereits User.Read für Graph, die API kann also nur weitergeben, was die SPA bekommen hat."
          },
          "whyNot": {
            "en": "token A carries Expenses.ReadWrite only; User.Read comes from the API's own delegated permission for Graph.",
            "de": "Token A trägt nur Expenses.ReadWrite; User.Read kommt aus der eigenen delegierten Berechtigung der API für Graph."
          }
        },
        {
          "key": "E",
          "text": {
            "en": "The Expenses API has the delegated permission User.Read on Graph, and consent for it exists.",
            "de": "Die Expenses API hat die delegierte Berechtigung User.Read für Graph, und dafür liegt ein Consent vor."
          },
          "correct": true
        }
      ],
      "explanation": {
        "en": "Entra checks three things: the user's token (genuine, unexpired, addressed to the requester), the requester's identity (client authentication) and the requester's own right to call Graph for a user (delegated permission plus consent); Conditional Access for Graph is evaluated too. Token A only speaks about the Expenses API; the right to Graph belongs to the API's registration, not to token A. Mia is not asked again: that is the point of OBO.",
        "de": "Entra prüft drei Dinge: das Token der Person (echt, nicht abgelaufen, an den Fragenden adressiert), die Identität des Fragenden (Client-Authentisierung) und dessen eigenes Recht, Graph für eine Person aufzurufen (delegierte Berechtigung plus Consent); dazu kommen die Conditional-Access-Regeln für Graph. Token A spricht nur über die Expenses API; das Recht auf Graph gehört zur Registrierung der API, nicht zu Token A. Mia wird nicht nochmals gefragt: Genau darum geht es bei OBO."
      },
      "lab": [
        {
          "flow": "on-behalf-of",
          "step": 4
        }
      ],
      "source": "MS Learn: OBO flow"
    },
    {
      "id": "OBO-04",
      "objective": "L2",
      "type": "order",
      "kind": "sequence",
      "prompt": {
        "en": "Put the steps of the successful On-Behalf-Of run in order.",
        "de": "Bringe die Schritte des erfolgreichen On-Behalf-Of-Ablaufs in die richtige Reihenfolge."
      },
      "items": [
        {
          "en": "The SPA calls GET /profile at the Expenses API with token A.",
          "de": "Die SPA ruft GET /profile bei der Expenses API mit Token A auf."
        },
        {
          "en": "The API validates token A and sees that its aud is the API itself.",
          "de": "Die API prüft Token A und sieht, dass sein aud die API selbst ist."
        },
        {
          "en": "The API posts token A, its client assertion, the Graph scope and requested_token_use=on_behalf_of to Entra.",
          "de": "Die API schickt Token A, ihre Client Assertion, den Graph-Scope und requested_token_use=on_behalf_of an Entra."
        },
        {
          "en": "Entra checks token A, the API's identity and consent, and returns token B for Graph.",
          "de": "Entra prüft Token A, die Identität der API und den Consent und gibt Token B für Graph zurück."
        },
        {
          "en": "The API calls GET /v1.0/me/photo/$value at Graph with token B.",
          "de": "Die API ruft GET /v1.0/me/photo/$value bei Graph mit Token B auf."
        },
        {
          "en": "The API returns Mia's profile with the photo to the SPA.",
          "de": "Die API gibt Mias Profil mit dem Foto an die SPA zurück."
        }
      ],
      "explanation": {
        "en": "OBO is triggered by an incoming user call, so it starts with token A at the API. The API validates token A first, because it must not exchange a token it would not accept itself. Only then does it trade token A at Entra, use token B at Graph, and answer the original call; the SPA never sees token B.",
        "de": "OBO wird durch einen eingehenden Aufruf einer Person ausgelöst, es beginnt also mit Token A bei der API. Die API prüft Token A zuerst, denn sie darf kein Token tauschen, das sie selbst nicht akzeptieren würde. Erst dann tauscht sie Token A bei Entra, verwendet Token B bei Graph und beantwortet den ursprünglichen Aufruf; die SPA sieht Token B nie."
      },
      "whyNot": [
        {
          "en": "Exchanging before validating – the API would pass unverified input to Entra and may react to tokens it should have rejected with 401.",
          "de": "Tauschen vor dem Prüfen – die API gäbe ungeprüfte Eingaben an Entra weiter und reagierte auf Tokens, die sie mit 401 hätte ablehnen müssen."
        },
        {
          "en": "Letting the SPA receive token B and call Graph – then the SPA, not the API, would need the Graph token, and the middle tier would relay tokens, which Microsoft warns against.",
          "de": "Die SPA Token B erhalten und Graph aufrufen lassen – dann bräuchte die SPA das Graph-Token statt der API, und die mittlere Schicht würde Tokens weiterreichen, wovor Microsoft warnt."
        },
        {
          "en": "Calling Graph before the exchange – without token B there is nothing Graph accepts.",
          "de": "Graph vor dem Tausch aufrufen – ohne Token B gibt es nichts, was Graph akzeptiert."
        }
      ],
      "lab": [
        {
          "flow": "on-behalf-of",
          "step": 1
        }
      ],
      "source": "MS Learn: OBO flow"
    },
    {
      "id": "OBO-05",
      "objective": "L3",
      "type": "single",
      "kind": "read",
      "prompt": {
        "en": "Token A and token B side by side (shortened). Which reading of token B is correct?",
        "de": "Token A und Token B nebeneinander (gekürzt). Welche Lesart von Token B stimmt?"
      },
      "code": [
        {
          "lang": "text",
          "text": "           token A                                  token B\naud        a9e3b4c6-… (Expenses API)                https://graph.microsoft.com\niss        login.microsoftonline.com/8f2c…/v2.0     https://sts.windows.net/8f2c…/\nazp/appid  azp   = c1a5e7d2-… (SPA)                 appid = a9e3b4c6-… (Expenses API)\nscp        Expenses.ReadWrite                       User.Read\noid        3d7e1a9c-…                               3d7e1a9c-…\nsub        Wd3pL8sQ…                                hV4mQ8zL…\nver        2.0                                      1.0"
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "sub has changed, so token B stands for a different principal: the Expenses API acting as itself.",
            "de": "sub hat sich geändert, also steht Token B für einen anderen Principal: die Expenses API, die für sich selbst handelt."
          },
          "whyNot": {
            "en": "sub is pairwise per app; oid shows it is still Mia, and an app-only token would carry roles, not scp.",
            "de": "sub ist pro App paarweise; oid zeigt, dass es immer noch Mia ist, und ein App-only-Token trüge roles, nicht scp."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "The new iss shows that Graph issued token B itself, after checking token A against its own keys.",
            "de": "Der neue iss zeigt, dass Graph Token B selbst ausgestellt hat, nachdem es Token A mit seinen eigenen Schlüsseln geprüft hat."
          },
          "whyNot": {
            "en": "sts.windows.net is Entra's v1.0 issuer for the same tenant; Graph issues no tokens.",
            "de": "sts.windows.net ist Entras v1.0-Aussteller für denselben Tenant; Graph stellt keine Tokens aus."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "Token B is issued in Mia's name, so Graph lets the Expenses API do everything Mia herself may do there.",
            "de": "Token B ist in Mias Namen ausgestellt, also lässt Graph die Expenses API alles tun, was Mia selbst dort darf."
          },
          "whyNot": {
            "en": "a delegated token allows the intersection of what Mia may do and what was delegated to the app, here only User.Read.",
            "de": "Ein delegiertes Token erlaubt die Schnittmenge aus dem, was Mia darf, und dem, was der App delegiert wurde, hier nur User.Read."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "Still Mia (same oid), now for Graph, requested by the Expenses API (appid), and limited to User.Read.",
            "de": "Immer noch Mia (gleiche oid), jetzt für Graph, von der Expenses API angefordert (appid) und auf User.Read beschränkt."
          },
          "correct": true
        }
      ],
      "explanation": {
        "en": "The exchange changes the recipient and the acting app but keeps the person: oid is Mia's tenant-wide object ID in both tokens. sub differs because Entra issues it pairwise per application, so it is no sign of a different principal. scp in token B holds only what was delegated to the Expenses API for Graph, so the API acts for Mia but only within User.Read. The v1.0 format and the sts.windows.net issuer appear because Graph, the resource, decides the token format.",
        "de": "Der Tausch ändert den Empfänger und die handelnde App, behält aber die Person: oid ist in beiden Tokens Mias tenantweite Objekt-ID. sub unterscheidet sich, weil Entra ihn pro Anwendung paarweise ausstellt; das ist kein Zeichen für einen anderen Principal. scp in Token B enthält nur, was der Expenses API für Graph delegiert wurde; die API handelt also für Mia, aber nur im Rahmen von User.Read. Das v1.0-Format und der Aussteller sts.windows.net erscheinen, weil Graph als Ressource das Token-Format bestimmt."
      },
      "lab": [
        {
          "flow": "on-behalf-of",
          "step": 6
        }
      ],
      "source": "MS Learn: Access token claims reference; MS Learn: OBO flow"
    },
    {
      "id": "OBO-06",
      "objective": "L3",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "The Expenses API team additionally gets the Graph application permission User.Read.All with admin consent, hoping that token B from OBO will now let the API read any user's profile. What does token B contain after the next exchange?",
        "de": "Das Team der Expenses API bekommt zusätzlich die Graph-Application-Permission User.Read.All mit Admin-Consent, in der Hoffnung, dass Token B aus OBO der API nun erlaubt, jedes Profil zu lesen. Was enthält Token B nach dem nächsten Tausch?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "scp User.Read plus roles User.Read.All; Graph grants the union of delegated and application permissions.",
            "de": "scp User.Read plus roles User.Read.All; Graph gewährt die Vereinigung aus delegierten und Application Permissions."
          },
          "whyNot": {
            "en": "OBO tokens use delegated scopes only; roles are not added for the acting app.",
            "de": "OBO-Tokens enthalten nur delegierte Scopes; für die handelnde App werden keine roles ergänzt."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "Only scp: User.Read; application permissions of the API never enter a token issued in Mia's name.",
            "de": "Nur scp: User.Read; Application Permissions der API gelangen nie in ein Token, das in Mias Namen ausgestellt wird."
          },
          "correct": true
        },
        {
          "key": "C",
          "text": {
            "en": "scp: User.Read.All, because admin consent for the application permission upgrades the delegated one as well.",
            "de": "scp: User.Read.All, weil der Admin-Consent für die Application Permission auch die delegierte aufwertet."
          },
          "whyNot": {
            "en": "delegated and application permissions are separate grants; consenting to one does not change the other.",
            "de": "Delegierte und Application Permissions sind getrennte Freigaben; der Consent zur einen ändert die andere nicht."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "No token at all: Entra refuses OBO once the middle tier holds application permissions on the same resource.",
            "de": "Gar kein Token: Entra lehnt OBO ab, sobald die mittlere Schicht Application Permissions auf derselben Ressource hat."
          },
          "whyNot": {
            "en": "the exchange still works; the application permission is simply not used in it.",
            "de": "Der Tausch funktioniert weiterhin; die Application Permission wird dabei einfach nicht verwendet."
          }
        }
      ],
      "explanation": {
        "en": "OBO passes the user's identity and delegated permissions down the chain; application roles stay with the application and never enter a token issued on a user's behalf. Otherwise any user could reach data through the API that neither she nor the delegation allows. If the API really needs tenant-wide reads, that is a separate, app-only decision via client credentials, and it should be questioned under least privilege.",
        "de": "OBO gibt die Identität der Person und die delegierten Berechtigungen in der Kette weiter; Application Roles bleiben bei der Anwendung und gelangen nie in ein Token, das im Namen einer Person ausgestellt wird. Sonst käme jede Person über die API an Daten, die weder sie noch die Delegation erlaubt. Braucht die API wirklich tenantweiten Lesezugriff, ist das ein separater App-only-Entscheid über Client Credentials, und er gehört unter dem Gesichtspunkt Least Privilege hinterfragt."
      },
      "lab": [
        {
          "flow": "on-behalf-of",
          "step": 6
        }
      ],
      "source": "MS Learn: OBO flow"
    },
    {
      "id": "OBO-07",
      "objective": "L4",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "A Conditional Access rule for Graph requires MFA, and Mia signed in to the SPA with her password only. Entra answers the exchange with `interaction_required`, AADSTS50076 and a `claims` value. What should the Expenses API do?",
        "de": "Eine Conditional-Access-Regel für Graph verlangt MFA, und Mia hat sich in der SPA nur mit dem Passwort angemeldet. Entra beantwortet den Tausch mit `interaction_required`, AADSTS50076 und einem Wert `claims`. Was soll die Expenses API tun?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Return 401 with a WWW-Authenticate claims challenge, so the SPA can send Mia to Entra and retry with a new token A.",
            "de": "Mit 401 und einer Claims Challenge im WWW-Authenticate-Header antworten, damit die SPA Mia zu Entra schickt und es mit neuem Token A wiederholt."
          },
          "correct": true
        },
        {
          "key": "B",
          "text": {
            "en": "Answer with a 302 redirect to Entra's /authorize, so Mia completes MFA in a sign-in flow run by the API itself.",
            "de": "Mit einem 302-Redirect zu Entras /authorize antworten, damit Mia MFA in einem Anmeldeablauf erledigt, den die API selbst führt."
          },
          "whyNot": {
            "en": "the SPA called the API with fetch; a redirect there cannot run an interactive sign-in, and the API is not the app Mia signs in to.",
            "de": "Die SPA hat die API per fetch aufgerufen; ein Redirect dort kann keine interaktive Anmeldung ausführen, und die API ist nicht die App, bei der sich Mia anmeldet."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "Retry the exchange with a fresh client assertion, because Conditional Access errors at the token endpoint are usually transient.",
            "de": "Den Tausch mit einer neuen Client Assertion wiederholen, weil Conditional-Access-Fehler am Token-Endpunkt meist nur vorübergehend auftreten."
          },
          "whyNot": {
            "en": "nothing changes until Mia provides the missing proof; repeating the request fails again.",
            "de": "Nichts ändert sich, bis Mia den fehlenden Nachweis erbringt; die Wiederholung scheitert erneut."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "Fall back to client credentials for this one request, so the profile still loads while Mia has no MFA.",
            "de": "Für diese eine Anfrage auf Client Credentials ausweichen, damit das Profil trotzdem lädt, solange Mia kein MFA hat."
          },
          "whyNot": {
            "en": "that bypasses the Conditional Access rule and switches to the API's own, broader rights; Mia's context is lost.",
            "de": "Das umgeht die Conditional-Access-Regel und wechselt zu den eigenen, breiteren Rechten der API; Mias Kontext geht verloren."
          }
        }
      ],
      "explanation": {
        "en": "Only Mia can satisfy MFA, and only in her browser, which the SPA controls; the API is called by fetch, has no user interface and no session with Mia at Entra. So the API surfaces the error to its client: 401 plus WWW-Authenticate with the claims challenge, as Microsoft documents. The SPA passes the challenge to Entra on the next interactive sign-in, Mia completes MFA, and the new token A lets the exchange succeed.",
        "de": "Nur Mia kann MFA erbringen, und nur in ihrem Browser, den die SPA steuert; die API wird per fetch aufgerufen, hat keine Oberfläche und keine Sitzung mit Mia bei Entra. Darum gibt die API den Fehler an ihren Client weiter: 401 plus WWW-Authenticate mit der Claims Challenge, wie Microsoft es dokumentiert. Die SPA gibt die Challenge bei der nächsten interaktiven Anmeldung an Entra weiter, Mia erledigt MFA, und mit dem neuen Token A gelingt der Tausch."
      },
      "lab": [
        {
          "flow": "on-behalf-of",
          "step": 4,
          "opts": {
            "result": "ca"
          }
        }
      ],
      "source": "MS Learn: OBO flow; RFC 6750 §3.1"
    },
    {
      "id": "OBO-08",
      "objective": "L4",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "The exchange fails with `invalid_grant`, AADSTS65001 and suberror `consent_required`. Token A is valid, and Mia is happily signed in to the SPA. Which change actually fixes the problem?",
        "de": "Der Tausch scheitert mit `invalid_grant`, AADSTS65001 und suberror `consent_required`. Token A ist gültig, und Mia ist in der SPA problemlos angemeldet. Welche Änderung behebt das Problem tatsächlich?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "The SPA also asks for Graph User.Read at sign-in, so that token A carries User.Read for the API to pass on to Graph.",
            "de": "Die SPA verlangt bei der Anmeldung auch Graph User.Read, damit Token A User.Read enthält, das die API an Graph weitergeben kann."
          },
          "whyNot": {
            "en": "a token is for one resource; the SPA would get a separate Graph token, and token A would still lack the API's own grant.",
            "de": "Ein Token gilt für eine Ressource; die SPA bekäme ein separates Graph-Token, und Token A fehlte die eigene Freigabe der API weiterhin."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "The Expenses API returns a consent page in its error response, where Mia can agree to the Graph permission herself.",
            "de": "Die Expenses API liefert in ihrer Fehlerantwort eine Zustimmungsseite, auf der Mia selbst der Graph-Berechtigung zustimmen kann."
          },
          "whyNot": {
            "en": "the API is called by fetch; HTML in an error body is not an interactive consent flow at Entra.",
            "de": "Die API wird per fetch aufgerufen; HTML in einem Fehler-Body ist kein interaktiver Consent-Ablauf bei Entra."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "The API switches from its certificate to a client secret, because Entra cannot link the certificate to the consent.",
            "de": "Die API wechselt vom Zertifikat zu einem Client Secret, weil Entra das Zertifikat nicht mit dem Consent verknüpfen kann."
          },
          "whyNot": {
            "en": "the client credential proves identity and is unrelated to consent; the error would stay.",
            "de": "Der Client-Nachweis belegt die Identität und hat mit dem Consent nichts zu tun; der Fehler bliebe."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "An admin consents to the API's User.Read on Graph, or Mia consents for both apps via the SPA (known client).",
            "de": "Ein Admin erteilt den Consent für User.Read der API auf Graph, oder Mia stimmt über die SPA für beide Apps zu (bekannter Client)."
          },
          "correct": true
        }
      ],
      "explanation": {
        "en": "What is missing is consent for the *middle tier's* delegated permission on Graph, and the middle tier cannot collect it: it has no browser and nobody sits in front of it. So consent must be given upfront: by an admin for the whole tenant, or by Mia during her interactive sign-in to the SPA, if the API lists the SPA in knownClientApplications and the SPA requests the API's /.default scope (combined consent). Until then the API can only report the error to the SPA.",
        "de": "Es fehlt der Consent für die delegierte Graph-Berechtigung *der mittleren Schicht*, und die kann ihn nicht einholen: Sie hat keinen Browser, und niemand sitzt davor. Der Consent muss also vorher erteilt werden: von einem Admin für den ganzen Tenant oder von Mia bei ihrer interaktiven Anmeldung in der SPA, wenn die API die SPA in knownClientApplications führt und die SPA den Scope /.default der API verlangt (kombinierter Consent). Bis dahin kann die API den Fehler nur an die SPA melden."
      },
      "lab": [
        {
          "flow": "on-behalf-of",
          "step": 4,
          "opts": {
            "result": "consent"
          }
        }
      ],
      "source": "MS Learn: OBO flow"
    },
    {
      "id": "OBO-09",
      "objective": "L5",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "The Expenses Exporter, a nightly job, gets an app-only token through client credentials and calls the Expenses API's /profile endpoint, which uses OBO internally. What happens at the exchange?",
        "de": "Der Expenses Exporter, ein Nachtjob, holt sich über Client Credentials ein App-only-Token und ruft den Endpunkt /profile der Expenses API auf, der intern OBO verwendet. Was passiert beim Tausch?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Entra issues token B in the name of the Exporter's service principal, with the Exporter's roles copied over.",
            "de": "Entra stellt Token B im Namen des Service Principals des Exporters aus und übernimmt dessen roles."
          },
          "whyNot": {
            "en": "OBO does not turn an app identity into a delegated chain; roles of the caller are never passed on.",
            "de": "OBO macht aus einer App-Identität keine Delegationskette; roles des Aufrufers werden nie weitergegeben."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "It fails: OBO only exchanges tokens that represent a user; app-only access needs client credentials.",
            "de": "Es scheitert: OBO tauscht nur Tokens, die eine Person vertreten; App-only-Zugriff braucht Client Credentials."
          },
          "correct": true
        },
        {
          "key": "C",
          "text": {
            "en": "Entra answers consent_required, and an admin must first consent to Graph User.Read for the Exporter.",
            "de": "Entra antwortet consent_required, und ein Admin muss dem Exporter zuerst Graph User.Read freigeben."
          },
          "whyNot": {
            "en": "consent is not the obstacle; the input token is of the wrong kind.",
            "de": "Nicht der Consent ist das Hindernis, sondern die falsche Art Eingangs-Token."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "It works, but token B carries the Expenses API's own application permissions in roles instead of scp.",
            "de": "Es funktioniert, aber Token B enthält statt scp die eigenen Application Permissions der Expenses API in roles."
          },
          "whyNot": {
            "en": "OBO never issues the middle tier's application permissions; that would be client credentials.",
            "de": "OBO stellt nie die Application Permissions der mittleren Schicht aus; das wäre Client Credentials."
          }
        }
      ],
      "explanation": {
        "en": "\"On behalf of\" needs someone to act for: OBO passes a user's identity and delegated permissions down the chain. An app-only token has no user, so there is nobody whose name token B could carry; Microsoft documents that OBO works only for user principals. If the API must call Graph without a user, it uses client credentials with its own application permissions, a different and deliberate decision.",
        "de": "\"Im Namen von\" braucht jemanden, für den man handelt: OBO gibt die Identität und die delegierten Berechtigungen einer Person in der Kette weiter. Ein App-only-Token hat keine Person, also gibt es niemanden, auf dessen Namen Token B lauten könnte; Microsoft dokumentiert, dass OBO nur für User Principals funktioniert. Muss die API Graph ohne Person aufrufen, verwendet sie Client Credentials mit ihren eigenen Application Permissions, ein anderer, bewusster Entscheid."
      },
      "lab": [
        {
          "flow": "on-behalf-of",
          "step": 4
        }
      ],
      "source": "MS Learn: OBO flow"
    },
    {
      "id": "OBO-10",
      "objective": "L5",
      "type": "single",
      "kind": "contrast",
      "prompt": {
        "en": "A developer suggests replacing OBO with client credentials and the Graph application permission User.Read.All: \"No consent errors, no MFA challenges, and we still get Mia's photo.\" What is the decisive drawback?",
        "de": "Ein Entwickler schlägt vor, OBO durch Client Credentials mit der Graph-Application-Permission User.Read.All zu ersetzen: \"Keine Consent-Fehler, keine MFA-Challenges, und Mias Foto bekommen wir trotzdem.\" Was ist der entscheidende Nachteil?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Client credentials tokens expire after five minutes, so the API would have to go back to Entra on almost every request.",
            "de": "Tokens aus Client Credentials laufen schon nach fünf Minuten ab, die API müsste also bei fast jeder Anfrage erneut zu Entra."
          },
          "whyNot": {
            "en": "app-only tokens from Entra live about an hour, like other access tokens, and can be cached until shortly before they expire.",
            "de": "App-only-Tokens von Entra leben wie andere Access Tokens etwa eine Stunde und lassen sich bis kurz vor Ablauf zwischenspeichern."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "Client credentials needs a refresh token per user, which the API would then have to store for every employee.",
            "de": "Client Credentials braucht pro Person ein Refresh Token, das die API dann für alle Mitarbeitenden speichern müsste."
          },
          "whyNot": {
            "en": "client credentials never returns refresh tokens and involves no user at all.",
            "de": "Client Credentials liefert nie Refresh Tokens und kennt gar keine Person."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "The API acts as itself with tenant-wide rights: one bug or breach exposes all profiles, and Graph no longer sees Mia.",
            "de": "Die API hätte als sie selbst tenantweite Rechte: Ein Fehler oder Einbruch legt alle Profile offen, und Graph sieht Mia nicht mehr."
          },
          "correct": true
        },
        {
          "key": "D",
          "text": {
            "en": "Nothing decisive: the app-only token also carries Mia's oid, because the API names her in the scope parameter.",
            "de": "Nichts Entscheidendes: Das App-only-Token trägt ebenfalls Mias oid, weil die API sie im Parameter scope nennt."
          },
          "whyNot": {
            "en": "an app-only token contains no user; scope in client credentials is only resource/.default.",
            "de": "Ein App-only-Token enthält keine Person; scope ist bei Client Credentials nur Ressource/.default."
          }
        }
      ],
      "explanation": {
        "en": "OBO keeps the user in the chain: token B is Mia's, limited to what she and the delegation allow, /me means Mia, and Mia's Conditional Access rules still apply. With client credentials the API holds rights over every user, decides alone whose data it reads, and Graph sees only the app. The \"inconveniences\" of OBO (consent, MFA challenges) are exactly the controls that the shortcut would remove.",
        "de": "OBO hält die Person in der Kette: Token B gehört Mia, beschränkt auf das, was sie und die Delegation erlauben, /me bedeutet Mia, und Mias Conditional-Access-Regeln gelten weiter. Mit Client Credentials hält die API Rechte über alle Personen, entscheidet allein, wessen Daten sie liest, und Graph sieht nur die App. Die \"Umstände\" von OBO (Consent, MFA-Challenges) sind genau die Kontrollen, die die Abkürzung entfernen würde."
      },
      "lab": [
        {
          "flow": "on-behalf-of",
          "step": 6
        },
        {
          "flow": "client-credentials",
          "step": 4
        }
      ],
      "source": "MS Learn: OBO flow; MS Learn: Client credentials flow"
    },
    {
      "id": "OBO-11",
      "objective": "L1",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "Example Corp splits off a Receipts API. To answer GET /profile, the Expenses API now forwards Mia's token A to the Receipts API, which runs its own OBO exchange for Graph with its own client_id and certificate. Entra refuses that exchange. Which design works?",
        "de": "Example Corp lagert eine Receipts API aus. Um GET /profile zu beantworten, reicht die Expenses API Mias Token A nun an die Receipts API weiter, die mit eigener client_id und eigenem Zertifikat einen eigenen OBO-Tausch für Graph macht. Entra lehnt diesen Tausch ab. Welches Design funktioniert?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "The Receipts API sends token A with the Expenses API's client_id, because that is the one app token A is addressed to.",
            "de": "Die Receipts API schickt Token A mit der client_id der Expenses API, weil Token A an diese App adressiert ist."
          },
          "whyNot": {
            "en": "client_id must match the credential; without the Expenses API's private key the Receipts API cannot authenticate as it, and sharing that key would make two apps indistinguishable.",
            "de": "client_id muss zum Nachweis passen; ohne den privaten Schlüssel der Expenses API kann sich die Receipts API nicht als diese ausweisen, und den Schlüssel zu teilen machte zwei Apps ununterscheidbar."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "The Expenses API makes the Graph exchange itself and forwards token B to the Receipts API, which then calls Graph with it.",
            "de": "Die Expenses API macht den Graph-Tausch selbst und reicht Token B an die Receipts API weiter, die damit Graph aufruft."
          },
          "whyNot": {
            "en": "a middle tier's tokens may only go to their audience; the Receipts API would hold a token not addressed to it, which Microsoft warns against.",
            "de": "Tokens einer mittleren Schicht dürfen nur an ihren Empfänger gehen; die Receipts API hielte ein Token, das nicht an sie adressiert ist, wovor Microsoft warnt."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "The Expenses API trades token A via OBO for a token addressed to the Receipts API, which then trades that one for Graph.",
            "de": "Die Expenses API tauscht Token A per OBO gegen ein Token, das an die Receipts API adressiert ist; diese tauscht es für Graph."
          },
          "correct": true
        },
        {
          "key": "D",
          "text": {
            "en": "The Receipts API switches to client credentials and gets Mia's oid in a header, so Graph still knows whose data is read.",
            "de": "Die Receipts API wechselt zu Client Credentials und erhält Mias oid in einem Header, damit Graph weiss, wessen Daten gelesen werden."
          },
          "whyNot": {
            "en": "Graph would see only the app with its broad rights, and an oid in a header is an unverified claim.",
            "de": "Graph sähe nur die App mit ihren breiten Rechten, und eine oid in einem Header ist eine ungeprüfte Behauptung."
          }
        }
      ],
      "explanation": {
        "en": "Entra lets only the app named in token A's aud exchange it: Microsoft documents that an application cannot redeem a token meant for a different app. Token A is addressed to the Expenses API, so the Receipts API has nothing it may exchange. Each hop needs a token addressed to itself: the Expenses API exchanges token A for a token for the Receipts API (which exposes a scope; the Expenses API holds the delegated permission and consent), the Receipts API validates that token as its own and exchanges it for Graph. That is OBO's purpose: passing Mia's identity and delegated permissions through the request chain.",
        "de": "Entra lässt nur die App tauschen, die im aud von Token A steht: Microsoft dokumentiert, dass eine Anwendung kein Token einlösen kann, das für eine andere App bestimmt ist. Token A ist an die Expenses API adressiert, die Receipts API hat also nichts, was sie tauschen darf. Jede Etappe braucht ein Token, das an sie selbst adressiert ist: Die Expenses API tauscht Token A gegen ein Token für die Receipts API (die einen Scope anbietet; die Expenses API hat die delegierte Berechtigung und den Consent), die Receipts API prüft es als ihr eigenes und tauscht es für Graph. Genau dafür gibt es OBO: Mias Identität und die delegierten Berechtigungen durch die Aufrufkette weitergeben."
      },
      "lab": [
        {
          "flow": "on-behalf-of",
          "step": 2
        }
      ],
      "source": "MS Learn: OBO flow"
    },
    {
      "id": "OBO-12",
      "objective": "L2",
      "type": "single",
      "kind": "diagnose",
      "prompt": {
        "en": "At 14:00 Mia clicks \"Export with photo\". The Expenses API stores token A and queues the job, which runs at 16:30 and only then attempts the exchange. Entra answers as shown. What is the cause, and what is the right fix?",
        "de": "Um 14:00 klickt Mia auf \"Mit Foto exportieren\". Die Expenses API speichert Token A und stellt den Job in eine Warteschlange; er läuft um 16:30 und versucht erst dann den Tausch. Entra antwortet wie unten. Was ist die Ursache, und was ist die richtige Lösung?"
      },
      "code": [
        {
          "lang": "text",
          "text": "\"error_codes\": [500133],\n\"error_description\": \"AADSTS500133: Assertion isn't within its valid time range. Ensure that\n  the access token isn't expired before using it for user assertion, or request a new token.\n  Current time: 2026-12-17T16:30:02Z, expiry time of assertion 2026-12-17T15:14:40Z.\""
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Token A had expired; exchange it while valid and, with offline_access, keep the returned refresh token for the job.",
            "de": "Token A war abgelaufen; es tauschen, solange es gilt, und mit offline_access das zurückgegebene Refresh Token für den Job aufheben."
          },
          "correct": true
        },
        {
          "key": "B",
          "text": {
            "en": "The job server's clock is wrong; once it is synchronised with NTP again, Entra will accept the stored token A as before.",
            "de": "Die Uhr des Job-Servers geht falsch; sobald sie per NTP abgeglichen ist, nimmt Entra das gespeicherte Token A wieder an."
          },
          "whyNot": {
            "en": "the assertion expired at 15:14 and it is 16:30; skew of a few minutes cannot explain that.",
            "de": "Die Assertion lief um 15:14 ab, und es ist 16:30; eine Abweichung von wenigen Minuten erklärt das nicht."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "The client assertion is too old; signing a fresh one right before the exchange will make Entra accept token A again.",
            "de": "Die Client Assertion ist zu alt; eine frisch signierte direkt vor dem Tausch bringt Entra dazu, Token A wieder anzunehmen."
          },
          "whyNot": {
            "en": "the error concerns the user assertion (token A), not the client assertion; a fresh signature does not extend token A.",
            "de": "Der Fehler betrifft die User Assertion (Token A), nicht die Client Assertion; eine frische Signatur verlängert Token A nicht."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "The API should ask the SPA for Mia's refresh token and redeem it itself whenever a job in the queue needs fresh tokens.",
            "de": "Die API soll die SPA nach Mias Refresh Token fragen und es selbst einlösen, wann immer ein Job in der Warteschlange frische Tokens braucht."
          },
          "whyNot": {
            "en": "a refresh token is bound to the client it was issued to, here the SPA; the API cannot redeem it, and collecting them would spread the most powerful credential.",
            "de": "Ein Refresh Token ist an den Client gebunden, dem es ausgestellt wurde, hier die SPA; die API kann es nicht einlösen, und sie einzusammeln verteilte den stärksten Nachweis."
          }
        }
      ],
      "explanation": {
        "en": "In OBO, token A is the grant itself, so it must still be valid when the API exchanges it; the error says so, and the times show a real expiry over an hour earlier, not clock skew. The fix is to exchange while Mia's request is live. If the work truly has to happen later, the API asks for offline_access in the exchange: Entra then also returns a refresh token, which the API can use for new tokens after token B expires (MSAL offers this as \"long-running OBO\"). Whether a delayed job needs Mia's context at all is a design question worth asking.",
        "de": "Bei OBO ist Token A der Grant selbst, es muss also noch gültig sein, wenn die API es tauscht; das sagt die Fehlermeldung, und die Zeiten zeigen einen echten Ablauf vor über einer Stunde, keine Zeitabweichung. Die Lösung ist, zu tauschen, solange Mias Anfrage läuft. Muss die Arbeit wirklich später geschehen, verlangt die API beim Tausch offline_access: Entra gibt dann auch ein Refresh Token zurück, mit dem die API nach Ablauf von Token B neue Tokens holen kann (MSAL bietet das als \"long-running OBO\" an). Ob ein verzögerter Job Mias Kontext überhaupt braucht, ist eine Design-Frage, die sich lohnt."
      },
      "lab": [
        {
          "flow": "on-behalf-of",
          "step": 3
        }
      ],
      "source": "MS Learn: Error codes; MS Learn: OBO flow; MS Learn: On-behalf-of flows with MSAL.NET; RFC 6749 §6"
    },
    {
      "id": "OBO-13",
      "objective": "L3",
      "type": "single",
      "kind": "diagnose",
      "prompt": {
        "en": "To log who called Graph, a developer adds code to the Expenses API that validates token B with the same library and Entra keys as token A, before each Graph call. The check fails on every request, while Graph itself accepts token B. What is the right conclusion?",
        "de": "Um zu protokollieren, wer Graph aufgerufen hat, ergänzt ein Entwickler die Expenses API um Code, der Token B vor jedem Graph-Aufruf mit derselben Bibliothek und denselben Entra-Schlüsseln prüft wie Token A. Die Prüfung scheitert bei jeder Anfrage, während Graph selbst Token B annimmt. Was ist der richtige Schluss?"
      },
      "code": [
        {
          "lang": "text",
          "text": "validate token B: signature validation failed\n  header: { \"typ\": \"JWT\", \"nonce\": \"Xq7f…\", \"alg\": \"RS256\", \"x5t\": \"H4iJ…\", \"kid\": \"H4iJ…\" }\n  kid H4iJ… found in Entra's JWKS"
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Graph signs its tokens with keys of its own, so the API must load the keys from Graph's own JWKS instead of Entra's.",
            "de": "Graph signiert seine Tokens mit eigenen Schlüsseln, die API muss also die Schlüssel aus Graphs JWKS laden statt aus jener von Entra."
          },
          "whyNot": {
            "en": "Entra issues token B and the kid is found in Entra's JWKS; Graph issues no tokens.",
            "de": "Entra stellt Token B aus, und der kid findet sich in Entras JWKS; Graph stellt keine Tokens aus."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "Token B was altered on its way from Entra, so the API must not send it on to Graph and should repeat the exchange.",
            "de": "Token B wurde auf dem Weg von Entra verändert, die API darf es also nicht an Graph schicken und soll den Tausch wiederholen."
          },
          "whyNot": {
            "en": "Graph accepts the token, so it is intact; the failure lies in checking a token the API is not meant to check.",
            "de": "Graph nimmt das Token an, es ist also unversehrt; der Fehler liegt darin, ein Token zu prüfen, das die API nicht prüfen soll."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "The check only fails because it expects the API's own client ID; with https://graph.microsoft.com as audience it passes.",
            "de": "Die Prüfung scheitert nur, weil sie die eigene Client-ID der API erwartet; mit https://graph.microsoft.com als Audience klappt sie."
          },
          "whyNot": {
            "en": "the log shows a signature failure, not an audience failure; changing the expected audience changes nothing about that.",
            "de": "Das Protokoll zeigt einen Signaturfehler, keinen Audience-Fehler; eine andere erwartete Audience ändert daran nichts."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "Token B is for Graph only; Microsoft says not to validate tokens for APIs you don't own, so the API just passes it on.",
            "de": "Token B ist nur für Graph; laut Microsoft prüft man keine Tokens für fremde APIs, die API reicht es also ungeprüft weiter."
          },
          "correct": true
        }
      ],
      "explanation": {
        "en": "A token belongs to its audience: only the resource in aud validates it, and only that resource may rely on its format. Microsoft states that tokens a Microsoft API receives might not even be a decodable JWT, and that tokens for Microsoft Graph cannot be validated by the usual rules because of their proprietary format. So the API treats token B as an opaque string and sends it to Graph. For its log it uses what it knows from token A, which it did validate: Mia's oid and the time of the call.",
        "de": "Ein Token gehört seinem Empfänger: Nur die Ressource im aud prüft es, und nur sie darf sich auf sein Format verlassen. Microsoft hält fest, dass Tokens, die eine Microsoft-API erhält, nicht einmal ein decodierbares JWT sein müssen, und dass sich Tokens für Microsoft Graph wegen ihres proprietären Formats nicht nach den üblichen Regeln prüfen lassen. Die API behandelt Token B also als undurchsichtige Zeichenfolge und schickt es an Graph. Für ihr Protokoll nimmt sie, was sie aus Token A weiss, das sie geprüft hat: Mias oid und den Zeitpunkt des Aufrufs."
      },
      "lab": [
        {
          "flow": "on-behalf-of",
          "step": 5
        }
      ],
      "source": "MS Learn: OBO flow; MS Learn: Access tokens"
    },
    {
      "id": "OBO-14",
      "objective": "L5",
      "type": "single",
      "kind": "contrast",
      "prompt": {
        "en": "A partner of Example Corp runs an authorization server that implements standard OAuth 2.0 Token Exchange (RFC 8693) instead of Entra's OBO. Its API must make the same move as the Expenses API: trade the user's incoming access token for a token for a downstream API, still in the user's name. How does the request look there?",
        "de": "Ein Partner von Example Corp betreibt einen Autorisierungsserver, der den Standard OAuth 2.0 Token Exchange (RFC 8693) umsetzt statt Entras OBO. Seine API muss dasselbe tun wie die Expenses API: das eingehende Access Token der Person gegen ein Token für eine nachgelagerte API tauschen, weiterhin in deren Namen. Wie sieht die Anfrage dort aus?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "grant_type …:token-exchange; the API's client assertion goes in subject_token, the user's token in actor_token, since she acts.",
            "de": "grant_type …:token-exchange; die Client Assertion der API steht in subject_token, das Token der Person in actor_token, weil sie handelt."
          },
          "whyNot": {
            "en": "the roles are swapped: subject_token is the user, and the optional actor_token stands for the acting party, which would be the API.",
            "de": "Die Rollen sind vertauscht: subject_token ist die Person, und das optionale actor_token steht für die handelnde Partei, das wäre die API."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "grant_type …:jwt-bearer as in RFC 7523; the user's token goes in assertion, and requested_token_use=on_behalf_of picks the exchange.",
            "de": "grant_type …:jwt-bearer wie in RFC 7523; das Token der Person steht in assertion, und requested_token_use=on_behalf_of wählt den Tausch."
          },
          "whyNot": {
            "en": "that is Entra's request; requested_token_use is a Microsoft parameter defined neither in RFC 7523 nor in RFC 8693.",
            "de": "Das ist die Anfrage bei Entra; requested_token_use ist ein Parameter von Microsoft, weder in RFC 7523 noch in RFC 8693 definiert."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "grant_type …:token-exchange; the user's token goes in subject_token (type …:access_token); the API authenticates as usual.",
            "de": "grant_type …:token-exchange; das Token der Person steht in subject_token (Typ …:access_token); die API weist sich wie üblich aus."
          },
          "correct": true
        },
        {
          "key": "D",
          "text": {
            "en": "grant_type …:token-exchange; the user's token goes in the Authorization header as a bearer token, and the server reads her from it.",
            "de": "grant_type …:token-exchange; das Token der Person steht als Bearer Token im Authorization-Header, und der Server liest sie daraus."
          },
          "whyNot": {
            "en": "at the token endpoint the Authorization header is for client authentication; the subject token travels in the request body.",
            "de": "Am Token-Endpunkt dient der Authorization-Header der Client-Authentisierung; das Subject Token reist im Inhalt der Anfrage."
          }
        }
      ],
      "explanation": {
        "en": "RFC 8693 is the standard counterpart of OBO: grant_type urn:ietf:params:oauth:grant-type:token-exchange, subject_token for the party the new token is about (here the user's access token, with subject_token_type urn:ietf:params:oauth:token-type:access_token), and audience, resource or scope for the target. The API authenticates with the normal OAuth client authentication, for example private_key_jwt. Entra's OBO is the same idea with Microsoft's own parameters: a JWT bearer grant (RFC 7523) plus requested_token_use=on_behalf_of. In an interview: OBO is Microsoft's flavour; the standard is Token Exchange.",
        "de": "RFC 8693 ist das standardisierte Gegenstück zu OBO: grant_type urn:ietf:params:oauth:grant-type:token-exchange, subject_token für die Partei, um die es im neuen Token geht (hier das Access Token der Person, mit subject_token_type urn:ietf:params:oauth:token-type:access_token), und audience, resource oder scope für das Ziel. Die API weist sich mit der normalen OAuth-Client-Authentisierung aus, etwa private_key_jwt. Entras OBO ist dieselbe Idee mit eigenen Parametern von Microsoft: ein JWT Bearer Grant (RFC 7523) plus requested_token_use=on_behalf_of. Im Interview: OBO ist Microsofts Variante, der Standard heisst Token Exchange."
      },
      "lab": [],
      "source": "RFC 8693 §1.1, §2.1, §3; RFC 7523 §2.1; MS Learn: OBO flow"
    },
    {
      "id": "OBO-15",
      "objective": "L1",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "To avoid OBO, a developer lets the SPA request a single access token with the scopes `api://a9e3…/Expenses.ReadWrite` and `User.Read` (Graph's), in that order. The plan: the Expenses API forwards this token to Graph unchanged. What does the SPA get, and does this make OBO unnecessary?",
        "de": "Um OBO zu vermeiden, lässt ein Entwickler die SPA ein einziges Access Token mit den Scopes `api://a9e3…/Expenses.ReadWrite` und `User.Read` (von Graph) anfordern, in dieser Reihenfolge. Der Plan: Die Expenses API reicht dieses Token unverändert an Graph weiter. Was erhält die SPA, und wird OBO damit überflüssig?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "One token whose aud lists both APIs; Graph and the Expenses API each find themselves in it, so OBO is no longer needed.",
            "de": "Ein Token, dessen aud beide APIs nennt; Graph und die Expenses API finden sich je darin, also braucht es kein OBO mehr."
          },
          "whyNot": {
            "en": "aud names a single resource; a token that two APIs would both accept is exactly what audience binding rules out.",
            "de": "aud nennt eine einzige Ressource; ein Token, das zwei APIs beide annehmen würden, ist genau das, was die Bindung an den Empfänger ausschliesst."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "One token for the Expenses API whose scp also carries User.Read; Graph accepts it because it finds its own scope in it.",
            "de": "Ein Token für die Expenses API, dessen scp auch User.Read enthält; Graph nimmt es an, weil es darin seinen eigenen Scope findet."
          },
          "whyNot": {
            "en": "scp lists only permissions of the token's own resource, and Graph checks aud anyway, which is still the Expenses API.",
            "de": "scp nennt nur Berechtigungen der eigenen Ressource des Tokens, und Graph prüft ohnehin aud, und das ist weiterhin die Expenses API."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "Two access tokens in one response, one per API; the SPA sends both, and the API forwards the Graph one instead of exchanging.",
            "de": "Zwei Access Tokens in einer Antwort, je eines pro API; die SPA schickt beide, und die API reicht das für Graph weiter, statt zu tauschen."
          },
          "whyNot": {
            "en": "The token response carries a single access token; and a Graph token in the API's hands would be a token not addressed to it, which Microsoft warns against.",
            "de": "Die Token-Antwort enthält ein einziges Access Token; und ein Graph-Token in den Händen der API wäre ein Token, das nicht an sie adressiert ist, wovor Microsoft warnt."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "A token for just one resource, here the Expenses API listed first; Graph still rejects it, so the API still needs OBO.",
            "de": "Ein Token für nur eine Ressource, hier die zuerst genannte Expenses API; Graph lehnt es weiterhin ab, die API braucht also OBO."
          },
          "correct": true
        }
      ],
      "explanation": {
        "en": "Every access token has exactly one recipient: Microsoft's MSAL.js documentation describes token requests as per resource and states that a request naming several resources yields a token for the first one only. So the SPA gets a token whose aud is the Expenses API, which Graph rejects just like token A. A separate Graph token fetched by the SPA would not help either: it would be addressed to Graph, not to the Expenses API, which must not accept or hold tokens meant for someone else. The API's way to Graph remains its own exchange.",
        "de": "Jedes Access Token hat genau einen Empfänger: Die Dokumentation von MSAL.js beschreibt Token-Anfragen als pro Ressource und hält fest, dass eine Anfrage mit mehreren Ressourcen nur ein Token für die erste ergibt. Die SPA erhält also ein Token mit aud = Expenses API, das Graph genau wie Token A ablehnt. Ein separates Graph-Token, das die SPA holt, hilft auch nicht: Es wäre an Graph adressiert, nicht an die Expenses API, die keine Tokens annehmen oder halten darf, die für jemand anderen bestimmt sind. Der Weg der API zu Graph bleibt ihr eigener Tausch."
      },
      "lab": [
        {
          "flow": "on-behalf-of",
          "step": 1
        }
      ],
      "source": "MSAL.js docs: Resources and scopes (\"per-resource-per-scope\", \"Working with multiple resources\"); RFC 9068 §4; RFC 9700 §4.10.2; MS Learn: OBO flow"
    },
    {
      "id": "OBO-16",
      "objective": "L4",
      "type": "single",
      "kind": "diagnose",
      "prompt": {
        "en": "A Conditional Access rule for Graph requires MFA, and Mia signed in to the SPA with her password only. The Expenses API answers correctly with a claims challenge, yet Mia's profile page loops without ever asking her for MFA. The SPA's network log shows this (shortened). What is wrong?",
        "de": "Eine Conditional-Access-Regel für Graph verlangt MFA, und Mia hat sich bei der SPA nur mit Passwort angemeldet. Die Expenses API antwortet korrekt mit einer Claims Challenge, trotzdem dreht sich Mias Profilseite im Kreis, ohne sie je nach MFA zu fragen. Das Netzwerkprotokoll der SPA zeigt Folgendes (gekürzt). Was ist falsch?"
      },
      "code": [
        {
          "lang": "text",
          "text": "GET  api.expenses.example.com/profile  → 401  WWW-Authenticate: Bearer error=\"insufficient_claims\", claims=\"eyJhY2Nlc3NfdG9rZW4iOnsi…\"\nPOST login.microsoftonline.com/…/token  grant_type=refresh_token  → 200 (new token A)\nGET  api.expenses.example.com/profile  → 401  WWW-Authenticate: Bearer error=\"insufficient_claims\", claims=\"eyJhY2Nlc3NfdG9rZW4iOnsi…\"\nPOST login.microsoftonline.com/…/token  grant_type=refresh_token  → 200 (new token A)\n…"
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "The API gives up too early: with each new token A it should retry the exchange several times before it answers the SPA.",
            "de": "Die API gibt zu früh auf: Mit jedem neuen Token A sollte sie den Tausch mehrmals wiederholen, bevor sie der SPA antwortet."
          },
          "whyNot": {
            "en": "Every new token A carries the same password-only sign-in, so each retry of the exchange fails the same way; the API has done its part by returning the challenge.",
            "de": "Jedes neue Token A trägt dieselbe reine Passwort-Anmeldung, also scheitert jede Wiederholung des Tauschs gleich; die API hat ihren Teil getan, indem sie die Challenge zurückgab."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "The SPA renews silently and ignores the claims value; it must send Mia to Entra interactively with that value instead.",
            "de": "Die SPA erneuert still und übergeht den Wert claims; stattdessen muss sie Mia mit diesem Wert interaktiv zu Entra schicken."
          },
          "correct": true
        },
        {
          "key": "C",
          "text": {
            "en": "The SPA should not retry: insufficient_claims means Mia lacks a Graph permission, so it should show an access-denied page.",
            "de": "Die SPA sollte nicht wiederholen: insufficient_claims heisst, Mia fehlt eine Graph-Berechtigung, die SPA zeigt also \"Zugriff verweigert\"."
          },
          "whyNot": {
            "en": "insufficient_claims comes with 401 and asks for more proof; it is not a 403 for a missing permission, and Mia gets her profile once she completes MFA.",
            "de": "insufficient_claims kommt mit 401 und verlangt mehr Nachweis; es ist kein 403 für eine fehlende Berechtigung, und Mia erhält ihr Profil, sobald sie MFA erledigt."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "The SPA keeps its refresh token; it should pass it to the API, so the API can renew token A with MFA and redo the exchange.",
            "de": "Die SPA behält ihr Refresh Token; sie sollte es der API geben, damit diese Token A mit MFA erneuert und den Tausch wiederholt."
          },
          "whyNot": {
            "en": "The refresh token goes only from the SPA to Entra, and a renewal cannot add MFA, whoever sends it; the API has no browser in which Mia could complete MFA.",
            "de": "Das Refresh Token geht nur von der SPA zu Entra, und eine Erneuerung kann kein MFA hinzufügen, egal wer sie schickt; die API hat keinen Browser, in dem Mia MFA erledigen könnte."
          }
        }
      ],
      "explanation": {
        "en": "A claims challenge says that the next token must carry proof the current one lacks, here MFA, and only Mia can provide it, in her browser at Entra. A refresh token renewal is non-interactive: it can only carry what her sign-in proved, the password, so every new token A fails the exchange again. Microsoft tells the client to drop the old token and send the user to Entra's authorization endpoint with the claims value (in MSAL an interactive token request with claims); Mia completes MFA, and the next token A lets the exchange succeed.",
        "de": "Eine Claims Challenge sagt, dass das nächste Token einen Nachweis tragen muss, der dem aktuellen fehlt, hier MFA, und den kann nur Mia erbringen, in ihrem Browser bei Entra. Eine Erneuerung mit dem Refresh Token ist nicht interaktiv: Sie kann nur tragen, was Mias Anmeldung bewiesen hat, das Passwort, darum scheitert der Tausch mit jedem neuen Token A wieder. Microsoft verlangt, dass der Client das alte Token verwirft und die Person mit dem Wert claims zum Autorisierungs-Endpunkt von Entra schickt (in MSAL eine interaktive Token-Anfrage mit claims); Mia erledigt MFA, und mit dem nächsten Token A gelingt der Tausch."
      },
      "lab": [
        {
          "flow": "on-behalf-of",
          "step": 4,
          "opts": {
            "result": "ca"
          }
        }
      ],
      "source": "MS Learn: Claims challenges, claims requests and client capabilities; MS Learn: OBO flow; MS Learn: ROPC"
    }
  ]
};

export default QUIZ;
