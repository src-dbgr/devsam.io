// Quiz content (EN/DE): learning objectives, one lesson per objective and the
// question pool. Facts and sources were reviewed; keep both languages in step.
const QUIZ = {
  "id": "auth-code-pkce",
  "prefix": "PKCE",
  "objectives": [
    {
      "id": "L1",
      "text": {
        "en": "Front and back channel, public client: why the code travels through the browser but the tokens come straight from the token endpoint, and why a SPA cannot have a client secret.",
        "de": "Front und Back Channel, Public Client: warum der Code über den Browser kommt, die Tokens aber direkt vom Token-Endpunkt, und warum eine SPA kein Client Secret haben kann."
      }
    },
    {
      "id": "L2",
      "text": {
        "en": "PKCE: which attack it stops (intercepted or injected code), verifier and challenge, S256 instead of plain, what Entra checks in step 10; PKCE is neither client authentication nor encryption.",
        "de": "PKCE: welchen Angriff es verhindert (abgefangener oder eingeschleuster Code), Verifier und Challenge, S256 statt plain, was Entra in Schritt 10 prüft; PKCE ist weder Client-Authentisierung noch Verschlüsselung."
      }
    },
    {
      "id": "L3",
      "text": {
        "en": "state and nonce: what each one binds and what it protects against; how they differ from PKCE.",
        "de": "state und nonce: was jeder Wert bindet und wogegen er schützt; Abgrenzung zu PKCE."
      }
    },
    {
      "id": "L4",
      "text": {
        "en": "ID token vs. access token: who the recipient is (aud), who may read and check it; never send the ID token to the API.",
        "de": "ID-Token vs. Access Token: wer der Empfänger ist (aud), wer es lesen und prüfen darf; nie das ID-Token an die API."
      }
    },
    {
      "id": "L5",
      "text": {
        "en": "Token validation in the API: signature via JWKS and kid, iss, aud, exp/nbf; authorization via roles (app role) vs. scp; \"assignment required\" (option assignment, user Leo).",
        "de": "Token-Validierung in der API: Signatur über JWKS und kid, iss, aud, exp/nbf; Autorisierung über roles (App-Rolle) vs. scp; \"Zuweisung erforderlich\" (Option assignment, Benutzer Leo)."
      }
    },
    {
      "id": "L6",
      "text": {
        "en": "Current practice: exact redirect URIs, no implicit grant and no ROPC, tokens in the SPA (storage, XSS risk), the path to a BFF.",
        "de": "Heutige Praxis: exakte Redirect-URIs, kein Implicit Grant und kein ROPC, Tokens in der SPA (Speicherort, XSS-Risiko), der Weg zum BFF."
      }
    }
  ],
  "lessons": {
    "L1": {
      "title": {
        "en": "Code through the browser, tokens straight from Entra",
        "de": "Code über den Browser, Tokens direkt von Entra"
      },
      "core": {
        "en": "Everything that travels in the front channel (redirects, URLs) can end up in the browser history, in extensions and in logs, so only a one-time code goes that way. The code lives about a minute at Entra, works once and, thanks to PKCE, only for whoever holds the code_verifier. The tokens come back in the body of a direct HTTPS response (back channel) to exactly the party that redeemed the code. A SPA is a public client: anything its code can use, the user and every script on the page can read, so it cannot keep a client secret. Entra enforces this by refusing client secrets and certificates in token requests that carry an Origin header, i.e. from a browser.",
        "de": "Alles, was im Front Channel (Redirects, URLs) reist, kann im Browserverlauf, in Erweiterungen und in Logs landen, darum geht dort nur ein Einmal-Code. Der Code lebt bei Entra etwa eine Minute, funktioniert einmal und dank PKCE nur für den, der den code_verifier hat. Die Tokens kommen im Body einer direkten HTTPS-Antwort (Back Channel) genau zu dem zurück, der den Code eingelöst hat. Eine SPA ist ein Public Client: Alles, was ihr Code benutzen kann, kann auch die Person und jedes Script auf der Seite lesen, also kann sie kein Client Secret bewahren. Entra setzt das durch und lehnt Client Secrets und Zertifikate in Token-Requests mit Origin-Header ab, also aus einem Browser."
      },
      "pitfalls": [
        {
          "en": "\"The split exists because tokens are too long for a URL\": the old implicit grant put tokens in the URL without trouble; the problem is exposure, not size.",
          "de": "\"Die Aufteilung gibt es, weil Tokens zu lang für eine URL sind\": Der alte Implicit Grant schickte Tokens problemlos in der URL; das Problem ist die Sichtbarkeit, nicht die Grösse."
        },
        {
          "en": "\"A secret in the SPA adds security if it is rotated or loaded at runtime\": whatever reaches the browser is readable by anyone, and PKCE works without client authentication.",
          "de": "\"Ein Secret in der SPA bringt Sicherheit, wenn man es rotiert oder zur Laufzeit lädt\": Was im Browser ankommt, kann jeder lesen, und PKCE funktioniert ohne Client-Authentisierung."
        }
      ],
      "takeaway": {
        "en": "The front channel carries only a short-lived, single-use code bound by PKCE; the tokens come over the back channel, and a SPA has no secret because nothing in a browser stays secret.",
        "de": "Der Front Channel trägt nur einen kurzlebigen, einmaligen, per PKCE gebundenen Code; die Tokens kommen über den Back Channel, und eine SPA hat kein Secret, weil im Browser nichts geheim bleibt."
      },
      "deep": {
        "en": "1. In step 4 the SPA sends the browser to Entra's /authorize with client_id, redirect_uri, scope, state, nonce and code_challenge; nothing secret is in this URL. 2. In step 8 Entra redirects the browser back to the SPA with a code in the URL; an extension could copy it from the address bar. 3. In step 9 the SPA posts code and code_verifier to the token endpoint, with an Origin header and without any secret. 4. In step 11 the tokens arrive in the response body, only for the SPA. 5. A copied code is useless: it expires within about a minute, works once and needs the verifier, which never travelled in the front channel.",
        "de": "1. In Schritt 4 schickt die SPA den Browser mit client_id, redirect_uri, scope, state, nonce und code_challenge zu /authorize bei Entra; nichts Geheimes steht in dieser URL. 2. In Schritt 8 leitet Entra den Browser mit einem Code in der URL zur SPA zurück; eine Erweiterung könnte ihn aus der Adresszeile kopieren. 3. In Schritt 9 schickt die SPA Code und code_verifier an den Token-Endpunkt, mit Origin-Header und ohne Secret. 4. In Schritt 11 kommen die Tokens im Body der Antwort an, nur für die SPA. 5. Ein kopierter Code nützt nichts: Er läuft nach etwa einer Minute ab, funktioniert einmal und braucht den Verifier, der nie im Front Channel reiste."
      },
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 4
        }
      ],
      "source": "RFC 6749 §1.3.1, §2.1, §4.1; RFC 7636 §1; RFC 9700 §2.1.2; MS Learn: Auth code flow"
    },
    "L2": {
      "title": {
        "en": "PKCE binds redeeming the code to whoever started the sign-in",
        "de": "PKCE bindet das Einlösen des Codes an den Starter der Anmeldung"
      },
      "core": {
        "en": "Before the redirect the SPA creates a random code_verifier and sends only its hash, code_challenge = BASE64URL(SHA-256(verifier)) with method S256; Entra stores it with the code. At redemption the SPA reveals the verifier, Entra hashes it and compares; a mismatch gives invalid_grant (at Entra AADSTS501481). Someone who intercepted the code never saw the verifier and cannot reverse the hash. PKCE is neither encryption (the code stays an unchanged, opaque string) nor client authentication (any app can start its own flow with its own verifier; the access token still shows azpacr 0). Separately, a code is single-use: a second redemption is refused (AADSTS54005), and RFC 6749 says the server should revoke tokens already issued from it where possible.",
        "de": "Vor dem Redirect erzeugt die SPA einen zufälligen code_verifier und schickt nur dessen Hash, code_challenge = BASE64URL(SHA-256(verifier)) mit der Methode S256; Entra speichert ihn zum Code. Beim Einlösen legt die SPA den Verifier offen, Entra hasht ihn und vergleicht; passt er nicht, folgt invalid_grant (bei Entra AADSTS501481). Wer den Code abgefangen hat, hat den Verifier nie gesehen und kann den Hash nicht zurückrechnen. PKCE ist weder Verschlüsselung (der Code bleibt eine unveränderte, undurchsichtige Zeichenkette) noch Client-Authentisierung (jede App kann einen eigenen Ablauf mit eigenem Verifier starten; das Access Token zeigt weiterhin azpacr 0). Unabhängig davon ist ein Code einmalig: Ein zweites Einlösen wird abgelehnt (AADSTS54005), und nach RFC 6749 soll der Server die daraus bereits ausgestellten Tokens, wo möglich, widerrufen."
      },
      "pitfalls": [
        {
          "en": "\"PKCE encrypts the code\" or \"binds it to the IP address\": the protection is only the hash comparison at the token endpoint.",
          "de": "\"PKCE verschlüsselt den Code\" oder \"bindet ihn an die IP-Adresse\": Der Schutz ist allein der Hash-Vergleich am Token-Endpunkt."
        },
        {
          "en": "\"After PKCE the SPA counts as authenticated\" or \"the verifier goes along with the authorization request\": PKCE proves nothing about which app redeems, and the verifier must not travel before redemption.",
          "de": "\"Nach PKCE gilt die SPA als authentisiert\" oder \"der Verifier geht mit der Autorisierungsanfrage mit\": PKCE sagt nichts darüber, welche App einlöst, und der Verifier darf vor dem Einlösen nicht reisen."
        }
      ],
      "takeaway": {
        "en": "PKCE sends the hash first and the secret only at redemption, so only the starter of the flow can redeem its code; with plain the challenge is the verifier, so S256 is the method to use.",
        "de": "PKCE schickt zuerst den Hash und das Geheimnis erst beim Einlösen, darum kann nur der Starter des Ablaufs seinen Code einlösen; bei plain ist die Challenge der Verifier, darum gehört S256 verwendet."
      },
      "deep": {
        "en": "With the option \"Someone steals the code\": 1. Step 3: the SPA creates the verifier and keeps it in sessionStorage. 2. Step 4: only the challenge (S256) goes to Entra. 3. A malicious extension copies the code from the address bar and posts it to the token endpoint with correct client_id and redirect_uri, but with a guessed verifier. 4. Entra hashes the guess, it does not match the stored challenge, and Entra answers 400 invalid_grant. 5. The SPA redeems with its real verifier and gets tokens. Diagnosis tip: \"verifier does not match\" (AADSTS501481) and \"code already redeemed\" (AADSTS54005, for example a callback that runs twice) are different errors with different fixes.",
        "de": "Mit der Option \"Jemand stiehlt den Code\": 1. Schritt 3: Die SPA erzeugt den Verifier und behält ihn im sessionStorage. 2. Schritt 4: Nur die Challenge (S256) geht zu Entra. 3. Eine bösartige Erweiterung kopiert den Code aus der Adresszeile und schickt ihn mit richtiger client_id und redirect_uri, aber geratenem Verifier an den Token-Endpunkt. 4. Entra hasht die Vermutung, sie passt nicht zur gespeicherten Challenge, und Entra antwortet mit 400 invalid_grant. 5. Die SPA löst mit ihrem echten Verifier ein und erhält Tokens. Tipp zur Diagnose: \"Verifier passt nicht\" (AADSTS501481) und \"Code bereits eingelöst\" (AADSTS54005, etwa bei einem Callback, der zweimal läuft) sind verschiedene Fehler mit verschiedenen Lösungen."
      },
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 8,
          "opts": {
            "attack": "on"
          }
        },
        {
          "flow": "auth-code-pkce",
          "step": 3
        }
      ],
      "source": "RFC 7636 §4.1–4.6, §7.2; RFC 6749 §4.1.2, §5.2; RFC 9700 §2.1.1; MS Learn: Error codes"
    },
    "L3": {
      "title": {
        "en": "Three random values, three different bindings",
        "de": "Drei Zufallswerte, drei verschiedene Bindungen"
      },
      "core": {
        "en": "state comes back unchanged next to the code, and the SPA compares it with its stored value, so it only accepts responses to requests it started itself (CSRF protection). nonce comes back inside the signed ID token and ties that token to this sign-in, so an old ID token cannot be replayed; it never appears in the access token. The code_verifier is checked by Entra at the token endpoint, not by the SPA, and ensures only the starter can redeem the code. Who checks decides what each value can stop: an attacker with a stolen code skips the SPA's callback and posts the code straight to the token endpoint, where only PKCE stops him. Substitution works only one way: RFC 9700 lets a client rely on PKCE (or the OIDC nonce) for CSRF protection, but state can never replace PKCE.",
        "de": "state kommt neben dem Code unverändert zurück, und die SPA vergleicht ihn mit dem gespeicherten Wert; so nimmt sie nur Antworten auf Anfragen an, die sie selbst gestartet hat (CSRF-Schutz). nonce kommt im signierten ID-Token zurück und bindet dieses Token an diese Anmeldung, ein altes ID-Token lässt sich also nicht wiederverwenden; im Access Token erscheint sie nie. Den code_verifier prüft Entra am Token-Endpunkt, nicht die SPA; er stellt sicher, dass nur der Starter den Code einlösen kann. Wer prüft, entscheidet, was ein Wert verhindern kann: Ein Angreifer mit gestohlenem Code umgeht den Callback der SPA und schickt den Code direkt an den Token-Endpunkt, wo ihn nur PKCE stoppt. Ersetzen geht nur in eine Richtung: Nach RFC 9700 darf sich ein Client für den CSRF-Schutz auf PKCE (oder die OIDC-nonce) verlassen, aber state kann PKCE nie ersetzen."
      },
      "pitfalls": [
        {
          "en": "Swapping state and nonce: state is not in the ID token, and nonce is not returned next to the code.",
          "de": "state und nonce vertauschen: state steht nicht im ID-Token, und nonce kommt nicht neben dem Code zurück."
        },
        {
          "en": "\"A strict state check makes PKCE unnecessary\": state is only checked in the SPA's own callback, which an attacker redeeming a stolen code never passes.",
          "de": "\"Eine strenge state-Prüfung macht PKCE überflüssig\": state prüft nur der eigene Callback der SPA, und an dem kommt ein Angreifer, der einen gestohlenen Code einlöst, gar nie vorbei."
        }
      ],
      "takeaway": {
        "en": "state binds the response to my request, nonce binds the ID token to my sign-in, the verifier binds the redemption to me; only the last one is checked where a stolen code is redeemed.",
        "de": "state bindet die Antwort an meine Anfrage, nonce bindet das ID-Token an meine Anmeldung, der Verifier bindet das Einlösen an mich; nur Letzteren prüft man dort, wo ein gestohlener Code eingelöst wird."
      },
      "deep": {
        "en": "1. Step 3: the SPA creates state, nonce and the code_verifier and keeps them. 2. Step 8: the code comes back with state (in fragment mode simply after the #); the SPA compares state and drops any response it did not ask for. 3. Steps 9–10: Entra compares the hash of the verifier with the challenge; the SPA never compares the verifier itself. 4. Step 12: the SPA finds its nonce inside the ID token and so knows this token belongs to this sign-in. 5. With the attack option the attacker never touches steps 8 or 12 of the SPA; he goes straight to the token endpoint, which is why only step 10 stops him.",
        "de": "1. Schritt 3: Die SPA erzeugt state, nonce und code_verifier und behält sie. 2. Schritt 8: Der Code kommt mit state zurück (im Fragment-Modus einfach nach dem #); die SPA vergleicht state und verwirft jede Antwort, die sie nicht verlangt hat. 3. Schritte 9–10: Entra vergleicht den Hash des Verifiers mit der Challenge; die SPA vergleicht den Verifier nie selbst. 4. Schritt 12: Die SPA findet ihre nonce im ID-Token und weiss so, dass dieses Token zu dieser Anmeldung gehört. 5. Mit der Angriffsoption berührt der Angreifer die Schritte 8 und 12 der SPA nie; er geht direkt zum Token-Endpunkt, darum stoppt ihn nur Schritt 10."
      },
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 3
        },
        {
          "flow": "auth-code-pkce",
          "step": 8,
          "opts": {
            "attack": "on"
          }
        }
      ],
      "source": "RFC 6749 §4.1.2, §10.12; OIDC Core §3.1.2.1, §3.1.3.7; RFC 7636 §1, §4.6; RFC 9700 §2.1, §2.1.1, §4.5"
    },
    "L4": {
      "title": {
        "en": "aud says whose token it is",
        "de": "aud sagt, wessen Token es ist"
      },
      "core": {
        "en": "The aud claim names the recipient of a token, and only the recipient reads and checks it. The ID token is addressed to the app the user signed in to, here the SPA (aud = SPA's client ID); it tells the SPA who signed in and carries the SPA's nonce. The access token is addressed to the API (aud = API's client ID); for the SPA it is an opaque string whose format is not guaranteed and may even be encrypted, so the SPA neither validates nor parses it. An API that receives an ID token must reject it with 401 invalid_token because the audience is wrong, before any authorization decision; a valid signature and the right tenant are not enough.",
        "de": "Der Claim aud nennt den Empfänger eines Tokens, und nur der Empfänger liest und prüft es. Das ID-Token ist an die App adressiert, bei der sich die Person angemeldet hat, hier die SPA (aud = Client-ID der SPA); es sagt der SPA, wer sich angemeldet hat, und trägt die nonce der SPA. Das Access Token ist an die API adressiert (aud = Client-ID der API); für die SPA ist es eine undurchsichtige Zeichenkette, deren Format nicht garantiert ist und die sogar verschlüsselt sein kann, darum prüft und zerlegt die SPA es nicht. Eine API, die ein ID-Token erhält, muss es mit 401 invalid_token ablehnen, weil der Empfänger falsch ist, noch vor jedem Berechtigungsentscheid; gültige Signatur und richtiger Tenant reichen nicht."
      },
      "pitfalls": [
        {
          "en": "\"Signed by Entra and from our tenant, so the API can accept it\": without the aud check any token issued for any app in the tenant would open the API.",
          "de": "\"Von Entra signiert und aus unserem Tenant, also darf die API es annehmen\": Ohne aud-Prüfung würde jedes Token, das für irgendeine App im Tenant ausgestellt wurde, die API öffnen."
        },
        {
          "en": "\"The SPA can read roles from the access token (or the ID token) to decide what to show\": the access token's content belongs to the API, and roles in an ID token are app roles of the SPA, not of the API.",
          "de": "\"Die SPA kann roles aus dem Access Token (oder dem ID-Token) lesen, um zu entscheiden, was sie anzeigt\": Der Inhalt des Access Tokens gehört der API, und roles im ID-Token sind App-Rollen der SPA, nicht der API."
        }
      ],
      "takeaway": {
        "en": "The ID token is for the client, the access token is for the API; each is read only by the party named in aud, and the API never accepts an ID token.",
        "de": "Das ID-Token ist für den Client, das Access Token für die API; jedes liest nur die Partei, die im aud steht, und die API nimmt nie ein ID-Token an."
      },
      "deep": {
        "en": "1. Step 11: Entra returns an ID token with aud = c1a5… (the SPA) and an access token with aud = a9e3… (the API). 2. Step 12: the SPA reads the ID token, compares its nonce with the one it sent, and greets Mia. 3. Someone copies the ID token and sends it as a bearer token to the API: the API sees aud = c1a5…, not its own ID, and answers 401 invalid_token; the nonce and the missing scp are further hints that it is an ID token. 4. The SPA wants to show the Approve button only to approvers: instead of decoding the access token, it asks the API, for example through an endpoint that returns Mia's permissions. 5. Hiding the button is only convenience; the API checks the role on every call.",
        "de": "1. Schritt 11: Entra gibt ein ID-Token mit aud = c1a5… (die SPA) und ein Access Token mit aud = a9e3… (die API) zurück. 2. Schritt 12: Die SPA liest das ID-Token, vergleicht seine nonce mit der gesendeten und begrüsst Mia. 3. Jemand kopiert das ID-Token und schickt es als Bearer Token an die API: Die API sieht aud = c1a5…, nicht ihre eigene ID, und antwortet mit 401 invalid_token; die nonce und das fehlende scp deuten zusätzlich auf ein ID-Token hin. 4. Die SPA will die Schaltfläche \"Genehmigen\" nur Approvern zeigen: Statt das Access Token zu decodieren, fragt sie die API, etwa über einen Endpunkt, der Mias Berechtigungen liefert. 5. Die Schaltfläche auszublenden ist nur Komfort; die API prüft die Rolle bei jedem Aufruf."
      },
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 11
        }
      ],
      "source": "OIDC Core §2; RFC 6750 §3.1; MS Learn: ID tokens; MS Learn: Access tokens; MS Learn: App roles"
    },
    "L5": {
      "title": {
        "en": "First validate, then authorize, then identify by oid + tid",
        "de": "Erst prüfen, dann autorisieren, dann über oid + tid erkennen"
      },
      "core": {
        "en": "The API takes the token from the Authorization header, reads kid (and alg) from the token header, finds the matching public key in its cached JWKS (fetching it again only for an unknown kid), and validates the signature together with iss, aud, exp and nbf; the order of those checks does not matter, but all must pass before any claim is used. Only then does it authorize: scp says what the client may do on the user's behalf (delegated permission), roles says what the user may do in the API (app role, for example via a group). A token that fails validation gets 401; a valid token without the required permission gets 403. To identify the person across apps the API uses oid plus tid, because Entra issues sub pairwise per application. \"Assignment required\" decides whether Entra stops unassigned users at sign-in (AADSTS50105) or lets them in with a token that lacks roles.",
        "de": "Die API nimmt das Token aus dem Authorization-Header, liest kid (und alg) aus dem Token-Header, sucht den passenden öffentlichen Schlüssel in ihrer zwischengespeicherten JWKS (die sie nur bei unbekanntem kid neu holt) und prüft die Signatur samt iss, aud, exp und nbf; die Reihenfolge dieser Prüfungen spielt keine Rolle, aber alle müssen bestanden sein, bevor ein Claim verwendet wird. Erst dann autorisiert sie: scp sagt, was der Client im Namen der Person tun darf (delegierte Berechtigung), roles sagt, was die Person in der API darf (App-Rolle, etwa über eine Gruppe). Ein Token, das die Prüfung nicht besteht, erhält 401; ein gültiges Token ohne nötige Berechtigung erhält 403. Um die Person über Apps hinweg zu erkennen, verwendet die API oid plus tid, weil Entra sub pro Anwendung paarweise ausstellt. \"Zuweisung erforderlich\" entscheidet, ob Entra nicht zugewiesene Personen schon bei der Anmeldung stoppt (AADSTS50105) oder sie mit einem Token ohne roles hereinlässt."
      },
      "pitfalls": [
        {
          "en": "\"scp Expenses.ReadWrite means the user may read and write\" or \"a token without roles is invalid (401)\": scp is the app's delegated permission, and a valid token without the role is a 403 case.",
          "de": "\"scp Expenses.ReadWrite heisst, die Person darf lesen und schreiben\" oder \"ein Token ohne roles ist ungültig (401)\": scp ist die delegierte Berechtigung der App, und ein gültiges Token ohne Rolle ist ein Fall für 403."
        },
        {
          "en": "\"sub is the user's key everywhere\": sub differs per app, preferred_username can change, sid names a session; only oid + tid is the same across apps.",
          "de": "\"sub ist überall der Schlüssel der Person\": sub unterscheidet sich pro App, preferred_username kann sich ändern, sid bezeichnet eine Sitzung; nur oid + tid ist über Apps hinweg gleich."
        }
      ],
      "takeaway": {
        "en": "Key by kid, then signature, iss, aud, exp and nbf, and only then scp and roles; 401 means \"this token is not valid for me\", 403 means \"I know who you are, and you may not\".",
        "de": "Schlüssel über kid, dann Signatur, iss, aud, exp und nbf, und erst dann scp und roles; 401 heisst \"dieses Token gilt für mich nicht\", 403 heisst \"ich weiss, wer du bist, und du darfst nicht\"."
      },
      "deep": {
        "en": "Leo, who is not in sg-expenses-approvers: 1. Assignment off: Entra checks only who Leo is and issues tokens (step 7). 2. Step 16: the API validates his access token, and it is fine (signature, iss, aud, exp). 3. Step 17: scp contains Expenses.ReadWrite, but roles is missing, so the API answers 403. 4. With assignment on: Entra stops Leo at step 7 with AADSTS50105, and the SPA never receives a code. 5. For Mia, the API stores her data under oid + tid, because the sub in her access token differs from the sub in her ID token.",
        "de": "Leo, der nicht in sg-expenses-approvers ist: 1. Zuweisung aus: Entra prüft nur, wer Leo ist, und stellt Tokens aus (Schritt 7). 2. Schritt 16: Die API prüft sein Access Token, und es ist in Ordnung (Signatur, iss, aud, exp). 3. Schritt 17: scp enthält Expenses.ReadWrite, aber roles fehlt, also antwortet die API mit 403. 4. Mit eingeschalteter Zuweisung: Entra stoppt Leo in Schritt 7 mit AADSTS50105, und die SPA erhält nie einen Code. 5. Für Mia speichert die API die Daten unter oid + tid, weil sich der sub in ihrem Access Token vom sub in ihrem ID-Token unterscheidet."
      },
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 13
        },
        {
          "flow": "auth-code-pkce",
          "step": 7,
          "opts": {
            "user": "leo"
          }
        },
        {
          "flow": "auth-code-pkce",
          "step": 7,
          "opts": {
            "user": "leo",
            "assignment": "on"
          }
        }
      ],
      "source": "RFC 6750 §2.1, §3.1; RFC 7515 §5.2; RFC 7519 §7.2; MS Learn: Access tokens; MS Learn: Access token claims, ID token claims; MS Learn: App roles; MS Learn: Restrict app to a set of users"
    },
    "L6": {
      "title": {
        "en": "Auth code + PKCE, exact redirect URIs, and what XSS can still do",
        "de": "Auth Code + PKCE, exakte Redirect-URIs und was XSS trotzdem kann"
      },
      "core": {
        "en": "The implicit grant returns tokens in the URL, where they leak and cannot be bound to the client; RFC 9700 says clients should not use it, and OAuth 2.1 drops it. ROPC lets the app see the password and breaks MFA and SSO; RFC 9700 says it must not be used. Today a SPA uses authorization code with PKCE and registers every redirect URI exactly, because with a wildcard any matching host or path, such as a forgotten subdomain or an open redirect, can receive codes or tokens. In the SPA itself the tokens are exposed to XSS: injected script runs with the SPA's rights, reads localStorage and sessionStorage alike, and even with tokens held only in memory it can call the API in the user's name while the page is open. A BFF keeps tokens off the browser, but XSS can still send requests through it, so XSS prevention (CSP, careful dependencies) stays essential.",
        "de": "Der Implicit Grant liefert Tokens in der URL, wo sie durchsickern und nicht an den Client gebunden werden können; RFC 9700 sagt, Clients sollen ihn nicht verwenden, und OAuth 2.1 streicht ihn. Bei ROPC sieht die App das Passwort, MFA und SSO funktionieren nicht; RFC 9700 sagt, er darf nicht verwendet werden. Heute verwendet eine SPA Authorization Code mit PKCE und registriert jede Redirect-URI exakt, weil mit einem Platzhalter jeder passende Host oder Pfad, etwa eine vergessene Subdomain oder eine offene Weiterleitung, Codes oder Tokens empfangen kann. In der SPA selbst sind die Tokens XSS ausgesetzt: Eingeschleustes Script läuft mit den Rechten der SPA, liest localStorage und sessionStorage gleichermassen und kann auch bei Tokens nur im Arbeitsspeicher die API im Namen der Person aufrufen, solange die Seite offen ist. Ein BFF hält die Tokens aus dem Browser fern, aber XSS kann weiterhin Anfragen darüber schicken; XSS-Vorbeugung (CSP, sorgfältige Abhängigkeiten) bleibt darum zentral."
      },
      "pitfalls": [
        {
          "en": "\"state, nonce or https make the implicit grant and a wildcard redirect safe\": they do not keep tokens out of the URL, and https does not stop an attacker-controlled matching host.",
          "de": "\"state, nonce oder https machen den Implicit Grant und eine Redirect-URI mit Platzhalter sicher\": Sie halten Tokens nicht aus der URL heraus, und https hindert einen passenden Host unter Kontrolle eines Angreifers nicht."
        },
        {
          "en": "\"sessionStorage instead of localStorage, or PKCE, protects tokens from XSS\": both storages belong to the page's origin, and access and refresh tokens are bearer tokens that work without the verifier.",
          "de": "\"sessionStorage statt localStorage oder PKCE schützt die Tokens vor XSS\": Beide Speicher gehören zum Origin der Seite, und Access und Refresh Tokens sind Bearer Tokens, die ohne Verifier funktionieren."
        }
      ],
      "takeaway": {
        "en": "Auth code with PKCE and exact redirect URIs, no implicit and no ROPC; and in a browser the storage location changes how long tokens survive, not who on the page can reach them, which is why the BFF exists.",
        "de": "Auth Code mit PKCE und exakten Redirect-URIs, kein Implicit und kein ROPC; und im Browser ändert der Speicherort, wie lange Tokens überleben, nicht, wer auf der Seite an sie herankommt, darum gibt es das BFF."
      },
      "deep": {
        "en": "A review of an older Example Corp SPA: 1. Finding: response_type=id_token token (implicit) and the redirect pattern https://*.example.com/*. 2. Fix: switch to authorization code + PKCE (step 4 then carries code_challenge, step 11 returns the tokens in the body). 3. Register each redirect URI exactly, without wildcards. 4. Next risk: an XSS hole; with MSAL's cache in sessionStorage the script can copy access and refresh token (step 3 shows what the SPA keeps there). 5. Moving to a BFF removes the tokens from the browser; the remaining risk is that the script acts through the session while the page is open.",
        "de": "Review einer älteren SPA von Example Corp: 1. Befund: response_type=id_token token (Implicit) und das Redirect-Muster https://*.example.com/*. 2. Massnahme: auf Authorization Code + PKCE umstellen (Schritt 4 trägt dann code_challenge, Schritt 11 liefert die Tokens im Body). 3. Jede Redirect-URI exakt registrieren, ohne Platzhalter. 4. Nächstes Risiko: eine XSS-Lücke; mit dem Cache von MSAL im sessionStorage kann das Script Access und Refresh Token kopieren (Schritt 3 zeigt, was die SPA dort ablegt). 5. Der Wechsel zum BFF entfernt die Tokens aus dem Browser; als Risiko bleibt, dass das Script über die Sitzung handelt, solange die Seite offen ist."
      },
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 3
        },
        {
          "flow": "bff",
          "step": 13
        },
        {
          "overview": true
        }
      ],
      "source": "RFC 9700 §2.1, §2.1.2, §2.4; OAuth 2.1 Draft; RFC 10017 §5.1, §6.1.4; RFC 6750 §1.2"
    }
  },
  "questions": [
    {
      "id": "PKCE-01",
      "objective": "L1",
      "type": "single",
      "kind": "reasoning",
      "prompt": {
        "en": "In this flow Entra sends only a one-time code back through the browser, and the SPA then fetches the tokens with a separate POST to the token endpoint. Why this split?",
        "de": "In diesem Ablauf schickt Entra nur einen Einmal-Code über den Browser zurück, und die SPA holt die Tokens danach mit einem separaten POST am Token-Endpunkt. Warum diese Aufteilung?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Tokens are too long to fit reliably into a redirect URL, so OAuth sends a short code first and the tokens later in a POST response body.",
            "de": "Tokens sind zu lang für eine zuverlässige Redirect-URL, darum schickt OAuth zuerst einen kurzen Code und die Tokens später im Body einer POST-Antwort."
          },
          "whyNot": {
            "en": "Size is not the reason: the old implicit grant put tokens in the URL without trouble; the problem was exposure, not length.",
            "de": "Die Grösse ist nicht der Grund: Der alte Implicit Grant schickte Tokens problemlos in der URL; das Problem war die Sichtbarkeit, nicht die Länge."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "Only at the token endpoint can the SPA authenticate with its client secret; a browser redirect has no safe way to carry that secret.",
            "de": "Nur am Token-Endpunkt kann sich die SPA mit ihrem Client Secret ausweisen; ein Browser-Redirect kann dieses Secret nicht sicher transportieren."
          },
          "whyNot": {
            "en": "A SPA has no client secret at all; it is a public client and redeems the code with the PKCE verifier only.",
            "de": "Eine SPA hat gar kein Client Secret; sie ist ein Public Client und löst den Code nur mit dem PKCE-Verifier ein."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "URLs leak (history, extensions, logs); a leaked code is short-lived, single-use and needs the verifier; tokens come back directly.",
            "de": "URLs sickern durch (Verlauf, Erweiterungen, Logs); ein solcher Code ist kurzlebig, einmalig und braucht den Verifier; Tokens kommen direkt zurück."
          },
          "correct": true
        },
        {
          "key": "D",
          "text": {
            "en": "Entra encrypts the code for the SPA, so it is safe in the URL, whereas the tokens are only signed and must therefore avoid the browser.",
            "de": "Entra verschlüsselt den Code für die SPA, darum ist er in der URL sicher, während die Tokens nur signiert sind und deshalb den Browser meiden müssen."
          },
          "whyNot": {
            "en": "The code is not encrypted for the SPA; it is opaque, and its protection comes from short lifetime, single use and PKCE.",
            "de": "Der Code ist nicht für die SPA verschlüsselt; er ist undurchsichtig, und sein Schutz kommt von kurzer Laufzeit, Einmaligkeit und PKCE."
          }
        }
      ],
      "explanation": {
        "en": "The front channel (redirects, URLs) is visible to the browser history, extensions and logs, so nothing valuable may travel there. The code is a voucher that lives about a minute at Entra, works once and, thanks to PKCE, only for whoever holds the code_verifier. The tokens come back in the body of a direct HTTPS response (back channel) to exactly the party that redeemed the code.",
        "de": "Der Front Channel (Redirects, URLs) ist für Verlauf, Erweiterungen und Logs sichtbar, darum darf dort nichts Wertvolles reisen. Der Code ist ein Gutschein, der bei Entra etwa eine Minute lebt, einmal funktioniert und dank PKCE nur für den, der den code_verifier hat. Die Tokens kommen im Body einer direkten HTTPS-Antwort (Back Channel) genau zu dem zurück, der den Code eingelöst hat."
      },
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 4
        }
      ],
      "source": "RFC 6749 §1.3.1, §4.1; RFC 9700 §2.1.2; MS Learn: Auth code flow"
    },
    {
      "id": "PKCE-02",
      "objective": "L1",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "A developer wants \"extra security\" for Example Expenses: they create a client secret on the SPA's app registration, inject it into the JavaScript bundle at build time and send it as client_secret in the token request (step 9). How do you assess this?",
        "de": "Ein Entwickler will \"zusätzliche Sicherheit\" für Example Expenses: Er erstellt in der App-Registrierung der SPA ein Client Secret, baut es beim Build ins JavaScript-Bundle ein und schickt es im Token-Request (Schritt 9) als client_secret mit. Wie beurteilst du das?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Acceptable if the secret is rotated every 24 hours, in step with the SPA's refresh tokens, so that a leaked copy soon stops working.",
            "de": "Vertretbar, wenn das Secret alle 24 Stunden rotiert wird, im Takt mit den Refresh Tokens der SPA, damit eine durchgesickerte Kopie bald nicht mehr gilt."
          },
          "whyNot": {
            "en": "Rotation does not help: each new secret is just as readable as the old one the moment it ships to the browser.",
            "de": "Rotation hilft nicht: Jedes neue Secret ist genauso lesbar wie das alte, sobald es im Browser landet."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "Wrong: anyone can read the bundle, so it is no secret, and Entra refuses client credentials in token requests that carry an Origin header.",
            "de": "Falsch: Jeder kann das Bundle lesen, also ist es kein Geheimnis, und Entra lehnt Client-Credentials in Token-Requests mit Origin-Header ab."
          },
          "correct": true
        },
        {
          "key": "C",
          "text": {
            "en": "Acceptable if the SPA loads the secret at runtime from its own server instead of bundling it, so it never appears in the source.",
            "de": "Vertretbar, wenn die SPA das Secret zur Laufzeit von ihrem eigenen Server lädt, statt es einzubauen, damit es nie im Quellcode steht."
          },
          "whyNot": {
            "en": "Whatever the SPA loads at runtime ends up in the browser too; it is only one network request away from anyone.",
            "de": "Was die SPA zur Laufzeit lädt, landet ebenfalls im Browser; es ist für jeden nur eine Netzwerkanfrage entfernt."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "Necessary: without client authentication Entra cannot run the PKCE check, because it does not know which app sent the verifier to the token endpoint.",
            "de": "Nötig: Ohne Client-Authentisierung kann Entra die PKCE-Prüfung nicht durchführen, weil es nicht weiss, welche App den Verifier an den Token-Endpunkt geschickt hat."
          },
          "whyNot": {
            "en": "PKCE works without client authentication; that is exactly why it was designed for public clients (RFC 7636).",
            "de": "PKCE funktioniert ohne Client-Authentisierung; genau dafür wurde es für Public Clients entworfen (RFC 7636)."
          }
        }
      ],
      "explanation": {
        "en": "A SPA is a public client: its code runs in the user's browser, so anything it can use, the user and any script in the page can read. A \"secret\" there proves nothing. Entra enforces this: it refuses client secrets and certificates in requests that carry an Origin header, i.e. from a browser. PKCE binds the code to the instance that started the sign-in; that is all a public client can get.",
        "de": "Eine SPA ist ein Public Client: Ihr Code läuft im Browser der Person, also kann alles, was sie benutzt, auch die Person und jedes Script auf der Seite lesen. Ein \"Geheimnis\" dort beweist nichts. Entra setzt das durch: Es lehnt Client Secrets und Zertifikate in Anfragen mit Origin-Header ab, also aus einem Browser. PKCE bindet den Code an die Instanz, die die Anmeldung gestartet hat; mehr kann ein Public Client nicht haben."
      },
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 9
        }
      ],
      "source": "RFC 6749 §2.1; RFC 7636 §1; MS Learn: Auth code flow"
    },
    {
      "id": "PKCE-03",
      "objective": "L2",
      "type": "single",
      "kind": "read",
      "prompt": {
        "en": "With the option \"Someone steals the code\", the attacker sends this request. The code is genuine and unused, client_id and redirect_uri are correct. Why does Entra answer 400 invalid_grant?",
        "de": "Mit der Option \"Jemand stiehlt den Code\" schickt der Angreifer diese Anfrage. Der Code ist echt und unbenutzt, client_id und redirect_uri stimmen. Warum antwortet Entra mit 400 invalid_grant?"
      },
      "code": [
        {
          "lang": "http",
          "text": "POST /8f2c6d1e-…/oauth2/v2.0/token\nHost: login.microsoftonline.com\nContent-Type: application/x-www-form-urlencoded\nOrigin: https://expenses.example.com\n\nclient_id=c1a5e7d2-93b4-4f61-8a0e-5d2c7b9f3e14\n&grant_type=authorization_code\n&code=1.AXkAHm0sj3pLD06cPSpbfh9sk…\n&redirect_uri=https%3A%2F%2Fexpenses.example.com%2Fauth%2Fcallback\n&code_verifier=q7Lm2TzX9vKd4RbW8nYc1HsF6jP0aEoU"
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "The request carries no client_secret, and Entra only redeems authorization codes for clients that authenticate themselves.",
            "de": "Die Anfrage enthält kein client_secret, und Entra löst Authorization Codes nur für Clients ein, die sich selbst ausweisen."
          },
          "whyNot": {
            "en": "The genuine SPA sends no client_secret either; a public client is never authenticated, PKCE replaces that missing proof for this one code.",
            "de": "Auch die echte SPA schickt kein client_secret; ein Public Client weist sich nie aus, PKCE ersetzt diesen fehlenden Nachweis für genau diesen Code."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "The code is encrypted with a key only the SPA holds, so the attacker's request cannot be decrypted by Entra.",
            "de": "Der Code ist mit einem Schlüssel verschlüsselt, den nur die SPA hat, darum kann Entra die Anfrage des Angreifers nicht entschlüsseln."
          },
          "whyNot": {
            "en": "PKCE does not encrypt anything; the code is opaque, and the protection is the hash comparison.",
            "de": "PKCE verschlüsselt nichts; der Code ist undurchsichtig, und der Schutz ist der Hash-Vergleich."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "The request comes from a different IP address than the sign-in, and Entra binds every code to that address.",
            "de": "Die Anfrage kommt von einer anderen IP-Adresse als die Anmeldung, und Entra bindet jeden Code an diese Adresse."
          },
          "whyNot": {
            "en": "Codes are not bound to IP addresses; the binding is to the verifier.",
            "de": "Codes sind nicht an IP-Adressen gebunden; die Bindung geht an den Verifier."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "BASE64URL(SHA-256(code_verifier)) does not equal the code_challenge Entra stored with the authorization request.",
            "de": "BASE64URL(SHA-256(code_verifier)) ergibt nicht die code_challenge, die Entra mit der Autorisierungsanfrage gespeichert hat."
          },
          "correct": true
        }
      ],
      "explanation": {
        "en": "At the start the SPA sent only the hash of its secret (code_challenge, method S256); Entra stored it with the code. At redemption Entra hashes the presented code_verifier and compares. The attacker saw the code in the front channel but never the verifier, and the hash cannot be reversed, so the check fails (at Entra AADSTS501481).",
        "de": "Zu Beginn schickte die SPA nur den Hash ihres Geheimnisses (code_challenge, Methode S256); Entra hat ihn zum Code gespeichert. Beim Einlösen hasht Entra den vorgelegten code_verifier und vergleicht. Der Angreifer hat den Code im Front Channel gesehen, den Verifier aber nie, und der Hash lässt sich nicht zurückrechnen, darum scheitert die Prüfung (bei Entra AADSTS501481)."
      },
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 9,
          "opts": {
            "attack": "on"
          }
        }
      ],
      "source": "RFC 7636 §4.1–4.6; MS Learn: Auth code flow"
    },
    {
      "id": "PKCE-04",
      "objective": "L2",
      "type": "multi",
      "kind": "contrast",
      "prompt": {
        "en": "Which statements about PKCE are correct? Select all that apply.",
        "de": "Welche Aussagen über PKCE stimmen? Wähle alle zutreffenden."
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "PKCE encrypts the authorization code so that only the SPA can read it.",
            "de": "PKCE verschlüsselt den Authorization Code, damit nur die SPA ihn lesen kann."
          },
          "whyNot": {
            "en": "PKCE uses a hash, not encryption; the code itself is unchanged and opaque.",
            "de": "PKCE verwendet einen Hash, keine Verschlüsselung; der Code selbst bleibt unverändert und undurchsichtig."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "PKCE lets Entra check that whoever redeems the code also started this authorization request.",
            "de": "PKCE lässt Entra prüfen, ob der Einlöser des Codes auch diese Autorisierungsanfrage gestartet hat."
          },
          "correct": true
        },
        {
          "key": "C",
          "text": {
            "en": "After a successful PKCE check the SPA counts as an authenticated client, which is why it needs no secret.",
            "de": "Nach einer erfolgreichen PKCE-Prüfung gilt die SPA als authentisierter Client, darum braucht sie kein Secret."
          },
          "whyNot": {
            "en": "PKCE is not client authentication: any app could start its own flow with its own verifier; azpacr stays 0 for the public client.",
            "de": "PKCE ist keine Client-Authentisierung: Jede App könnte einen eigenen Ablauf mit eigenem Verifier starten; azpacr bleibt beim Public Client 0."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "With method plain the challenge is the verifier, so anyone who saw the request and intercepts the code can redeem it.",
            "de": "Mit der Methode plain ist die Challenge der Verifier; wer die Anfrage sah und den Code abfängt, kann ihn also einlösen."
          },
          "correct": true
        },
        {
          "key": "E",
          "text": {
            "en": "The SPA sends the code_verifier along with the authorization request so that Entra can store it.",
            "de": "Die SPA schickt den code_verifier mit der Autorisierungsanfrage mit, damit Entra ihn speichern kann."
          },
          "whyNot": {
            "en": "The verifier must not travel before redemption; only its hash goes into the authorization request.",
            "de": "Der Verifier darf vor dem Einlösen nicht reisen; nur sein Hash geht in die Autorisierungsanfrage."
          }
        }
      ],
      "explanation": {
        "en": "PKCE binds the redemption of a code to the party that started the request: the challenge goes out first, the secret behind it only at redemption (B). With S256 the front channel only ever carries a hash; with plain the challenge is the verifier itself, so plain only helps if the authorization request cannot be observed (D, RFC 7636 §7.2). PKCE says nothing about which app is redeeming, so the access token still shows azpacr 0.",
        "de": "PKCE bindet das Einlösen eines Codes an den, der die Anfrage gestartet hat: Zuerst geht die Challenge hinaus, das Geheimnis dahinter erst beim Einlösen (B). Mit S256 trägt der Front Channel nur einen Hash; mit plain ist die Challenge der Verifier selbst, darum hilft plain nur, wenn die Autorisierungsanfrage nicht beobachtet werden kann (D, RFC 7636 §7.2). PKCE sagt nichts darüber, welche App einlöst, darum zeigt das Access Token weiterhin azpacr 0."
      },
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 3
        }
      ],
      "source": "RFC 7636 §4.2, §7.2; RFC 9700 §2.1.1"
    },
    {
      "id": "PKCE-05",
      "objective": "L3",
      "type": "single",
      "kind": "contrast",
      "prompt": {
        "en": "The SPA creates three random values in step 3. Which assignment of what each one binds is correct?",
        "de": "Die SPA erzeugt in Schritt 3 drei Zufallswerte. Welche Zuordnung, was jeder davon bindet, stimmt?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "state binds the ID token to this sign-in; nonce binds the authorization response to this browser's request; code_verifier binds the code redemption to its starter.",
            "de": "state bindet das ID-Token an diese Anmeldung; nonce bindet die Autorisierungsantwort an die Anfrage dieses Browsers; code_verifier bindet das Einlösen des Codes an dessen Starter."
          },
          "whyNot": {
            "en": "state and nonce are swapped: state is not inside the ID token, and nonce is not returned next to the code.",
            "de": "state und nonce sind vertauscht: state steht nicht im ID-Token, und nonce kommt nicht neben dem Code zurück."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "state binds the authorization response to this browser's request; nonce binds the ID token to this sign-in; code_verifier binds the code redemption to its starter.",
            "de": "state bindet die Autorisierungsantwort an die Anfrage dieses Browsers; nonce bindet das ID-Token an diese Anmeldung; code_verifier bindet das Einlösen des Codes an dessen Starter."
          },
          "correct": true
        },
        {
          "key": "C",
          "text": {
            "en": "state binds the code redemption to its starter; nonce binds the ID token to this sign-in; code_verifier binds the authorization response to this browser's request.",
            "de": "state bindet das Einlösen des Codes an dessen Starter; nonce bindet das ID-Token an diese Anmeldung; code_verifier bindet die Autorisierungsantwort an die Anfrage dieses Browsers."
          },
          "whyNot": {
            "en": "state and code_verifier are swapped: Entra never sees a state check, and the SPA never compares the verifier itself.",
            "de": "state und code_verifier sind vertauscht: Entra prüft state nicht, und die SPA vergleicht den Verifier nie selbst."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "state binds the authorization response to this browser's request; nonce binds the access token to the API; code_verifier binds the ID token to this sign-in.",
            "de": "state bindet die Autorisierungsantwort an die Anfrage dieses Browsers; nonce bindet das Access Token an die API; code_verifier bindet das ID-Token an diese Anmeldung."
          },
          "whyNot": {
            "en": "nonce never appears in the access token, and the code_verifier has nothing to do with the ID token.",
            "de": "nonce erscheint nie im Access Token, und der code_verifier hat mit dem ID-Token nichts zu tun."
          }
        }
      ],
      "explanation": {
        "en": "state comes back unchanged next to the code; the SPA compares it with its stored value, so it only accepts answers to requests it started itself (CSRF protection). nonce comes back inside the signed ID token, which ties that token to this sign-in and stops an old one from being replayed. The code_verifier is checked by Entra, not by the SPA, and ensures that only the starter of the flow can redeem the code. RFC 9700 notes that PKCE (and the OIDC nonce) can also provide CSRF protection; state remains the classic, simplest check on the client side.",
        "de": "state kommt neben dem Code unverändert zurück; die SPA vergleicht ihn mit dem gespeicherten Wert und nimmt so nur Antworten auf Anfragen an, die sie selbst gestartet hat (CSRF-Schutz). nonce kommt im signierten ID-Token zurück, das bindet dieses Token an die Anmeldung und verhindert, dass ein altes wiederverwendet wird. Den code_verifier prüft Entra, nicht die SPA; er stellt sicher, dass nur der Starter des Ablaufs den Code einlösen kann. RFC 9700 hält fest, dass auch PKCE (und die OIDC-nonce) vor CSRF schützen können; state bleibt die klassische, einfachste Prüfung auf der Client-Seite."
      },
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 3
        }
      ],
      "source": "RFC 6749 §10.12; OIDC Core §3.1.2.1, §3.1.3.7; RFC 7636 §4.6; RFC 9700 §2.1"
    },
    {
      "id": "PKCE-06",
      "objective": "L4",
      "type": "single",
      "kind": "read",
      "prompt": {
        "en": "A developer from another team copies a token from the SPA's cache and sends it to the Expenses API as `Authorization: Bearer …`. The SPA's client ID is c1a5…, the API's client ID is a9e3…. Its payload, decoded and shortened, looks like this. What must the API do?",
        "de": "Ein Entwickler aus einem anderen Team kopiert ein Token aus dem Cache der SPA und schickt es als `Authorization: Bearer …` an die Expenses API. Die Client-ID der SPA ist c1a5…, die der API a9e3…. Die Payload, decodiert und gekürzt, sieht so aus. Was muss die API tun?"
      },
      "code": [
        {
          "lang": "json",
          "text": "{\n  \"aud\": \"c1a5e7d2-93b4-4f61-8a0e-5d2c7b9f3e14\",\n  \"iss\": \"https://login.microsoftonline.com/8f2c6d1e-…/v2.0\",\n  \"exp\": 1797500400,\n  \"name\": \"Mia Keller\",\n  \"nonce\": \"Xh3kP9qL2mVt7RwB\",\n  \"oid\": \"3d7e1a9c-5b2f-4c8d-9e0a-6f4b2d8c1e73\",\n  \"tid\": \"8f2c6d1e-4b7a-4e0f-9c3d-2a5b7e1f6c90\",\n  \"ver\": \"2.0\"\n}"
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Accept it: it is signed by Entra, comes from the Example Corp tenant, and oid identifies Mia reliably.",
            "de": "Annehmen: Es ist von Entra signiert, stammt aus dem Example-Corp-Tenant, und oid identifiziert Mia verlässlich."
          },
          "whyNot": {
            "en": "A valid signature and the right tenant are not enough; without the aud check, any token issued for any app in the tenant would open this API.",
            "de": "Gültige Signatur und richtiger Tenant reichen nicht; ohne aud-Prüfung würde jedes Token, das für irgendeine App im Tenant ausgestellt wurde, diese API öffnen."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "Answer 403 Forbidden: the token is genuine and identifies Mia reliably, but it lacks the roles claim.",
            "de": "Mit 403 Forbidden antworten: Das Token ist echt und identifiziert Mia verlässlich, aber ihm fehlt der Claim roles."
          },
          "whyNot": {
            "en": "403 is for a valid token without permission; this token is not valid for this API at all, so the check fails earlier.",
            "de": "403 gilt für ein gültiges Token ohne Berechtigung; dieses Token ist für diese API gar nicht gültig, die Prüfung scheitert also früher."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "Answer 401 invalid_token: aud is the SPA's client ID, so this is an ID token, not an access token for the API.",
            "de": "Mit 401 invalid_token antworten: aud ist die Client-ID der SPA, also ist das ein ID-Token, kein Access Token für die API."
          },
          "correct": true
        },
        {
          "key": "D",
          "text": {
            "en": "Accept it if the nonce is valid, because the nonce proves that the token comes from a fresh, interactive sign-in by Mia.",
            "de": "Annehmen, falls die nonce gültig ist, denn die nonce beweist, dass das Token aus einer frischen, interaktiven Anmeldung von Mia stammt."
          },
          "whyNot": {
            "en": "The nonce is checked by the SPA that created it; the API does not know it, and it says nothing about who the token is for.",
            "de": "Die nonce prüft die SPA, die sie erzeugt hat; die API kennt sie nicht, und sie sagt nichts darüber, für wen das Token bestimmt ist."
          }
        }
      ],
      "explanation": {
        "en": "The aud claim says who a token is for. An ID token is always addressed to the app that signed the user in, here the SPA; the API only accepts tokens whose aud is its own client ID (v2 tokens). A wrong audience makes the token invalid for this API, so the right answer is 401 with error=\"invalid_token\", before any authorization decision. The nonce and the missing scp also point to an ID token.",
        "de": "Der Claim aud sagt, für wen ein Token bestimmt ist. Ein ID-Token ist immer an die App adressiert, bei der man sich angemeldet hat, hier die SPA; die API nimmt nur Tokens an, deren aud ihre eigene Client-ID ist (v2-Tokens). Ein falscher Empfänger macht das Token für diese API ungültig, darum ist die richtige Antwort 401 mit error=\"invalid_token\", noch vor jedem Berechtigungsentscheid. Auch die nonce und das fehlende scp deuten auf ein ID-Token hin."
      },
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 11
        }
      ],
      "source": "OIDC Core §2; RFC 6750 §3.1; MS Learn: ID tokens, Access tokens"
    },
    {
      "id": "PKCE-07",
      "objective": "L5",
      "type": "order",
      "kind": "sequence",
      "prompt": {
        "en": "Put the Expenses API's work on an incoming bearer token into the correct order.",
        "de": "Bringe die Arbeit der Expenses API mit einem eingehenden Bearer Token in die richtige Reihenfolge."
      },
      "items": [
        {
          "en": "Take the token from the `Authorization: Bearer …` header (none there: 401).",
          "de": "Das Token aus dem Header `Authorization: Bearer …` nehmen (keines da: 401)."
        },
        {
          "en": "Read kid (and alg) from the token header.",
          "de": "kid (und alg) aus dem Token-Header lesen."
        },
        {
          "en": "Find the matching public key in the cached JWKS; fetch the JWKS again only for an unknown kid.",
          "de": "Den passenden öffentlichen Schlüssel in der zwischengespeicherten JWKS suchen; die JWKS nur bei unbekanntem kid neu holen."
        },
        {
          "en": "Validate: signature with that key, plus iss (Example Corp tenant), aud (the API's client ID), exp and nbf.",
          "de": "Prüfen: Signatur mit diesem Schlüssel, dazu iss (Example-Corp-Tenant), aud (Client-ID der API), exp und nbf."
        },
        {
          "en": "Authorize: scp contains Expenses.ReadWrite, roles contains Expenses.Approver; identify the user by oid + tid.",
          "de": "Autorisieren: scp enthält Expenses.ReadWrite, roles enthält Expenses.Approver; die Person über oid + tid erkennen."
        }
      ],
      "explanation": {
        "en": "The header names the key, the key comes from Entra's published JWKS, and only a valid signature proves that the payload was written by Entra and not changed. Together with iss, aud, exp and nbf it decides whether the token is valid for this API at all; within that step the order of the checks does not matter (RFC 7519 §7.2), but all must pass before any claim is used. Authorization comes last, because a decision based on claims of an unvalidated token is a decision based on attacker input.",
        "de": "Der Header nennt den Schlüssel, der Schlüssel kommt aus der veröffentlichten JWKS von Entra, und erst eine gültige Signatur beweist, dass die Payload von Entra stammt und unverändert ist. Zusammen mit iss, aud, exp und nbf entscheidet sie, ob das Token für diese API überhaupt gültig ist; innerhalb dieses Schritts spielt die Reihenfolge der Prüfungen keine Rolle (RFC 7519 §7.2), aber alle müssen bestanden sein, bevor ein Claim verwendet wird. Die Autorisierung kommt zuletzt, denn ein Entscheid aufgrund der Claims eines ungeprüften Tokens ist ein Entscheid aufgrund von Angreifer-Eingaben."
      },
      "whyNot": [
        {
          "en": "3 before 2 – Without the kid the API does not know which of Entra's keys to use (and whether its cache is stale).",
          "de": "3 vor 2 – Ohne kid weiss die API nicht, welchen Schlüssel von Entra sie verwenden soll (und ob ihr Cache veraltet ist)."
        },
        {
          "en": "4 before 3 – The signature can only be verified with the right public key, so the key has to be found first.",
          "de": "4 vor 3 – Die Signatur lässt sich nur mit dem richtigen öffentlichen Schlüssel prüfen, der Schlüssel muss also zuerst gefunden sein."
        },
        {
          "en": "5 before 4 – Claims of an unvalidated token can be forged, expired or meant for another API, yet carry the right role name; such a token must be rejected (401) before roles are even considered (403).",
          "de": "5 vor 4 – Die Claims eines ungeprüften Tokens können gefälscht, abgelaufen oder für eine andere API sein und trotzdem den richtigen Rollennamen tragen; ein solches Token muss abgelehnt werden (401), bevor roles überhaupt betrachtet wird (403)."
        }
      ],
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 13
        }
      ],
      "source": "RFC 6750 §2.1, §3.1; RFC 7515 §5.2; RFC 7519 §7.2; MS Learn: Access tokens"
    },
    {
      "id": "PKCE-08",
      "objective": "L5",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "Leo is not a member of sg-expenses-approvers. \"Assignment required\" on the SPA is off. Leo signs in to Example Expenses and opens Reports. What happens?",
        "de": "Leo ist nicht Mitglied von sg-expenses-approvers. \"Zuweisung erforderlich\" ist für die SPA ausgeschaltet. Leo meldet sich bei Example Expenses an und öffnet die Spesenberichte. Was passiert?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Entra stops him at sign-in with AADSTS50105, and the SPA never receives a code.",
            "de": "Entra stoppt ihn bei der Anmeldung mit AADSTS50105, und die SPA erhält nie einen Code."
          },
          "whyNot": {
            "en": "That happens only with \"Assignment required\" switched on; here it is off.",
            "de": "Das passiert nur mit eingeschaltetem \"Zuweisung erforderlich\"; hier ist es aus."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "The API answers 401 invalid_token, because a token without a roles claim is not valid.",
            "de": "Die API antwortet mit 401 invalid_token, weil ein Token ohne Claim roles ungültig ist."
          },
          "whyNot": {
            "en": "The token is valid (signature, iss, aud, exp all fine); a missing permission is 403, not 401.",
            "de": "Das Token ist gültig (Signatur, iss, aud, exp stimmen); eine fehlende Berechtigung ist 403, nicht 401."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "The API allows the call, because scp contains Expenses.ReadWrite, which says Leo may read and write.",
            "de": "Die API erlaubt den Aufruf, weil scp Expenses.ReadWrite enthält, was sagt, dass Leo lesen und schreiben darf."
          },
          "whyNot": {
            "en": "scp says what the SPA may do on the user's behalf (the delegated permission), not what the user is allowed to do in the API; that is roles.",
            "de": "scp sagt, was die SPA im Namen der Person tun darf (die delegierte Berechtigung), nicht, was die Person in der API darf; das ist roles."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "He signs in and gets a valid access token without a roles claim; the API answers 403 Forbidden.",
            "de": "Er meldet sich an und erhält ein gültiges Access Token ohne Claim roles; die API antwortet mit 403 Forbidden."
          },
          "correct": true
        }
      ],
      "explanation": {
        "en": "With assignment off, everyone in the Example Corp tenant can sign in and gets tokens; Entra only checks who the person is. The access token is perfectly valid, but roles is missing because Leo is not in the group assigned to Expenses.Approver. The API decides on roles and answers 403: \"I know who you are, and you may not\". To stop Leo already at Entra, an admin switches on \"Assignment required\" on the SPA's enterprise application; then he sees AADSTS50105.",
        "de": "Ist die Zuweisung ausgeschaltet, kann sich jede Person im Example-Corp-Tenant anmelden und erhält Tokens; Entra prüft nur, wer sie ist. Das Access Token ist völlig gültig, aber roles fehlt, weil Leo nicht in der Gruppe ist, die Expenses.Approver zugewiesen hat. Die API entscheidet über roles und antwortet mit 403: \"Ich weiss, wer du bist, und du darfst nicht\". Um Leo schon bei Entra zu stoppen, schaltet ein Admin \"Zuweisung erforderlich\" in der Enterprise Application der SPA ein; dann sieht er AADSTS50105."
      },
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 7,
          "opts": {
            "user": "leo"
          }
        },
        {
          "flow": "auth-code-pkce",
          "step": 7,
          "opts": {
            "user": "leo",
            "assignment": "on"
          }
        }
      ],
      "source": "MS Learn: App roles, Access token claims, Restrict app to a set of users; RFC 6750 §3.1"
    },
    {
      "id": "PKCE-09",
      "objective": "L6",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "A security review of an older Example Corp SPA finds: it uses response_type=id_token token (implicit grant), and its registration contains the redirect URI pattern https://*.example.com/*. Which change set matches current guidance?",
        "de": "Ein Security-Review einer älteren SPA von Example Corp findet: Sie verwendet response_type=id_token token (Implicit Grant), und ihre Registrierung enthält das Redirect-URI-Muster https://*.example.com/*. Welches Massnahmenpaket entspricht der heutigen Empfehlung?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Switch to authorization code with PKCE and register each redirect URI exactly, without wildcards.",
            "de": "Auf Authorization Code mit PKCE umstellen und jede Redirect-URI exakt registrieren, ohne Platzhalter."
          },
          "correct": true
        },
        {
          "key": "B",
          "text": {
            "en": "Keep the implicit grant but add state and nonce; the wildcard is fine as long as every host uses https.",
            "de": "Den Implicit Grant behalten, aber state und nonce ergänzen; der Platzhalter ist in Ordnung, solange jeder Host https nutzt."
          },
          "whyNot": {
            "en": "state and nonce do not keep the access token out of the URL, and https does not stop a matching host that an attacker controls from receiving it.",
            "de": "state und nonce halten das Access Token nicht aus der URL heraus, und https hindert einen passenden Host unter Kontrolle eines Angreifers nicht daran, es zu empfangen."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "Switch to ROPC with the SPA's own login form, so no redirect URIs are needed at all.",
            "de": "Auf ROPC mit eigenem Anmeldeformular der SPA umstellen, dann braucht es gar keine Redirect-URIs mehr."
          },
          "whyNot": {
            "en": "ROPC lets the app see the password and breaks MFA and SSO; RFC 9700 says it must not be used.",
            "de": "Bei ROPC sieht die App das Passwort, MFA und SSO funktionieren nicht; RFC 9700 sagt, er darf nicht verwendet werden."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "Switch to authorization code with a client secret in the SPA; the secret makes the wildcard harmless.",
            "de": "Auf Authorization Code mit Client Secret in der SPA umstellen; das Secret macht den Platzhalter harmlos."
          },
          "whyNot": {
            "en": "A SPA cannot keep a secret, and a secret does not decide where the browser delivers the code anyway.",
            "de": "Eine SPA kann kein Geheimnis bewahren, und ein Secret entscheidet ohnehin nicht darüber, wohin der Browser den Code liefert."
          }
        }
      ],
      "explanation": {
        "en": "The implicit grant returns tokens in the URL, where they leak and cannot be bound to the client; RFC 9700 says clients should not use it, and OAuth 2.1 drops it. Authorization code with PKCE keeps tokens out of the front channel. RFC 9700 also requires exact string matching of redirect URIs: with a pattern, any host or path that matches, such as a forgotten subdomain or an open redirect, can receive codes or tokens.",
        "de": "Der Implicit Grant liefert Tokens in der URL, wo sie durchsickern und nicht an den Client gebunden werden können; RFC 9700 sagt, Clients sollen ihn nicht verwenden, und OAuth 2.1 streicht ihn. Authorization Code mit PKCE hält Tokens aus dem Front Channel heraus. RFC 9700 verlangt zudem einen exakten Zeichenvergleich der Redirect-URIs: Mit einem Muster kann jeder passende Host oder Pfad, etwa eine vergessene Subdomain oder eine offene Weiterleitung, Codes oder Tokens empfangen."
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
      "source": "RFC 9700 §2.1, §2.1.2, §2.4; OAuth 2.1 Draft"
    },
    {
      "id": "PKCE-10",
      "objective": "L6",
      "type": "multi",
      "kind": "scenario",
      "prompt": {
        "en": "Example Expenses has an XSS hole: an attacker's script runs inside the SPA's page. MSAL keeps the tokens in sessionStorage. Which statements are correct? Select all that apply.",
        "de": "Example Expenses hat eine XSS-Lücke: Ein Script des Angreifers läuft in der Seite der SPA. MSAL legt die Tokens im sessionStorage ab. Welche Aussagen stimmen? Wähle alle zutreffenden."
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "The script can read the tokens in sessionStorage, including the refresh token, and send them to the attacker.",
            "de": "Das Script kann die Tokens im sessionStorage lesen, auch das Refresh Token, und sie dem Angreifer schicken."
          },
          "correct": true
        },
        {
          "key": "B",
          "text": {
            "en": "Moving the cache from localStorage to sessionStorage would have kept the tokens out of the script's reach.",
            "de": "Den Cache von localStorage in den sessionStorage zu verlegen, hätte die Tokens vor dem Script geschützt."
          },
          "whyNot": {
            "en": "Both storages belong to the page's origin; any script on the page can read either one.",
            "de": "Beide Speicher gehören zum Origin der Seite; jedes Script auf der Seite kann beide lesen."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "Even with tokens held only in memory, the script can still call the API in Mia's name while the page is open.",
            "de": "Auch wenn die Tokens nur im Arbeitsspeicher liegen, kann das Script die API in Mias Namen aufrufen, solange die Seite offen ist."
          },
          "correct": true
        },
        {
          "key": "D",
          "text": {
            "en": "PKCE limits the damage: without the code_verifier, stolen access and refresh tokens cannot be used.",
            "de": "PKCE begrenzt den Schaden: Ohne code_verifier lassen sich gestohlene Access und Refresh Tokens nicht benutzen."
          },
          "whyNot": {
            "en": "PKCE protects the code before redemption; access and refresh tokens are bearer tokens and work without the verifier (and the verifier sits in sessionStorage as well).",
            "de": "PKCE schützt den Code vor dem Einlösen; Access und Refresh Tokens sind Bearer Tokens und funktionieren ohne Verifier (und der Verifier liegt ebenfalls im sessionStorage)."
          }
        },
        {
          "key": "E",
          "text": {
            "en": "With a BFF the script can no longer steal tokens, but it can still send requests through the BFF while the page is open.",
            "de": "Mit einem BFF kann das Script keine Tokens mehr stehlen, aber es kann über das BFF Anfragen schicken, solange die Seite offen ist."
          },
          "correct": true
        }
      ],
      "explanation": {
        "en": "Injected script runs with the same rights as the SPA's own code: whatever the SPA can read, it can read (A), and whatever the SPA can do, it can do (C). Storage location changes how long tokens survive, not who on the page can reach them. A Backend for Frontend keeps tokens on the server, so they cannot be exfiltrated; the attacker is limited to acting through the session while Mia's page is open (E). That is why XSS prevention (CSP, careful dependencies) stays essential in every design.",
        "de": "Eingeschleustes Script läuft mit denselben Rechten wie der eigene Code der SPA: Was die SPA lesen kann, kann es lesen (A), und was die SPA tun kann, kann es tun (C). Der Speicherort ändert, wie lange Tokens überleben, nicht, wer auf der Seite an sie herankommt. Ein Backend for Frontend hält die Tokens auf dem Server, sie lassen sich also nicht abziehen; der Angreifer kann nur über die Sitzung handeln, solange Mias Seite offen ist (E). Darum bleibt XSS-Vorbeugung (CSP, sorgfältige Abhängigkeiten) in jedem Design zentral."
      },
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 3
        },
        {
          "flow": "bff",
          "step": 13
        }
      ],
      "source": "RFC 10017 §5.1, §6.1.4; RFC 6750 §1.2"
    },
    {
      "id": "PKCE-11",
      "objective": "L2",
      "type": "single",
      "kind": "diagnose",
      "prompt": {
        "en": "After a rework of the callback page, some users of Example Expenses see a sign-in error, yet after a reload they are signed in. The browser's network log for one such sign-in shows these two requests. What is the cause?",
        "de": "Nach einem Umbau der Callback-Seite sehen manche Benutzer von Example Expenses einen Anmeldefehler, sind nach einem Neuladen aber angemeldet. Das Netzwerkprotokoll des Browsers zeigt für eine solche Anmeldung diese zwei Anfragen. Was ist die Ursache?"
      },
      "code": [
        {
          "lang": "text",
          "text": "10:02:11.204  POST /8f2c6d1e-…/oauth2/v2.0/token\n              grant_type=authorization_code&code=1.AXkAHm0sj3pLD06cPSpbfh9sk…&code_verifier=q7Lm2TzX…\n              → 200 OK (id_token, access_token, refresh_token)\n10:02:11.231  POST /8f2c6d1e-…/oauth2/v2.0/token\n              grant_type=authorization_code&code=1.AXkAHm0sj3pLD06cPSpbfh9sk…&code_verifier=q7Lm2TzX…\n              → 400 {\"error\": \"invalid_grant\", \"error_description\": \"AADSTS54005: OAuth2 Authorization\n                code was already redeemed, please retry with a new valid code or use an existing refresh token.\"}"
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "A browser extension copied the code and redeemed it first, so the SPA's own request came too late and was refused.",
            "de": "Eine Browser-Erweiterung hat den Code kopiert und zuerst eingelöst, darum kam die eigene Anfrage der SPA zu spät und wurde abgelehnt."
          },
          "whyNot": {
            "en": "Both requests come from the user's own browser, and the first one succeeded with the SPA's verifier; a copied code without the verifier would have failed anyway (PKCE).",
            "de": "Beide Anfragen kommen aus dem eigenen Browser der Person, und die erste war mit dem Verifier der SPA erfolgreich; ein kopierter Code ohne Verifier wäre ohnehin gescheitert (PKCE)."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "The new callback code handles the response twice and redeems the same code again; Entra accepts each code only once.",
            "de": "Der neue Callback-Code verarbeitet die Antwort zweimal und löst denselben Code erneut ein; Entra nimmt jeden Code nur einmal an."
          },
          "correct": true
        },
        {
          "key": "C",
          "text": {
            "en": "The second request arrived after the code's lifetime of about a minute, and Entra reports expired codes as already redeemed.",
            "de": "Die zweite Anfrage kam nach der Laufzeit des Codes von etwa einer Minute an, und Entra meldet abgelaufene Codes als eingelöst."
          },
          "whyNot": {
            "en": "The requests are 27 milliseconds apart, far within the code's lifetime, and the error names a code that was redeemed, not one that expired.",
            "de": "Die Anfragen liegen 27 Millisekunden auseinander, weit innerhalb der Laufzeit des Codes, und der Fehler nennt einen eingelösten Code, keinen abgelaufenen."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "The reworked code creates a new code_verifier for the second request, so its hash no longer matches the stored challenge.",
            "de": "Der umgebaute Code erzeugt für die zweite Anfrage einen neuen code_verifier, darum passt sein Hash nicht mehr zur Challenge."
          },
          "whyNot": {
            "en": "A verifier mismatch is a different error (AADSTS501481); here code and verifier are identical in both requests.",
            "de": "Ein unpassender Verifier ist ein anderer Fehler (AADSTS501481); hier sind Code und Verifier in beiden Anfragen gleich."
          }
        }
      ],
      "explanation": {
        "en": "AADSTS54005 says what happened: the code had already been redeemed. Both requests come from this browser 27 milliseconds apart with the same code and verifier, and the first one received tokens, which is why a reload finds the user signed in. An authorization code is a one-time voucher: RFC 6749 says the client must not use it more than once, the server must deny a second use and should, where possible, revoke the tokens already issued from it. The fix is to handle the callback exactly once.",
        "de": "AADSTS54005 sagt, was geschah: Der Code war bereits eingelöst. Beide Anfragen kommen 27 Millisekunden nacheinander aus diesem Browser, mit demselben Code und Verifier, und die erste hat Tokens erhalten; darum ist die Person nach einem Neuladen angemeldet. Ein Authorization Code ist ein Einmal-Gutschein: Nach RFC 6749 darf der Client ihn nur einmal verwenden, der Server muss eine zweite Verwendung ablehnen und soll, wo möglich, die daraus bereits ausgestellten Tokens widerrufen. Die Lösung ist, den Callback genau einmal zu verarbeiten."
      },
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 8
        }
      ],
      "source": "RFC 6749 §4.1.2, §5.2; MS Learn: Error codes; MS Learn: Auth code flow"
    },
    {
      "id": "PKCE-12",
      "objective": "L3",
      "type": "single",
      "kind": "contrast",
      "prompt": {
        "en": "In a design review someone says: \"Our callback checks state strictly, so we can drop PKCE in Example Expenses.\" What is the decisive counter-argument?",
        "de": "In einem Design-Review sagt jemand: \"Unser Callback prüft state streng, also können wir in Example Expenses auf PKCE verzichten.\" Was ist das entscheidende Gegenargument?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "state travels in plain text in the URL, while the PKCE values are encrypted, so only PKCE keeps the front channel secret.",
            "de": "state reist im Klartext in der URL, die PKCE-Werte dagegen verschlüsselt, darum hält nur PKCE den Front Channel geheim."
          },
          "whyNot": {
            "en": "Nothing in PKCE is encrypted: the challenge is a public hash, and the verifier travels in the back channel at redemption.",
            "de": "Bei PKCE ist nichts verschlüsselt: Die Challenge ist ein öffentlicher Hash, und der Verifier reist beim Einlösen im Back Channel."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "With response_mode=fragment Entra does not return state at all, so for this check the SPA can only rely on PKCE.",
            "de": "Bei response_mode=fragment gibt Entra state gar nicht zurück, darum kann sich die SPA für diese Prüfung nur auf PKCE stützen."
          },
          "whyNot": {
            "en": "Entra returns state unchanged in every response mode; in fragment mode it simply comes after the #.",
            "de": "Entra gibt state in jedem Response Mode unverändert zurück; im Fragment-Modus steht er einfach nach dem #."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "state protects the ID token and PKCE the access token; with only one of the two, the other token is left unprotected.",
            "de": "state schützt das ID-Token und PKCE das Access Token; mit nur einem der beiden bleibt das andere Token ungeschützt."
          },
          "whyNot": {
            "en": "That mixes up state with nonce; neither state nor PKCE belongs to one kind of token, PKCE protects the code from which all tokens come.",
            "de": "Das verwechselt state mit nonce; weder state noch PKCE gehört zu einer Token-Art, PKCE schützt den Code, aus dem alle Tokens hervorgehen."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "Only the SPA's callback checks state; whoever steals the code redeems it at the token endpoint, where only PKCE stops that.",
            "de": "state prüft nur der eigene Callback der SPA; wer den Code stiehlt, löst ihn am Token-Endpunkt ein, wo ihn nur PKCE stoppt."
          },
          "correct": true
        }
      ],
      "explanation": {
        "en": "state is compared by the client when the response arrives; it keeps the SPA from accepting a response to a request it did not start (CSRF). An attacker who has intercepted a code never passes through that check: it posts the code to Entra's token endpoint itself, and only the verifier check there stops it. That is why RFC 9700 requires PKCE for public clients. The substitution works only the other way round: if the server supports PKCE, a client may rely on PKCE for CSRF protection, but state can never replace PKCE.",
        "de": "state vergleicht der Client, wenn die Antwort eintrifft; so nimmt die SPA keine Antwort auf eine Anfrage an, die sie nicht gestartet hat (CSRF). Ein Angreifer, der einen Code abgefangen hat, kommt an dieser Prüfung nie vorbei: Er schickt den Code selbst an den Token-Endpunkt von Entra, und nur die Prüfung des Verifiers dort stoppt ihn. Darum verlangt RFC 9700 PKCE für Public Clients. Ersetzen geht nur in die andere Richtung: Unterstützt der Server PKCE, darf sich ein Client für den CSRF-Schutz auf PKCE verlassen, aber state kann PKCE nie ersetzen."
      },
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 8,
          "opts": {
            "attack": "on"
          }
        },
        {
          "flow": "auth-code-pkce",
          "step": 8
        }
      ],
      "source": "RFC 9700 §2.1, §2.1.1, §4.5; RFC 6749 §4.1.2, §10.12; RFC 7636 §1"
    },
    {
      "id": "PKCE-13",
      "objective": "L4",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "The Example Expenses team wants to show the Approve button only to approvers. The plan: the SPA decodes the access token it received for the Expenses API and looks for Expenses.Approver in roles. How do you assess this?",
        "de": "Das Team von Example Expenses will die Schaltfläche \"Genehmigen\" nur Approvern zeigen. Der Plan: Die SPA decodiert das Access Token, das sie für die Expenses API erhalten hat, und sucht Expenses.Approver in roles. Wie beurteilst du das?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Not intended: the access token belongs to the API and is opaque to the SPA, its format may change; ask the API instead.",
            "de": "Nicht vorgesehen: Das Access Token gehört der API, für die SPA ist es undurchsichtig, sein Format kann sich ändern; die API fragen."
          },
          "correct": true
        },
        {
          "key": "B",
          "text": {
            "en": "Good practice: the access token is signed by Entra, so for the SPA its roles claim is the most trustworthy source there is.",
            "de": "Gute Praxis: Das Access Token ist von Entra signiert, darum ist sein Claim roles für die SPA die vertrauenswürdigste Quelle überhaupt."
          },
          "whyNot": {
            "en": "The signature tells the API that Entra wrote the token; it does not turn the content into an interface for the client, and code that parses access tokens breaks when the format changes.",
            "de": "Die Signatur sagt der API, dass Entra das Token geschrieben hat; sie macht den Inhalt nicht zu einer Schnittstelle für den Client, und Code, der Access Tokens auswertet, bricht, wenn sich das Format ändert."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "Acceptable once the SPA first validates the access token's signature with Entra's JWKS, exactly as the API does.",
            "de": "Vertretbar, sobald die SPA zuerst die Signatur des Access Tokens mit der JWKS von Entra prüft, genau wie es die API tut."
          },
          "whyNot": {
            "en": "Microsoft says clients should not validate access tokens at all: they are for the API to validate, and checking the signature does not make the content the SPA's to rely on.",
            "de": "Laut Microsoft sollen Clients Access Tokens gar nicht prüfen: Sie sind für die Prüfung durch die API bestimmt, und eine geprüfte Signatur macht den Inhalt nicht zu etwas, worauf sich die SPA stützen darf."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "Better to read roles from the ID token: it carries the same roles as the access token, as both come from the same sign-in at Entra.",
            "de": "Besser roles aus dem ID-Token lesen: Es trägt dieselben Rollen wie das Access Token, weil beide aus derselben Anmeldung bei Entra stammen."
          },
          "whyNot": {
            "en": "roles in an ID token are app roles of the app it is for, the SPA; Expenses.Approver is defined on the API, so it appears only in tokens for the API.",
            "de": "roles im ID-Token sind App-Rollen der App, für die es bestimmt ist, also der SPA; Expenses.Approver ist bei der API definiert und erscheint darum nur in Tokens für die API."
          }
        }
      ],
      "explanation": {
        "en": "An access token is addressed to the API (aud), and its content is the API's business: Microsoft tells clients to treat it as an opaque string and never to look inside, because its format is not guaranteed and it can be encrypted for the resource. A SPA that needs to know what Mia may do asks the API, for example through an endpoint that returns her permissions. Hiding the button is only convenience in any case; the API enforces the role on every call.",
        "de": "Ein Access Token ist an die API adressiert (aud), und sein Inhalt ist Sache der API: Microsoft verlangt, dass Clients es als undurchsichtige Zeichenkette behandeln und nie hineinschauen, weil sein Format nicht garantiert ist und es für die Ressource verschlüsselt sein kann. Eine SPA, die wissen muss, was Mia darf, fragt die API, etwa über einen Endpunkt, der ihre Berechtigungen liefert. Die Schaltfläche auszublenden ist ohnehin nur Komfort; die API setzt die Rolle bei jedem Aufruf durch."
      },
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 11
        }
      ],
      "source": "MS Learn: Access tokens; MS Learn: Acquire and cache tokens with MSAL; MS Learn: App roles"
    },
    {
      "id": "PKCE-14",
      "objective": "L5",
      "type": "single",
      "kind": "diagnose",
      "prompt": {
        "en": "Two teams store Mia's data under the sub claim: the SPA team takes it from the ID token, the API team from the access token. When the data is merged, Mia's records from the two sides never match. Both tokens are valid; shortened, they show this. What is the cause, and which key should both teams use?",
        "de": "Zwei Teams speichern Mias Daten unter dem Claim sub: Das SPA-Team nimmt ihn aus dem ID-Token, das API-Team aus dem Access Token. Beim Zusammenführen passen Mias Datensätze der beiden Seiten nie zusammen. Beide Tokens sind gültig; gekürzt zeigen sie Folgendes. Was ist die Ursache, und welchen Schlüssel sollen beide Teams verwenden?"
      },
      "code": [
        {
          "lang": "text",
          "text": "ID token     (aud = SPA)  \"sub\": \"kR7vQ2mXn9LpT4wZ8bYc1HdF6sJ0aEoU3iGqNtVyMe5\"\n                          \"oid\": \"3d7e1a9c-5b2f-4c8d-9e0a-6f4b2d8c1e73\", \"ver\": \"2.0\"\nAccess token (aud = API)  \"sub\": \"Wd3pL8sQz1XcV6nB0mK4yT9rF2hJ7gA5uE-oN_iYtCk\"\n                          \"oid\": \"3d7e1a9c-5b2f-4c8d-9e0a-6f4b2d8c1e73\", \"ver\": \"2.0\""
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "sub changes with every sign-in, and the two tokens come from different sessions; sid is the stable key for both sides.",
            "de": "sub ändert sich bei jeder Anmeldung, und die beiden Tokens stammen aus verschiedenen Sitzungen; sid ist der stabile Schlüssel für beide."
          },
          "whyNot": {
            "en": "sub is immutable and never reassigned, and both tokens come from the same sign-in; sid identifies a session, not a person.",
            "de": "sub ist unveränderlich und wird nie neu vergeben, und beide Tokens stammen aus derselben Anmeldung; sid kennzeichnet eine Sitzung, keine Person."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "The access token's sub names the SPA that requested it, not Mia; only the ID token names her, so the API should read it too.",
            "de": "Der sub im Access Token bezeichnet die SPA, die es angefordert hat, nicht Mia; nur das ID-Token nennt sie, also soll auch die API es lesen."
          },
          "whyNot": {
            "en": "Both sub values stand for Mia (the requesting app is in azp), and the API must never accept the ID token, which is not addressed to it.",
            "de": "Beide sub-Werte stehen für Mia (die anfordernde App steht in azp), und die API darf das ID-Token nie annehmen, weil es nicht an sie adressiert ist."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "sub is a pairwise value that Entra derives per application, so the two tokens differ; oid plus tid is the same for all apps.",
            "de": "sub ist ein paarweiser Wert, den Entra pro Anwendung ableitet, darum unterscheiden sich die Tokens; oid plus tid ist für alle Apps gleich."
          },
          "correct": true
        },
        {
          "key": "D",
          "text": {
            "en": "The two token formats encode sub in different ways; preferred_username is the same in both tokens and serves as the key.",
            "de": "Die beiden Token-Formate codieren sub unterschiedlich; preferred_username ist in beiden Tokens gleich und taugt als Schlüssel."
          },
          "whyNot": {
            "en": "Both tokens are v2.0 (ver), and preferred_username is mutable and may later belong to someone else, so it must not be a key.",
            "de": "Beide Tokens sind v2.0 (ver), und preferred_username ist veränderlich und kann später jemand anderem gehören, darf also kein Schlüssel sein."
          }
        }
      ],
      "explanation": {
        "en": "In Entra's tokens sub is a pairwise identifier: Microsoft documents it as unique to an application ID, so different apps get different values for the same user (for ID tokens: derived from the token's recipient, the tenant and the user). That is what the two tokens show, and it is deliberate: sub alone does not let apps correlate users. oid is Mia's object ID in the tenant and the same in every token for her; for data shared across services Microsoft recommends oid and tid. Within a single app sub would be a fine key; across apps only oid + tid works.",
        "de": "In den Tokens von Entra ist sub ein paarweiser Bezeichner: Microsoft dokumentiert ihn als eindeutig pro Anwendungs-ID, verschiedene Apps erhalten für dieselbe Person also verschiedene Werte (beim ID-Token: abgeleitet aus Empfänger des Tokens, Tenant und Person). Genau das zeigen die beiden Tokens, und es ist Absicht: Über sub allein können Apps Personen nicht verknüpfen. oid ist Mias Objekt-ID im Tenant und in jedem Token für sie gleich; für Daten, die Dienste teilen, empfiehlt Microsoft oid und tid. Innerhalb einer App wäre sub ein guter Schlüssel; über Apps hinweg funktioniert nur oid + tid."
      },
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 11
        }
      ],
      "source": "MS Learn: ID token claims; MS Learn: Access token claims"
    },
    {
      "id": "PKCE-15",
      "objective": "L1",
      "type": "single",
      "kind": "reasoning",
      "prompt": {
        "en": "The SPA's client_id c1a5… is in every /authorize URL and in the public JavaScript bundle, and the SPA has no secret. A colleague worries: \"So a phishing site can start the sign-in with our client_id and collect tokens for the Expenses API in Mia's name.\" What stops that site?",
        "de": "Die client_id der SPA, c1a5…, steht in jeder /authorize-URL und im öffentlichen JavaScript-Bundle, und die SPA hat kein Secret. Eine Kollegin befürchtet: \"Dann kann eine Phishing-Seite die Anmeldung mit unserer client_id starten und Tokens für die Expenses API in Mias Namen einsammeln.\" Was hält diese Seite auf?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "The PKCE check in step 10 shows Entra that the token request comes from the genuine Example Expenses SPA and not from some other app.",
            "de": "Die PKCE-Prüfung in Schritt 10 zeigt Entra, dass die Token-Anfrage von der echten SPA von Example Expenses kommt, nicht von einer anderen App."
          },
          "whyNot": {
            "en": "PKCE only shows that the redeemer started this flow; a phishing site that starts its own flow with its own verifier passes the check, so PKCE says nothing about which app is asking.",
            "de": "PKCE zeigt nur, dass der Einlöser diesen Ablauf gestartet hat; eine Phishing-Seite, die einen eigenen Ablauf mit eigenem Verifier startet, besteht die Prüfung, PKCE sagt also nichts darüber, welche App fragt."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "The tokens are bound to the browser in which the sign-in ran, so tokens the phishing site obtains do not work from its own server.",
            "de": "Die Tokens sind an den Browser gebunden, in dem die Anmeldung lief, darum funktionieren Tokens der Phishing-Seite nicht von deren eigenem Server aus."
          },
          "whyNot": {
            "en": "Access and refresh tokens are bearer tokens: whoever holds them can use them from anywhere.",
            "de": "Access und Refresh Tokens sind Bearer Tokens: Wer sie hat, kann sie von überall benutzen."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "Entra sends the code only to a redirect URI registered for c1a5…, so it lands at expenses.example.com, never at the phishing site.",
            "de": "Entra schickt den Code nur an eine für c1a5… registrierte Redirect-URI, er landet also bei expenses.example.com und nie bei der Phishing-Seite."
          },
          "correct": true
        },
        {
          "key": "D",
          "text": {
            "en": "Entra asks Mia for consent again whenever the client_id is used from a new website, and shows her that website's domain name.",
            "de": "Entra fragt Mia erneut nach ihrer Zustimmung, sobald die client_id von einer neuen Website aus benutzt wird, und zeigt ihr deren Domain."
          },
          "whyNot": {
            "en": "Consent is recorded per app (client_id) and user, not per website; a consent already given is not asked again just because another page starts the flow.",
            "de": "Der Consent wird pro App (client_id) und Person festgehalten, nicht pro Website; ein bereits erteilter Consent wird nicht erneut abgefragt, nur weil eine andere Seite den Ablauf startet."
          }
        }
      ],
      "explanation": {
        "en": "A public client cannot prove who it is, so RFC 6749 requires the authorization server to tie such a client to its registered redirect URIs instead. The phishing site can start a flow with c1a5…, even with a PKCE pair of its own, but after the sign-in Entra sends the browser with the code only to a redirect URI registered for that client_id, i.e. to the real SPA, which drops a response it did not ask for. Without the code the phishing site has nothing to redeem, which is also why redirect URIs must be registered exactly.",
        "de": "Ein Public Client kann nicht beweisen, wer er ist, darum verlangt RFC 6749, dass der Autorisierungsserver einen solchen Client stattdessen an seine registrierten Redirect-URIs bindet. Die Phishing-Seite kann einen Ablauf mit c1a5… starten, sogar mit einem eigenen PKCE-Paar, aber nach der Anmeldung schickt Entra den Browser mit dem Code nur an eine für diese client_id registrierte Redirect-URI, also zur echten SPA, die eine Antwort verwirft, nach der sie nicht gefragt hat. Ohne Code hat die Phishing-Seite nichts einzulösen; auch darum müssen Redirect-URIs exakt registriert sein."
      },
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 4
        }
      ],
      "source": "RFC 6749 §2.1, §10.2; RFC 9700 §2.1; RFC 6750 §1.2; MS Learn: Auth code flow"
    },
    {
      "id": "PKCE-16",
      "objective": "L3",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "An attacker starts a sign-in to Example Expenses with his own account and, after Entra's redirect, keeps the URL instead of letting his browser open it. He sends Mia the link https://expenses.example.com/auth/callback#code=<his code>&state=<his state>. Mia is not in the middle of a sign-in, and Example Expenses implements every check correctly. Where is this forged response stopped first, and what would it otherwise have caused?",
        "de": "Ein Angreifer startet eine Anmeldung bei Example Expenses mit seinem eigenen Konto und behält nach dem Redirect von Entra die URL, statt sie seinen Browser öffnen zu lassen. Er schickt Mia den Link https://expenses.example.com/auth/callback#code=<sein Code>&state=<sein state>. Mia ist gerade nicht in einer Anmeldung, und Example Expenses setzt jede Prüfung korrekt um. Wo wird diese gefälschte Antwort zuerst gestoppt, und was hätte sie sonst bewirkt?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "In the SPA's callback: no stored state matches, so the SPA drops the response; otherwise Mia could end up working in the attacker's account.",
            "de": "Im Callback der SPA: Kein gespeicherter state passt, also verwirft die SPA die Antwort; sonst würde Mia womöglich im Konto des Angreifers arbeiten."
          },
          "correct": true
        },
        {
          "key": "B",
          "text": {
            "en": "At Entra's token endpoint: Entra sees that the code was issued to someone other than Mia and refuses it; otherwise the attacker would get her tokens.",
            "de": "Am Token-Endpunkt von Entra: Entra sieht, dass der Code für jemand anderen als Mia ausgestellt wurde, und lehnt ab; sonst bekäme der Angreifer ihre Tokens."
          },
          "whyNot": {
            "en": "At the token endpoint Entra does not know who sits at the browser; it checks code, client_id, redirect_uri and verifier, and the injected code would yield tokens for the attacker's account, not Mia's.",
            "de": "Am Token-Endpunkt weiss Entra nicht, wer am Browser sitzt; es prüft Code, client_id, redirect_uri und Verifier, und der eingeschleuste Code ergäbe Tokens für das Konto des Angreifers, nicht für Mias."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "At the ID token check: the SPA redeems the code, finds a nonce it never created and discards the tokens; otherwise the attacker could read Mia's reports.",
            "de": "Bei der Prüfung des ID-Tokens: Die SPA löst den Code ein, findet eine nie erzeugte nonce und verwirft die Tokens; sonst könnte der Angreifer Mias Berichte lesen."
          },
          "whyNot": {
            "en": "With a correct state check the SPA never redeems the code; and the risk is not the attacker reading Mia's data but Mia working in his account.",
            "de": "Mit korrekter state-Prüfung löst die SPA den Code nie ein; und die Gefahr ist nicht, dass der Angreifer Mias Daten liest, sondern dass Mia in seinem Konto arbeitet."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "Nowhere: state only protects against stolen codes, not against injected ones, so Mia ends up signed in to the attacker's account without noticing.",
            "de": "Nirgends: state schützt nur vor gestohlenen Codes, nicht vor eingeschleusten, also ist Mia am Ende unbemerkt im Konto des Angreifers angemeldet."
          },
          "whyNot": {
            "en": "Recognising responses this browser never asked for is exactly what state is for (CSRF); a stolen code redeemed elsewhere is the case state cannot catch.",
            "de": "Antworten zu erkennen, nach denen dieser Browser nie gefragt hat, ist genau die Aufgabe von state (CSRF); ein gestohlener Code, der anderswo eingelöst wird, ist der Fall, den state nicht abfangen kann."
          }
        }
      ],
      "explanation": {
        "en": "This is CSRF against the redirect URI: the attacker injects his own code so that the SPA would sign Mia in as him, and whatever she then enters, such as receipts, lands in his account (RFC 6749 §10.12). The first check the response meets is the SPA's own: state must match a value this browser stored when it started a sign-in, and since Mia started none, the SPA drops the response before redeeming anything. Even without that check the redemption would fail, because the SPA holds no verifier for the attacker's challenge; RFC 9700 accepts PKCE as CSRF protection too, but state stops the response earlier, in the browser.",
        "de": "Das ist CSRF gegen die Redirect-URI: Der Angreifer schleust seinen eigenen Code ein, damit die SPA Mia als ihn anmeldet, und was sie danach erfasst, etwa Belege, landet in seinem Konto (RFC 6749 §10.12). Die erste Prüfung, auf die die Antwort trifft, ist die der SPA selbst: state muss zu einem Wert passen, den dieser Browser beim Start einer Anmeldung gespeichert hat, und weil Mia keine gestartet hat, verwirft die SPA die Antwort, bevor sie etwas einlöst. Auch ohne diese Prüfung würde das Einlösen scheitern, weil die SPA keinen Verifier zur Challenge des Angreifers hat; RFC 9700 lässt auch PKCE als CSRF-Schutz gelten, aber state stoppt die Antwort früher, schon im Browser."
      },
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 3
        }
      ],
      "source": "RFC 6749 §10.12; RFC 9700 §4.7, §4.7.1; RFC 7636 §4.6"
    },
    {
      "id": "PKCE-17",
      "objective": "L4",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "The Expenses API must record who submits each report. A developer proposes that the SPA send the ID token in an extra header X-Id-Token next to the access token: \"The ID token says who Mia is, the access token only what the SPA may do.\" How do you assess this?",
        "de": "Die Expenses API muss festhalten, wer welchen Bericht einreicht. Ein Entwickler schlägt vor, dass die SPA neben dem Access Token das ID-Token in einem zusätzlichen Header X-Id-Token mitschickt: \"Das ID-Token sagt, wer Mia ist, das Access Token nur, was die SPA darf.\" Wie beurteilst du das?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Good design: the API validates both tokens, takes Mia's identity from the ID token and her permissions from the access token.",
            "de": "Gutes Design: Die API prüft beide Tokens, nimmt Mias Identität aus dem ID-Token und ihre Berechtigungen aus dem Access Token."
          },
          "whyNot": {
            "en": "The API is not the ID token's recipient; accepting it in a second header is the same mistake as accepting it as a bearer token, and the access token already says who Mia is.",
            "de": "Die API ist nicht Empfänger des ID-Tokens; es in einem zweiten Header anzunehmen, ist derselbe Fehler, wie es als Bearer Token anzunehmen, und das Access Token sagt bereits, wer Mia ist."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "Acceptable if the API validates the ID token's signature and checks that its oid matches the oid in the access token.",
            "de": "Vertretbar, wenn die API die Signatur des ID-Tokens prüft und kontrolliert, dass dessen oid zur oid im Access Token passt."
          },
          "whyNot": {
            "en": "Matching oids show that both tokens belong to Mia, but the ID token is still not addressed to the API, and the check adds nothing the access token does not already give.",
            "de": "Passende oids zeigen, dass beide Tokens zu Mia gehören, aber das ID-Token ist trotzdem nicht an die API adressiert, und die Prüfung bringt nichts, was das Access Token nicht schon liefert."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "Better without the ID token: the SPA reads Mia's oid from it and sends it as a plain header, which saves the API a check.",
            "de": "Besser ohne ID-Token: Die SPA liest Mias oid daraus und schickt sie als einfachen Header, das erspart der API eine Prüfung."
          },
          "whyNot": {
            "en": "A plain header from the browser is input that anyone can set; the API may take identity only from a token it has validated.",
            "de": "Ein einfacher Header aus dem Browser ist eine Eingabe, die jeder setzen kann; die API darf die Identität nur aus einem Token nehmen, das sie geprüft hat."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "Not needed: the access token is addressed to the API and already identifies Mia (oid, tid); the ID token is for the SPA.",
            "de": "Unnötig: Das Access Token ist an die API adressiert und nennt Mia bereits (oid, tid); das ID-Token ist für die SPA bestimmt."
          },
          "correct": true
        }
      ],
      "explanation": {
        "en": "The ID token is the SPA's proof that Mia signed in; its aud is the SPA, so the API is not its recipient and must not rely on it, in whatever header it arrives. The access token, addressed to the API, is issued for Mia and identifies her with oid and tid; that is where the API takes the submitter from. \"Identity from the ID token, permissions from the access token\" mixes up the two recipients: each token carries what its own recipient needs.",
        "de": "Das ID-Token ist der Nachweis der SPA, dass sich Mia angemeldet hat; sein aud ist die SPA, die API ist also nicht sein Empfänger und darf sich nicht darauf stützen, in welchem Header es auch ankommt. Das Access Token, an die API adressiert, ist für Mia ausgestellt und nennt sie mit oid und tid; daraus nimmt die API, wer einreicht. \"Identität aus dem ID-Token, Berechtigungen aus dem Access Token\" verwechselt die beiden Empfänger: Jedes Token trägt, was sein eigener Empfänger braucht."
      },
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 11
        }
      ],
      "source": "OIDC Core §2; MS Learn: ID tokens; MS Learn: Access tokens; MS Learn: Access token claims"
    },
    {
      "id": "PKCE-18",
      "objective": "L6",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "The Example Expenses team wants a branded sign-in form inside the SPA: the SPA posts Mia's user name and password to Entra's token endpoint with grant_type=password. Their argument: \"Entra still applies MFA and Conditional Access; the password only passes through our form.\" How do you assess this?",
        "de": "Das Team von Example Expenses will ein eigenes, gestaltetes Anmeldeformular in der SPA: Die SPA schickt Mias Benutzernamen und Passwort mit grant_type=password an den Token-Endpunkt von Entra. Ihr Argument: \"Entra wendet MFA und Conditional Access weiterhin an; das Passwort läuft nur durch unser Formular.\" Wie beurteilst du das?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Acceptable if the form is served over HTTPS and the SPA discards the password right after the token request.",
            "de": "Vertretbar, wenn das Formular über HTTPS ausgeliefert wird und die SPA das Passwort gleich nach dem Token-Request verwirft."
          },
          "whyNot": {
            "en": "HTTPS and discarding protect transport and storage, but the app still sees the password, and MFA still cannot happen.",
            "de": "HTTPS und Verwerfen schützen Transport und Speicherung, aber die App sieht das Passwort trotzdem, und MFA ist weiterhin nicht möglich."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "Reject it: the SPA would handle Mia's password, and this grant has no step for MFA, so users who need MFA are blocked.",
            "de": "Ablehnen: Die SPA hätte Mias Passwort in der Hand, und dieser Grant hat keinen Schritt für MFA, Personen, die MFA brauchen, werden blockiert."
          },
          "correct": true
        },
        {
          "key": "C",
          "text": {
            "en": "Reject it: Entra accepts grant_type=password only from confidential clients, and a SPA cannot authenticate as one.",
            "de": "Ablehnen: Entra nimmt grant_type=password nur von Confidential Clients an, und eine SPA kann sich nicht als solcher ausweisen."
          },
          "whyNot": {
            "en": "Entra accepts the password grant from public clients too, without a secret; the reasons to reject it are the password in the app and the missing MFA, not the client type.",
            "de": "Entra nimmt den Password Grant auch von Public Clients an, ohne Secret; Gründe für die Ablehnung sind das Passwort in der App und das fehlende MFA, nicht die Art des Clients."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "Acceptable for employees, because Conditional Access applies the same MFA rules to the password request as to Entra's page.",
            "de": "Vertretbar für Mitarbeitende, weil Conditional Access auf die Passwort-Anfrage dieselben MFA-Regeln anwendet wie auf die Seite von Entra."
          },
          "whyNot": {
            "en": "Conditional Access cannot add an MFA prompt to a single non-interactive request; Microsoft states that such users are blocked instead.",
            "de": "Conditional Access kann einer einzelnen nicht interaktiven Anfrage keine MFA-Abfrage hinzufügen; laut Microsoft werden solche Personen stattdessen blockiert."
          }
        }
      ],
      "explanation": {
        "en": "With the password grant (ROPC) the app itself receives the password: credentials can leak in more places, and users learn to type their password into pages other than Entra's; RFC 9700 says this grant must not be used. It also has no place for a second factor: Microsoft states that users who need MFA are blocked instead, and that MFA can only be prompted in the browser. The way to a branded experience is authorization code with PKCE on Entra's own sign-in page, which can carry the company's branding.",
        "de": "Beim Password Grant (ROPC) erhält die App selbst das Passwort: Zugangsdaten können an mehr Stellen durchsickern, und die Leute gewöhnen sich daran, ihr Passwort auf anderen Seiten als der von Entra einzutippen; RFC 9700 sagt, dieser Grant darf nicht verwendet werden. Ausserdem hat er keinen Platz für einen zweiten Faktor: Laut Microsoft werden Personen, die MFA brauchen, stattdessen blockiert, und MFA kann nur im Browser abgefragt werden. Der Weg zu einer gestalteten Anmeldung ist Authorization Code mit PKCE auf der eigenen Anmeldeseite von Entra, die das Branding der Firma tragen kann."
      },
      "lab": [
        {
          "flow": "auth-code-pkce",
          "step": 5
        },
        {
          "overview": true
        }
      ],
      "source": "RFC 9700 §2.4; OAuth 2.1 Draft; MS Learn: ROPC"
    }
  ]
};

export default QUIZ;
