// Quiz content (EN/DE): learning objectives, one lesson per objective and the
// question pool. Facts and sources were reviewed; keep both languages in step.
const QUIZ = {
  "id": "bff",
  "prefix": "BFF",
  "objectives": [
    {
      "id": "L1",
      "text": {
        "en": "Why a BFF: no tokens in the browser, so XSS cannot steal any; what XSS can still do.",
        "de": "Warum ein BFF: keine Tokens im Browser, XSS kann also keine stehlen; was XSS trotzdem noch kann."
      }
    },
    {
      "id": "L2",
      "text": {
        "en": "Confidential client: client assertion with a certificate instead of a secret; PKCE stays anyway, and why.",
        "de": "Confidential Client: Client Assertion mit Zertifikat statt Secret; PKCE bleibt trotzdem, und warum."
      }
    },
    {
      "id": "L3",
      "text": {
        "en": "Session cookie: __Host-Http- prefix, Secure, HttpOnly, SameSite, Path, no Domain; what each attribute prevents.",
        "de": "Session-Cookie: Präfix __Host-Http-, Secure, HttpOnly, SameSite, Path, keine Domain; was jedes Attribut verhindert."
      }
    },
    {
      "id": "L4",
      "text": {
        "en": "CSRF: why cookie sessions need CSRF protection and bearer tokens do not; SameSite plus a custom header.",
        "de": "CSRF: warum Cookie-Sessions CSRF-Schutz brauchen und Bearer Tokens nicht; SameSite plus eigener Header."
      }
    },
    {
      "id": "L5",
      "text": {
        "en": "Division of roles: who holds which tokens, who calls the API, what the browser gets back; contrast with the SPA flow.",
        "de": "Rollenverteilung: wer welche Tokens hält, wer die API aufruft, was der Browser zurückbekommt; Abgrenzung zum SPA-Ablauf."
      }
    }
  ],
  "lessons": {
    "L1": {
      "title": {
        "en": "No tokens in the browser, but still a session XSS can use",
        "de": "Keine Tokens im Browser, aber weiterhin eine Session, die XSS nutzen kann"
      },
      "core": {
        "en": "With a BFF the tokens stay on the server, and the browser only holds an HttpOnly session cookie, so injected script can neither read a token nor carry it off to use elsewhere. What XSS can still do is act through the session: script in Mia's tab calls the BFF like the app's own code, the browser attaches the cookie, and the attacker acts as Mia while the page and the session are open. Keeping a SPA's tokens in isolated storage such as a Web Worker does not reach the same level: injected script does not need the app's tokens, because Mia still has a session at Entra, so it can run its own new authorization code flow with its own PKCE (for example in a hidden iframe, wherever the browser still lets that iframe reach the Entra session) and redeem the code at the token endpoint like the public client does. RFC 10017 calls this \"acquisition and extraction of new tokens\"; at a BFF the code is only redeemable with the BFF's private key. XSS prevention (CSP, escaping, dependency hygiene) therefore remains necessary in every design.",
        "de": "Mit einem BFF bleiben die Tokens auf dem Server, und der Browser hält nur ein HttpOnly-Session-Cookie; eingeschleustes Script kann also weder ein Token lesen noch es wegtragen und anderswo verwenden. Was XSS weiterhin kann, ist über die Session handeln: Script in Mias Tab ruft das BFF auf wie der eigene Code der App, der Browser fügt das Cookie an, und der Angreifer handelt als Mia, solange Seite und Session offen sind. Die Tokens einer SPA in einem isolierten Speicher wie einem Web Worker zu halten, erreicht nicht dasselbe: Eingeschleustes Script braucht die Tokens der App nicht, weil Mia weiterhin eine Sitzung bei Entra hat; es kann also einen eigenen, neuen Authorization Code Flow mit eigenem PKCE starten (etwa in einem versteckten iframe, wo der Browser diesem iframe die Sitzung bei Entra noch zugänglich macht) und den Code wie der Public Client am Token-Endpunkt einlösen. RFC 10017 nennt das \"Acquisition and Extraction of New Tokens\"; beim BFF lässt sich der Code nur mit dem privaten Schlüssel des BFF einlösen. XSS-Vorbeugung (CSP, Escaping, saubere Abhängigkeiten) bleibt darum in jedem Design nötig."
      },
      "pitfalls": [
        {
          "en": "\"Once no token is in the browser, XSS can do nothing as Mia\": the cookie is sent with every request from the tab, so the script can proxy requests through the BFF.",
          "de": "\"Sobald kein Token im Browser liegt, kann XSS nichts mehr als Mia tun\": Das Cookie geht bei jeder Anfrage aus dem Tab mit, das Script kann also Anfragen über das BFF schicken."
        },
        {
          "en": "\"Isolated token storage in the SPA is as good as a BFF\": the attacker fetches fresh tokens with a new flow instead of stealing the stored ones.",
          "de": "\"Isolierter Token-Speicher in der SPA ist so gut wie ein BFF\": Der Angreifer holt sich mit einem neuen Ablauf frische Tokens, statt die gespeicherten zu stehlen."
        }
      ],
      "takeaway": {
        "en": "A BFF turns token theft into session riding: XSS can no longer take tokens away, only act through the BFF while the page is open.",
        "de": "Ein BFF macht aus Token-Diebstahl ein Mitreiten auf der Session: XSS kann keine Tokens mehr wegtragen, nur noch über das BFF handeln, solange die Seite offen ist."
      },
      "deep": {
        "en": "1. Steps 9–11: the BFF redeems the code with its client assertion and receives the tokens on the server. 2. Step 13: the browser receives only Set-Cookie __Host-Http-session (HttpOnly), so document.cookie does not show it. 3. An attacker injects script into the expenses page: it finds no token in the page, and the BFF never hands one out. 4. The script can still call /api/… through the BFF, and the browser adds the cookie (step 14), so it reads or changes data as Mia while the page is open. 5. Trying a new sign-in of its own does not help the script either: the code would have to be redeemed with the BFF's private key, which never leaves the server.",
        "de": "1. Schritte 9–11: Das BFF löst den Code mit seiner Client Assertion ein und erhält die Tokens auf dem Server. 2. Schritt 13: Der Browser erhält nur Set-Cookie __Host-Http-session (HttpOnly), document.cookie zeigt es also nicht. 3. Ein Angreifer schleust Script in die Spesen-Seite: Es findet kein Token in der Seite, und das BFF gibt nie eines heraus. 4. Das Script kann aber /api/… über das BFF aufrufen, und der Browser fügt das Cookie an (Schritt 14); es liest oder ändert also Daten als Mia, solange die Seite offen ist. 5. Auch eine eigene neue Anmeldung hilft dem Script nicht: Der Code müsste mit dem privaten Schlüssel des BFF eingelöst werden, der den Server nie verlässt."
      },
      "lab": [
        {
          "flow": "bff",
          "step": 9
        }
      ],
      "source": "RFC 10017 §5.1.3, §5.1.4, §6.1.4, §8, §8.3"
    },
    "L2": {
      "title": {
        "en": "The assertion proves which app redeems; PKCE proves which sign-in the code belongs to",
        "de": "Die Assertion beweist, welche App einlöst; PKCE beweist, zu welcher Anmeldung der Code gehört"
      },
      "core": {
        "en": "The BFF is a confidential client: it proves its identity with a client assertion (private_key_jwt), a short JWT it signs about itself with the private key of a registered certificate: iss and sub are its own client ID, aud is Entra's token endpoint, exp is minutes away, plus a jti; x5t#S256 is the certificate's thumbprint so Entra can pick the right public key. It is signed, not encrypted, contains no secret and says nothing about the user, and a copy is useful only at that token endpoint until exp. PKCE stays anyway, because client authentication does not stop code injection: an attacker slips a code stolen from Mia into his own session's callback, and the BFF redeems it with perfectly valid credentials; only the verifier filed under that session's state fails to match. RFC 9700 therefore recommends PKCE for confidential clients too (with the OIDC nonce as an alternative); Entra does not require it. In Entra the platform of the redirect URI decides how a code may be redeemed: a code for a \"Single-page application\" URI may only be redeemed cross-origin from a browser (AADSTS9002327), so the BFF's callback belongs under \"Web\".",
        "de": "Das BFF ist ein Confidential Client: Es weist sich mit einer Client Assertion (private_key_jwt) aus, einem kurzen JWT, das es mit dem privaten Schlüssel eines registrierten Zertifikats über sich selbst signiert: iss und sub sind seine eigene Client-ID, aud ist der Token-Endpunkt von Entra, exp liegt Minuten entfernt, dazu eine jti; x5t#S256 ist der Fingerabdruck des Zertifikats, damit Entra den richtigen öffentlichen Schlüssel wählt. Sie ist signiert, nicht verschlüsselt, enthält kein Secret und sagt nichts über die Person, und eine Kopie taugt nur an diesem Token-Endpunkt bis exp. PKCE bleibt trotzdem, weil Client-Authentisierung keine Code Injection stoppt: Ein Angreifer schiebt einen Mia gestohlenen Code in den Callback seiner eigenen Session, und das BFF löst ihn mit völlig gültigen Credentials ein; nur der Verifier, der unter dem state dieser Session liegt, passt nicht. Darum empfiehlt RFC 9700 PKCE auch für Confidential Clients (mit der OIDC-nonce als Alternative); Entra verlangt es nicht. Bei Entra bestimmt die Plattform der Redirect-URI, wie ein Code eingelöst werden darf: Ein Code für eine URI unter \"Single-page application\" darf nur Cross-Origin aus einem Browser eingelöst werden (AADSTS9002327), darum gehört der Callback des BFF unter \"Web\"."
      },
      "pitfalls": [
        {
          "en": "\"With a certificate PKCE is redundant\" or \"PKCE hashes the code\": the certificate does not tell which sign-in a code belongs to, and PKCE hashes the verifier, not the code.",
          "de": "\"Mit Zertifikat ist PKCE überflüssig\" oder \"PKCE hasht den Code\": Das Zertifikat sagt nicht, zu welcher Anmeldung ein Code gehört, und PKCE hasht den Verifier, nicht den Code."
        },
        {
          "en": "\"The assertion carries Mia's identity or an encrypted secret\": it is about the client only (sub = client ID) and is merely signed.",
          "de": "\"Die Assertion trägt Mias Identität oder ein verschlüsseltes Secret\": Sie handelt nur vom Client (sub = Client-ID) und ist bloss signiert."
        }
      ],
      "takeaway": {
        "en": "Client assertion = \"I am the BFF\" (proof of key possession, short-lived, bound to the token endpoint); PKCE = \"this code belongs to the sign-in this session started\"; a confidential client needs both, registered under \"Web\".",
        "de": "Client Assertion = \"Ich bin das BFF\" (Nachweis des Schlüsselbesitzes, kurzlebig, an den Token-Endpunkt gebunden); PKCE = \"dieser Code gehört zur Anmeldung, die diese Session gestartet hat\"; ein Confidential Client braucht beides, registriert unter \"Web\"."
      },
      "deep": {
        "en": "1. Step 3: the BFF creates PKCE, state and nonce and files them under the new session. 2. Step 9: it posts code, code_verifier and client_assertion to the token endpoint, server to server and without an Origin header. 3. Step 10: Entra picks the certificate by x5t#S256, checks the signature, then the PKCE hash. 4. Code injection: the attacker's session at the BFF has its own verifier; the injected code belongs to Mia's challenge, so step 10 fails although the assertion is valid. 5. Misconfiguration: if the callback is registered under \"Single-page application\", Entra refuses the server-side redemption with AADSTS9002327; a missing certificate instead fails as invalid_client (AADSTS700027). Later refresh requests are authenticated with a new assertion again; PKCE plays no part in them.",
        "de": "1. Schritt 3: Das BFF erzeugt PKCE, state und nonce und legt sie unter der neuen Session ab. 2. Schritt 9: Es schickt Code, code_verifier und client_assertion an den Token-Endpunkt, von Server zu Server und ohne Origin-Header. 3. Schritt 10: Entra wählt das Zertifikat über x5t#S256, prüft die Signatur, dann den PKCE-Hash. 4. Code Injection: Die Session des Angreifers beim BFF hat ihren eigenen Verifier; der eingeschleuste Code gehört zu Mias Challenge, also scheitert Schritt 10, obwohl die Assertion gültig ist. 5. Fehlkonfiguration: Ist der Callback unter \"Single-page application\" registriert, lehnt Entra das Einlösen auf dem Server mit AADSTS9002327 ab; ein fehlendes Zertifikat scheitert dagegen als invalid_client (AADSTS700027). Spätere Refresh-Anfragen werden wieder mit einer neuen Assertion ausgewiesen; PKCE spielt dabei keine Rolle."
      },
      "lab": [
        {
          "flow": "bff",
          "step": 3
        }
      ],
      "source": "RFC 7523 §3; RFC 9700 §2.1.1, §4.5; RFC 10017 §6.1.3.1; MS Learn: Certificate credentials; MS Learn: Auth code flow; Entra-Fehlerreferenz"
    },
    "L3": {
      "title": {
        "en": "Each cookie attribute closes one specific gap",
        "de": "Jedes Cookie-Attribut schliesst eine bestimmte Lücke"
      },
      "core": {
        "en": "HttpOnly hides the cookie from scripts, injected ones included, but the browser still attaches it to the app's own requests, fetch() included; that is what makes the BFF work. Secure means the browser sends the cookie only over HTTPS; it does not encrypt the stored value, and it matters even if the server redirects every http:// request, because the browser decides which cookies to attach when it sends the request, before any redirect arrives. The __Host-Http- prefix, like __Host-, is enforced by the browser: the cookie must be Secure, have Path=/ and no Domain, otherwise it is not stored at all; that pins it to exactly this host, so no other subdomain can receive or overwrite it (session fixation). SameSite limits sending the cookie on requests other sites trigger; Lax still sends it on top-level navigations with safe methods such as a normal link, and subdomains of example.com count as the same site. The lab follows RFC 10017: the prefix __Host-Http- (only the server may set the cookie) and SameSite=Strict.",
        "de": "HttpOnly verbirgt das Cookie vor Scripts, auch vor eingeschleusten, aber der Browser hängt es weiterhin an die eigenen Anfragen der App, auch an fetch(); genau darauf beruht das BFF. Secure heisst, der Browser schickt das Cookie nur über HTTPS; den gespeicherten Wert verschlüsselt es nicht, und es zählt auch, wenn der Server jede http://-Anfrage umleitet, weil der Browser beim Absenden der Anfrage entscheidet, welche Cookies mitgehen, bevor ein Redirect ankommt. Das Präfix __Host-Http- setzt der Browser wie __Host- durch: Das Cookie muss Secure sein, Path=/ haben und keine Domain, sonst wird es gar nicht gespeichert; das bindet es an genau diesen Host, keine andere Subdomain kann es also erhalten oder überschreiben (Session Fixation). SameSite schränkt das Mitschicken bei Anfragen ein, die fremde Websites auslösen; Lax schickt es bei Seitenwechseln mit sicheren Methoden wie einem normalen Link weiterhin mit, und Subdomains von example.com gelten als dieselbe Website. Das Lab folgt RFC 10017: Präfix __Host-Http- (nur der Server darf das Cookie setzen) und SameSite=Strict."
      },
      "pitfalls": [
        {
          "en": "\"Secure encrypts the value\" or \"HttpOnly keeps the cookie off fetch() calls\": Secure only restricts the transport, and HttpOnly only hides the value from scripts.",
          "de": "\"Secure verschlüsselt den Wert\" oder \"HttpOnly hält das Cookie von fetch()-Aufrufen fern\": Secure schränkt nur den Transport ein, und HttpOnly verbirgt nur den Wert vor Scripts."
        },
        {
          "en": "\"Domain=example.com just widens who receives it, or SameSite blocks the subdomain\": the browser rejects a __Host-Http- cookie with Domain, and SameSite treats subdomains as the same site.",
          "de": "\"Domain=example.com erweitert nur, wer es erhält, oder SameSite blockt die Subdomain\": Der Browser lehnt ein __Host-Http--Cookie mit Domain ab, und SameSite behandelt Subdomains als dieselbe Website."
        }
      ],
      "takeaway": {
        "en": "HttpOnly against reading by script, Secure against plain-text transport, __Host-Http- against other subdomains and script, SameSite against cross-site requests; none of them stops the app's own requests from carrying the cookie.",
        "de": "HttpOnly gegen Lesen durch Script, Secure gegen Klartext-Transport, __Host-Http- gegen andere Subdomains und Script, SameSite gegen Anfragen fremder Websites; keines hindert die eigenen Anfragen der App daran, das Cookie mitzunehmen."
      },
      "deep": {
        "en": "Three tempting changes to `__Host-Http-session=…; Path=/; Secure; HttpOnly; SameSite=Strict` (step 13): 1. Add Domain=example.com so reports.example.com can share the session: the browser refuses to store the cookie, the sign-in silently breaks; without the prefix every subdomain, including a forgotten one, would get the session. Sharing a session across apps needs a different design, for example each app signing in through Entra SSO. 2. Drop Secure \"because we redirect to https\": on café Wi-Fi an attacker makes Mia's browser load http://expenses.example.com/… (for example via an image) and reads the cookie from that plain-text request; HSTS additionally stops the browser from using http:// at all. Dropping Secure also kills the __Host-Http- prefix. 3. Treat the session ID as harmless: it is a bearer credential for the BFF; whoever presents it acts as Mia.",
        "de": "Drei verlockende Änderungen an `__Host-Http-session=…; Path=/; Secure; HttpOnly; SameSite=Strict` (Schritt 13): 1. Domain=example.com ergänzen, damit reports.example.com die Session mitbenutzt: Der Browser speichert das Cookie nicht, die Anmeldung bricht stillschweigend; ohne Präfix bekäme jede Subdomain, auch eine vergessene, die Session. Eine gemeinsame Session über Apps braucht ein anderes Design, etwa dass sich jede App über Entra-SSO anmeldet. 2. Secure streichen, \"weil wir auf https umleiten\": Im WLAN eines Cafés lässt ein Angreifer Mias Browser http://expenses.example.com/… laden (etwa über ein Bild) und liest das Cookie aus dieser Klartext-Anfrage; HSTS verhindert zusätzlich, dass der Browser überhaupt http:// verwendet. Ohne Secure fällt auch das Präfix __Host-Http- weg. 3. Die Session-ID für harmlos halten: Sie ist gegenüber dem BFF ein Inhaber-Nachweis; wer sie vorzeigt, handelt als Mia."
      },
      "lab": [
        {
          "flow": "bff",
          "step": 13
        }
      ],
      "source": "RFC 6265bis; RFC 6797; RFC 10017 §6.1.3.2"
    },
    "L4": {
      "title": {
        "en": "Ambient cookies need CSRF protection; SameSite plus a custom header",
        "de": "Automatisch mitgeschickte Cookies brauchen CSRF-Schutz; SameSite plus eigener Header"
      },
      "core": {
        "en": "CSRF exploits ambient credentials, anything the browser adds by itself: a page on another site can make Mia's browser send a request to expenses.example.com, the browser attaches the session cookie, and the BFF sees an authenticated request Mia never intended. A bearer token is added only by the app's own code, which another site can neither run nor read, so the SPA of flow 1 needed no CSRF protection. The attacker can make the browser send, but cannot read the response. SameSite helps against other sites, but not against a same-site subdomain (for example a taken-over blog.example.com), and Lax still sends the cookie on top-level GET navigations. The lab's BFF therefore also requires a custom header (X-CSRF: 1): a link or form cannot carry custom headers, and a cross-origin fetch() with one first needs a CORS preflight, which the BFF refuses, so the real request is never sent; the app's own JavaScript is same-origin and needs no preflight.",
        "de": "CSRF nutzt Nachweise, die der Browser von selbst mitschickt: Eine Seite einer anderen Website kann Mias Browser eine Anfrage an expenses.example.com schicken lassen, der Browser fügt das Session-Cookie an, und das BFF sieht eine angemeldete Anfrage, die Mia nie wollte. Ein Bearer Token fügt nur der eigene Code der App an, den eine fremde Website weder ausführen noch lesen kann; darum brauchte die SPA aus Ablauf 1 keinen CSRF-Schutz. Der Angreifer kann den Browser senden lassen, die Antwort aber nicht lesen. SameSite hilft gegen andere Websites, aber nicht gegen eine Subdomain derselben Website (etwa ein übernommenes blog.example.com), und Lax schickt das Cookie bei Seitenwechseln per GET weiterhin mit. Das BFF im Lab verlangt darum zusätzlich einen eigenen Header (X-CSRF: 1): Ein Link oder Formular kann keine eigenen Header tragen, und ein Cross-Origin-fetch() mit einem solchen braucht zuerst einen CORS-Preflight, den das BFF ablehnt; die eigentliche Anfrage wird also nie geschickt; das eigene JavaScript der App ist Same-Origin und braucht keinen Preflight."
      },
      "pitfalls": [
        {
          "en": "\"The X-CSRF header works because its value is secret or signed\": the value is a constant 1; the protection comes entirely from the browser's CORS rules (that would be an anti-forgery token, a different technique).",
          "de": "\"Der Header X-CSRF wirkt, weil sein Wert geheim oder signiert ist\": Der Wert ist fest 1; der Schutz kommt ganz aus den CORS-Regeln des Browsers (das wäre ein Anti-Forgery-Token, eine andere Technik)."
        },
        {
          "en": "\"SameSite=Lax blocks every request that starts on another site\": Lax makes an exception for top-level navigations with safe methods, so a state-changing GET is unprotected by it.",
          "de": "\"SameSite=Lax blockt jede Anfrage, die auf einer anderen Website beginnt\": Lax macht eine Ausnahme für Seitenwechsel mit sicheren Methoden, ein zustandsändernder GET ist also nicht geschützt."
        }
      ],
      "takeaway": {
        "en": "Cookies travel by themselves, bearer tokens do not; so a cookie session needs CSRF protection: SameSite against other sites, a custom header that forces a CORS preflight against everything else, and no state changes on GET.",
        "de": "Cookies reisen von selbst, Bearer Tokens nicht; darum braucht eine Cookie-Session CSRF-Schutz: SameSite gegen fremde Websites, einen eigenen Header, der einen CORS-Preflight erzwingt, gegen alles andere, und keine Zustandsänderung per GET."
      },
      "deep": {
        "en": "An old endpoint approves with GET /api/reports/4711/approve, and an attacker mails Mia a link to it: 1. Mia clicks; with SameSite=Lax (the lab uses Strict) a top-level GET navigation carries the cookie. 2. A link cannot add X-CSRF, so the BFF rejects the request; this single check is all that stops it. 3. HTTP defines GET as safe (no state change); this endpoint breaks that, which is why Lax does not help. 4. Fix: make it a POST; then Lax keeps the cookie off cross-site requests and the header check is a second layer. 5. Variant: a page on a taken-over blog.example.com (same site) tries fetch() with X-CSRF; the browser sends a preflight first, the BFF refuses it, and nothing is sent.",
        "de": "Ein alter Endpunkt gibt per GET /api/reports/4711/approve frei, und ein Angreifer schickt Mia per Mail einen Link darauf: 1. Mia klickt; mit SameSite=Lax (das Lab nutzt Strict) nimmt ein Seitenwechsel per GET das Cookie mit. 2. Ein Link kann X-CSRF nicht anfügen, darum lehnt das BFF die Anfrage ab; diese eine Prüfung ist alles, was sie stoppt. 3. HTTP definiert GET als sicher (keine Zustandsänderung); dieser Endpunkt verletzt das, darum hilft Lax nicht. 4. Lösung: POST daraus machen; dann hält Lax das Cookie bei Anfragen fremder Websites zurück, und die Header-Prüfung ist eine zweite Schicht. 5. Variante: Eine Seite auf einem übernommenen blog.example.com (dieselbe Website) versucht fetch() mit X-CSRF; der Browser schickt zuerst einen Preflight, das BFF lehnt ab, und nichts wird gesendet."
      },
      "lab": [
        {
          "flow": "bff",
          "step": 13
        }
      ],
      "source": "RFC 10017 §6.1.3.3, §6.1.3.3.1, §6.1.3.3.2; RFC 6750 §5.3; RFC 6265bis; RFC 9110 §9.2.1; Fetch Standard"
    },
    "L5": {
      "title": {
        "en": "The browser gets a cookie and data, the BFF holds the tokens and calls the API",
        "de": "Der Browser bekommt ein Cookie und Daten, das BFF hält die Tokens und ruft die API auf"
      },
      "core": {
        "en": "The browser only ever talks to the BFF on its own origin, with the session cookie; it never holds a token. The BFF holds the tokens on the server, looks up the session for each request, and is the only party that calls the API with Authorization: Bearer. The API sees exactly the same kind of request as from the SPA in flow 1: it validates the token (signature, iss, aud, exp) and then decides on the role; it knows nothing about the BFF's session and would not accept the cookie. The answer travels back the same way, and the browser receives data, nothing else. Because the session is only a pointer to server state, the BFF can end it at any moment (on sign-out the copied cookie points nowhere), whereas a copied JWT access token stays usable at a locally validating API until exp.",
        "de": "Der Browser spricht immer nur mit dem BFF auf dem eigenen Origin, mit dem Session-Cookie; er hält nie ein Token. Das BFF hält die Tokens auf dem Server, sucht bei jeder Anfrage die Session und ist die einzige Partei, die die API mit Authorization: Bearer aufruft. Die API sieht genau dieselbe Art Anfrage wie von der SPA in Ablauf 1: Sie prüft das Token (Signatur, iss, aud, exp) und entscheidet dann über die Rolle; die Session des BFF kennt sie nicht, und das Cookie würde sie nicht annehmen. Die Antwort reist auf demselben Weg zurück, und der Browser bekommt Daten, sonst nichts. Weil die Session nur ein Verweis auf einen Zustand auf dem Server ist, kann das BFF sie jederzeit beenden (nach dem Abmelden zeigt ein kopiertes Cookie ins Leere), während ein kopiertes JWT-Access-Token bei einer lokal prüfenden API bis exp nutzbar bleibt."
      },
      "pitfalls": [
        {
          "en": "\"Let the BFF return the access token to save a hop; a JS variable or the HttpOnly session protects it\": a token in a response body is readable by any script on the page and usable from anywhere until exp, and azpacr does not bind it to a machine.",
          "de": "\"Das BFF soll das Access Token zurückgeben, um einen Hop zu sparen; eine JS-Variable oder die HttpOnly-Session schützt es\": Ein Token in einem Antwort-Body kann jedes Script auf der Seite lesen und bis exp von überall verwenden, und azpacr bindet es nicht an einen Rechner."
        },
        {
          "en": "\"Signing out ends everything, or a copied cookie lives until its expiry date\": sign-out does not recall issued access tokens, and whether a session ID still means anything is decided by the BFF, not the browser.",
          "de": "\"Abmelden beendet alles, oder ein kopiertes Cookie lebt bis zu seinem Ablaufdatum\": Abmelden holt ausgestellte Access Tokens nicht zurück, und ob eine Session-ID noch etwas bedeutet, entscheidet das BFF, nicht der Browser."
        }
      ],
      "takeaway": {
        "en": "Browser ↔ BFF with a cookie, BFF ↔ API with a bearer token; the token never leaves the server, and the session puts revocation in one place you control.",
        "de": "Browser ↔ BFF mit Cookie, BFF ↔ API mit Bearer Token; das Token verlässt den Server nie, und die Session legt den Widerruf an eine Stelle, die man selbst kontrolliert."
      },
      "deep": {
        "en": "Mia clicks \"Reports\": 1. Step 14: the app's JavaScript calls GET /api/reports on its own origin; the browser adds the cookie. 2. The BFF finds Mia's session and her access token on the server. 3. Step 15: the BFF calls the Expenses API with Authorization: Bearer. 4. Step 16: the API validates the token and finds Expenses.Approver. 5. Steps 17–18: the API returns the reports to the BFF, which passes only the data to the browser. Contrast with infostealer malware: in flow 1 it would copy the access token, usable until exp; with the BFF it copies the cookie value, which works only as long as the BFF keeps the session.",
        "de": "Mia klickt auf \"Spesen\": 1. Schritt 14: Das JavaScript der App ruft GET /api/reports auf dem eigenen Origin auf; der Browser fügt das Cookie an. 2. Das BFF findet Mias Session und ihr Access Token auf dem Server. 3. Schritt 15: Das BFF ruft die Expenses API mit Authorization: Bearer auf. 4. Schritt 16: Die API prüft das Token und findet Expenses.Approver. 5. Schritte 17–18: Die API gibt die Spesen an das BFF zurück, das nur die Daten an den Browser weiterreicht. Vergleich mit Infostealer-Malware: In Ablauf 1 kopierte sie das Access Token, nutzbar bis exp; mit dem BFF kopiert sie den Cookie-Wert, der nur so lange funktioniert, wie das BFF die Session behält."
      },
      "lab": [
        {
          "flow": "bff",
          "step": 11
        }
      ],
      "source": "RFC 10017 §5.1.1, §5.1.2, §6.1, §6.1.2, §6.1.4; RFC 9068 §4; MS Learn: Access tokens"
    }
  },
  "questions": [
    {
      "id": "BFF-01",
      "objective": "L1",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "Example Corp has moved the expenses app from the SPA of flow 1 to a BFF. A week later an attacker manages to inject JavaScript into the expenses page (XSS) while Mia has it open. What can the injected script still do?",
        "de": "Example Corp hat die Spesen-App von der SPA aus Ablauf 1 auf ein BFF umgestellt. Eine Woche später gelingt es einem Angreifer, JavaScript in die Spesen-Seite einzuschleusen (XSS), während Mia sie offen hat. Was kann das eingeschleuste Script noch tun?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Read the session cookie through document.cookie and replay it later from the attacker's own server.",
            "de": "Das Session-Cookie über document.cookie auslesen und später vom eigenen Server des Angreifers aus wiederverwenden."
          },
          "whyNot": {
            "en": "the cookie is HttpOnly, so document.cookie does not show it.",
            "de": "Das Cookie ist HttpOnly, document.cookie zeigt es nicht."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "Send requests to /api/… through the BFF as Mia for as long as the page and the session are open.",
            "de": "Anfragen an /api/… über das BFF als Mia schicken, solange die Seite und die Session offen sind."
          },
          "correct": true
        },
        {
          "key": "C",
          "text": {
            "en": "Ask the BFF for Mia's access token and then call the Expenses API directly from anywhere.",
            "de": "Das BFF nach Mias Access Token fragen und dann die Expenses API von überall direkt aufrufen."
          },
          "whyNot": {
            "en": "the BFF never hands out tokens; it only returns data.",
            "de": "Das BFF gibt nie Tokens heraus, nur Daten."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "Nothing that matters: once no token is in the browser, XSS has no way to act as Mia.",
            "de": "Nichts von Bedeutung: Sobald kein Token im Browser liegt, kann XSS nicht mehr als Mia handeln."
          },
          "whyNot": {
            "en": "the session cookie is sent automatically with every request from the tab, so the script can act through it.",
            "de": "Das Session-Cookie wird bei jeder Anfrage aus dem Tab automatisch mitgeschickt, das Script kann also darüber handeln."
          }
        }
      ],
      "explanation": {
        "en": "The BFF removes tokens from the browser, so XSS cannot steal a token and use it elsewhere, but it does not remove the session. Script running in Mia's tab can call the BFF like the app's own code does, and the browser attaches the cookie, so the attacker acts as Mia while the page is open (\"proxying requests via the user's browser\"). Preventing XSS (CSP, escaping, dependency hygiene) therefore stays necessary.",
        "de": "Das BFF entfernt die Tokens aus dem Browser, XSS kann also kein Token stehlen und anderswo einsetzen, aber die Session bleibt. Script in Mias Tab kann das BFF genauso aufrufen wie der eigene Code der App, und der Browser fügt das Cookie an; der Angreifer handelt also als Mia, solange die Seite offen ist (\"Proxying requests via the user's browser\"). XSS zu verhindern (CSP, Escaping, saubere Abhängigkeiten) bleibt darum nötig."
      },
      "lab": [
        {
          "flow": "bff",
          "step": 13
        }
      ],
      "source": "RFC 10017 §5.1.4, §6.1.4"
    },
    {
      "id": "BFF-02",
      "objective": "L2",
      "type": "single",
      "kind": "reasoning",
      "prompt": {
        "en": "The BFF already proves its identity to Entra with a client assertion signed by its certificate. Why does it still send code_challenge and code_verifier (PKCE)?",
        "de": "Das BFF weist sich bei Entra bereits mit einer Client Assertion aus, die mit seinem Zertifikat signiert ist. Warum schickt es trotzdem code_challenge und code_verifier (PKCE)?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "PKCE hashes the authorization code in the redirect, so neither the browser nor its history and extensions ever see the real code.",
            "de": "PKCE hasht den Authorization Code im Redirect, damit weder der Browser noch sein Verlauf oder Erweiterungen je den echten Code sehen."
          },
          "whyNot": {
            "en": "PKCE hashes the verifier, not the code; the code travels in the redirect URL as it is.",
            "de": "PKCE hasht den Verifier, nicht den Code; der Code reist unverändert in der Redirect-URL."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "The client assertion only covers the first token request; PKCE is what authenticates the BFF's later refresh token requests.",
            "de": "Die Client Assertion deckt nur die erste Token-Anfrage ab; PKCE ist das, was das BFF bei späteren Refresh-Anfragen ausweist."
          },
          "whyNot": {
            "en": "refresh requests are authenticated with the client assertion again; PKCE plays no part in them.",
            "de": "Refresh-Anfragen werden wieder mit der Client Assertion authentisiert; PKCE spielt dabei keine Rolle."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "Client authentication does not stop code injection: a stolen code slipped into the BFF's callback is redeemed with valid credentials.",
            "de": "Client-Authentisierung stoppt keine Code Injection: Ein gestohlener, in den Callback des BFF geschleuster Code wird mit gültigen Credentials eingelöst."
          },
          "correct": true
        },
        {
          "key": "D",
          "text": {
            "en": "Entra refuses certificate-based client authentication on the authorization code grant unless the request also carries PKCE.",
            "de": "Entra lehnt zertifikatsbasierte Client-Authentisierung beim Authorization Code Grant ab, wenn die Anfrage nicht auch PKCE enthält."
          },
          "whyNot": {
            "en": "Entra does not require PKCE for confidential web apps; the reason to use it is the attack, not an Entra rule.",
            "de": "Entra verlangt PKCE für Confidential Clients (Web-Apps) nicht; der Grund ist der Angriff, keine Entra-Regel."
          }
        }
      ],
      "explanation": {
        "en": "Client authentication proves *which app* redeems a code; PKCE proves that the code belongs to *the sign-in this session started*. In a code injection attack the attacker starts a session at the BFF and slips a code stolen from Mia into the callback; the BFF itself redeems it, so its certificate is valid and does not help. With PKCE the BFF sends the verifier filed under its own state, which does not match the challenge of Mia's sign-in, and Entra refuses. That is why RFC 9700 recommends PKCE for confidential clients too (it accepts the OpenID Connect nonce as an alternative, but PKCE also covers pure OAuth requests), and why the BFF in the lab redeems the code with both proofs.",
        "de": "Client-Authentisierung beweist, *welche App* einen Code einlöst; PKCE beweist, dass der Code zu *der Anmeldung gehört, die diese Session gestartet hat*. Bei Code Injection startet der Angreifer eine Session beim BFF und schiebt einen Mia gestohlenen Code in den Callback; das BFF löst ihn selbst ein, sein Zertifikat ist also gültig und hilft nicht. Mit PKCE schickt das BFF den Verifier, den es unter seinem eigenen state abgelegt hat; der passt nicht zur Challenge von Mias Anmeldung, und Entra lehnt ab. Darum empfiehlt RFC 9700 PKCE auch für Confidential Clients (als Alternative lässt es die OpenID-Connect-nonce gelten, PKCE deckt aber auch reine OAuth-Anfragen ab), und darum löst das BFF im Lab den Code mit beiden Nachweisen ein."
      },
      "lab": [
        {
          "flow": "bff",
          "step": 3
        }
      ],
      "source": "RFC 9700 §2.1.1, §4.5; RFC 10017 §6.1.3.1"
    },
    {
      "id": "BFF-03",
      "objective": "L2",
      "type": "single",
      "kind": "read",
      "prompt": {
        "en": "This is the decoded client assertion the BFF sends with its token request. What does it prove to Entra, and what limits the damage if someone copies it?",
        "de": "Das ist die decodierte Client Assertion, die das BFF mit seiner Token-Anfrage schickt. Was beweist sie Entra, und was begrenzt den Schaden, wenn jemand sie kopiert?"
      },
      "code": [
        {
          "lang": "text",
          "text": "header:  { \"alg\": \"PS256\", \"typ\": \"JWT\", \"x5t#S256\": \"q3Vf…\" }\npayload: { \"iss\": \"b7d2f4a8-…\", \"sub\": \"b7d2f4a8-…\",\n           \"aud\": \"https://login.microsoftonline.com/8f2c…/oauth2/v2.0/token\",\n           \"jti\": \"5e1c9a…\", \"nbf\": 1797496200, \"exp\": 1797496800 }"
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "That the sender holds the private key of a certificate registered for the BFF; a copy works only at Entra's token endpoint (aud) until exp.",
            "de": "Dass der Absender den privaten Schlüssel eines für das BFF registrierten Zertifikats hält; eine Kopie taugt nur am Token-Endpunkt von Entra (aud) bis exp."
          },
          "correct": true
        },
        {
          "key": "B",
          "text": {
            "en": "That Mia authorized the BFF to act for her; sub carries her identity, and exp ends this delegation after ten minutes, unless it is renewed.",
            "de": "Dass Mia das BFF ermächtigt hat, für sie zu handeln; sub trägt ihre Identität, und exp beendet diese Vollmacht nach zehn Minuten, falls sie nicht erneuert wird."
          },
          "whyNot": {
            "en": "sub is the BFF's client ID, not Mia; the assertion is about the client, not the user.",
            "de": "sub ist die Client-ID des BFF, nicht Mia; die Assertion handelt vom Client, nicht von der Person."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "That the BFF knows its client secret; the secret is encrypted with Entra's public key so only Entra can read it.",
            "de": "Dass das BFF sein Client Secret kennt; das Secret ist mit dem öffentlichen Schlüssel von Entra verschlüsselt, damit nur Entra es lesen kann."
          },
          "whyNot": {
            "en": "nothing is encrypted and no secret is inside; it is signed, and anyone can read the payload.",
            "de": "Nichts ist verschlüsselt und kein Secret enthalten; sie ist signiert, und jeder kann den Inhalt lesen."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "That the request comes from the BFF's registered redirect URI; x5t#S256 is the SHA-256 hash of that URI, which Entra compares.",
            "de": "Dass die Anfrage von der registrierten Redirect-URI des BFF kommt; x5t#S256 ist der SHA-256-Hash dieser URI, den Entra vergleicht."
          },
          "whyNot": {
            "en": "x5t#S256 is the thumbprint of the certificate, used to pick the right public key.",
            "de": "x5t#S256 ist der Fingerabdruck des Zertifikats, damit Entra den richtigen öffentlichen Schlüssel wählt."
          }
        }
      ],
      "explanation": {
        "en": "A client assertion (private_key_jwt) is a JWT the client signs about itself: iss and sub are its own client ID, aud is the token endpoint. Entra picks the registered certificate by x5t#S256 and checks the signature with its public key, which proves possession of the private key without the key ever travelling. Because aud names Entra's token endpoint and exp is minutes away, a captured assertion is of little use (a server may also reject a repeated jti).",
        "de": "Eine Client Assertion (private_key_jwt) ist ein JWT, das der Client über sich selbst signiert: iss und sub sind seine eigene Client-ID, aud ist der Token-Endpunkt. Entra wählt das registrierte Zertifikat über x5t#S256 und prüft die Signatur mit dessen öffentlichem Schlüssel; das beweist den Besitz des privaten Schlüssels, ohne dass der Schlüssel reist. Weil aud den Token-Endpunkt von Entra nennt und exp nur Minuten entfernt ist, nützt eine abgefangene Assertion wenig (ein Server darf zudem eine wiederholte jti ablehnen)."
      },
      "lab": [
        {
          "flow": "bff",
          "step": 9
        }
      ],
      "source": "RFC 7523 §3; MS Learn: Certificate credentials"
    },
    {
      "id": "BFF-04",
      "objective": "L3",
      "type": "multi",
      "kind": "reasoning",
      "prompt": {
        "en": "The BFF sets `Set-Cookie: __Host-Http-session=…; Path=/; Secure; HttpOnly; SameSite=Strict`. Which statements about these attributes are correct? Select all that apply.",
        "de": "Das BFF setzt `Set-Cookie: __Host-Http-session=…; Path=/; Secure; HttpOnly; SameSite=Strict`. Welche Aussagen zu diesen Attributen stimmen? Wähle alle zutreffenden."
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "HttpOnly: no JavaScript on the page, injected script included, can read the value through document.cookie.",
            "de": "HttpOnly: Kein JavaScript auf der Seite, auch kein eingeschleustes, kann den Wert über document.cookie lesen."
          },
          "correct": true
        },
        {
          "key": "B",
          "text": {
            "en": "Secure: the browser encrypts the cookie value in its storage, so malware on the device cannot read it.",
            "de": "Secure: Der Browser verschlüsselt den Cookie-Wert in seinem Speicher, damit Malware auf dem Gerät ihn nicht lesen kann."
          },
          "whyNot": {
            "en": "Secure only means \"send over HTTPS only\"; it says nothing about storage on the device.",
            "de": "Secure heisst nur \"nur über HTTPS schicken\"; über die Ablage auf dem Gerät sagt es nichts."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "HttpOnly: the browser attaches the cookie only to page navigations, never to fetch() calls made by JavaScript.",
            "de": "HttpOnly: Der Browser hängt das Cookie nur an Seitenaufrufe, nie an fetch()-Aufrufe aus JavaScript."
          },
          "whyNot": {
            "en": "HttpOnly hides the value from scripts, but the browser still sends the cookie with fetch() requests to the same site.",
            "de": "HttpOnly verbirgt den Wert vor Scripts, aber der Browser schickt das Cookie bei fetch()-Anfragen an dieselbe Website trotzdem mit."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "__Host-Http- prefix: as with __Host-, the browser accepts the cookie only with Secure, Path=/ and no Domain, so no other subdomain can set or overwrite it.",
            "de": "Präfix __Host-Http-: Wie bei __Host- nimmt der Browser das Cookie nur mit Secure, Path=/ und ohne Domain an, also kann keine andere Subdomain es setzen oder überschreiben."
          },
          "correct": true
        },
        {
          "key": "E",
          "text": {
            "en": "SameSite=Strict: the cookie is never sent with a request started by another subdomain of example.com, such as promo.example.com.",
            "de": "SameSite=Strict: Das Cookie wird nie bei einer Anfrage mitgeschickt, die eine andere Subdomain von example.com auslöst, etwa promo.example.com."
          },
          "whyNot": {
            "en": "SameSite compares sites, not hosts: promo.example.com is the same site as expenses.example.com, so even Strict lets its requests carry the cookie. That is why the BFF also checks X-CSRF.",
            "de": "SameSite vergleicht Websites, nicht Hosts: promo.example.com ist dieselbe Website wie expenses.example.com, also lässt selbst Strict deren Anfragen das Cookie mitnehmen. Darum prüft das BFF zusätzlich X-CSRF."
          }
        }
      ],
      "explanation": {
        "en": "Each attribute closes one specific gap. HttpOnly hides the cookie from scripts (against theft by XSS), Secure keeps it off unencrypted connections, the __Host-Http- prefix pins it to exactly this host (no Domain, Path=/, Secure) and lets only the server set it, and SameSite limits sending it on requests other sites trigger. None of them changes the fact that the browser attaches the cookie to the app's own requests, JavaScript fetch() included; that is what makes the BFF work. The lab follows RFC 10017 §6.1.3.2 here, which recommends SameSite=Strict and the prefix __Host-Http- for a BFF.",
        "de": "Jedes Attribut schliesst eine bestimmte Lücke. HttpOnly verbirgt das Cookie vor Scripts (gegen Diebstahl per XSS), Secure hält es von unverschlüsselten Verbindungen fern, das Präfix __Host-Http- bindet es an genau diesen Host (keine Domain, Path=/, Secure) und lässt es nur vom Server setzen, und SameSite schränkt das Mitschicken bei Anfragen ein, die fremde Websites auslösen. Keines davon ändert, dass der Browser das Cookie an die eigenen Anfragen der App hängt, auch an fetch() aus JavaScript; genau darauf beruht das BFF. Das Lab folgt hier RFC 10017 §6.1.3.2, das für ein BFF SameSite=Strict und das Präfix __Host-Http- empfiehlt."
      },
      "lab": [
        {
          "flow": "bff",
          "step": 13
        }
      ],
      "source": "RFC 10017 §6.1.3.2, §6.1.3.3.1; RFC 6265bis, Cookie-Präfixe, HttpOnly, Secure, SameSite"
    },
    {
      "id": "BFF-05",
      "objective": "L3",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "A second app, reports.example.com, should share Mia's session. A developer changes the BFF's cookie to `__Host-Http-session=…; Domain=example.com; Path=/; Secure; HttpOnly; SameSite=Strict`. What happens?",
        "de": "Eine zweite App, reports.example.com, soll Mias Session mitbenutzen. Eine Entwicklerin ändert das Cookie des BFF zu `__Host-Http-session=…; Domain=example.com; Path=/; Secure; HttpOnly; SameSite=Strict`. Was passiert?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "It works as intended: Domain only widens which hosts receive the cookie, and HttpOnly plus Secure still protect its value.",
            "de": "Es funktioniert wie gewünscht: Domain erweitert nur, welche Hosts das Cookie erhalten, und HttpOnly plus Secure schützen seinen Wert weiterhin."
          },
          "whyNot": {
            "en": "the browser refuses a __Host-Http- cookie with a Domain attribute, and widening the scope is exactly the risk the prefix prevents.",
            "de": "Der Browser verweigert ein __Host-Http--Cookie mit Domain-Attribut, und den Geltungsbereich zu erweitern ist genau das Risiko, das das Präfix verhindert."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "The browser stores it, but SameSite treats reports.example.com as another site, so the cookie never reaches it.",
            "de": "Der Browser speichert es, aber SameSite behandelt reports.example.com als andere Website, das Cookie erreicht sie also nie."
          },
          "whyNot": {
            "en": "subdomains of example.com are the same site for SameSite; the problem is the prefix rule and the wider scope.",
            "de": "Subdomains von example.com gelten für SameSite als dieselbe Website; das Problem sind die Präfix-Regel und der weitere Geltungsbereich."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "The browser rejects it, as __Host-Http- forbids Domain; without the prefix every subdomain could receive and overwrite the session.",
            "de": "Der Browser lehnt es ab, da __Host-Http- eine Domain verbietet; ohne Präfix könnte jede Subdomain die Session erhalten und überschreiben."
          },
          "correct": true
        },
        {
          "key": "D",
          "text": {
            "en": "It works and is harmless, because the cookie holds only a random session ID that means nothing to anyone outside the BFF.",
            "de": "Es funktioniert und ist harmlos, weil das Cookie nur eine zufällige Session-ID enthält, die ausserhalb des BFF niemandem etwas sagt."
          },
          "whyNot": {
            "en": "the session ID is a bearer credential for the BFF: whoever presents it acts as Mia.",
            "de": "Die Session-ID ist ein Inhaber-Nachweis gegenüber dem BFF: Wer sie vorzeigt, handelt als Mia."
          }
        }
      ],
      "explanation": {
        "en": "The __Host-Http- prefix, like __Host-, is a promise the browser enforces: such a cookie must be Secure, have Path=/ and no Domain, otherwise it is not stored at all, so the sign-in would silently break. The deeper point is why the prefix exists: with Domain=example.com every subdomain, including a forgotten or taken-over one, would receive the session cookie and could also set its own value (session fixation). Sharing a session across apps needs a different design, for example each app signing in through Entra SSO.",
        "de": "Das Präfix __Host-Http- ist wie __Host- ein Versprechen, das der Browser durchsetzt: Ein solches Cookie muss Secure sein, Path=/ haben und keine Domain, sonst wird es gar nicht gespeichert, und die Anmeldung bricht stillschweigend. Wichtiger ist, warum es das Präfix gibt: Mit Domain=example.com erhielte jede Subdomain, auch eine vergessene oder übernommene, das Session-Cookie und könnte zudem einen eigenen Wert setzen (Session Fixation). Eine gemeinsame Session über mehrere Apps braucht ein anderes Design, etwa dass sich jede App über Entra-SSO anmeldet."
      },
      "lab": [
        {
          "flow": "bff",
          "step": 13
        }
      ],
      "source": "RFC 6265bis, Cookie-Präfixe; RFC 10017 §6.1.3.2"
    },
    {
      "id": "BFF-06",
      "objective": "L4",
      "type": "single",
      "kind": "contrast",
      "prompt": {
        "en": "In flow 1 the SPA called the Expenses API with `Authorization: Bearer …` and needed no CSRF protection. Why does the BFF, which uses a session cookie, need it?",
        "de": "In Ablauf 1 rief die SPA die Expenses API mit `Authorization: Bearer …` auf und brauchte keinen CSRF-Schutz. Warum braucht ihn das BFF, das ein Session-Cookie verwendet?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Cookies travel over plain HTTP unless configured otherwise, while bearer tokens are always sent over HTTPS by the SPA.",
            "de": "Cookies reisen über unverschlüsseltes HTTP, sofern nicht anders eingestellt, Bearer Tokens schickt die SPA dagegen immer über HTTPS."
          },
          "whyNot": {
            "en": "the session cookie is Secure and the whole app runs on HTTPS; transport is not the issue.",
            "de": "Das Session-Cookie ist Secure, und die ganze App läuft über HTTPS; der Transport ist nicht das Problem."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "The browser adds cookies by itself, even to requests another site triggers; only the app's own code adds a bearer token.",
            "de": "Der Browser fügt Cookies selbst an, auch an Anfragen einer fremden Website; ein Bearer Token fügt nur der eigene Code der App an."
          },
          "correct": true
        },
        {
          "key": "C",
          "text": {
            "en": "A CSRF request could make the BFF send back Mia's access token, which the other site could then read and reuse.",
            "de": "Eine CSRF-Anfrage könnte das BFF dazu bringen, Mias Access Token zurückzuschicken, das die fremde Website dann lesen und nutzen könnte."
          },
          "whyNot": {
            "en": "in CSRF the attacker can make the browser send requests but cannot read the responses, and the BFF never returns tokens anyway.",
            "de": "Bei CSRF kann der Angreifer den Browser Anfragen schicken lassen, die Antworten aber nicht lesen, und das BFF gibt ohnehin nie Tokens heraus."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "Bearer tokens are signed and session cookies are not, so the API can detect forged requests but the BFF cannot.",
            "de": "Bearer Tokens sind signiert und Session-Cookies nicht, darum erkennt die API gefälschte Anfragen, das BFF aber nicht."
          },
          "whyNot": {
            "en": "the session cookie is genuine on a forged request; the problem is not forgery of the credential but that the browser sends the real one.",
            "de": "Bei einer untergeschobenen Anfrage ist das Session-Cookie echt; das Problem ist nicht ein gefälschter Nachweis, sondern dass der Browser den echten mitschickt."
          }
        }
      ],
      "explanation": {
        "en": "CSRF exploits ambient credentials: anything the browser adds automatically. A page on another site can make Mia's browser send a form or request to expenses.example.com, and the browser adds the session cookie, so the BFF sees an authenticated request Mia never intended. A bearer token is held by the SPA and only added by the SPA's own code, which another site can neither run nor read, so there is nothing ambient to abuse.",
        "de": "CSRF nutzt Nachweise aus, die der Browser von selbst mitschickt. Eine Seite einer anderen Website kann Mias Browser ein Formular oder eine Anfrage an expenses.example.com schicken lassen, und der Browser fügt das Session-Cookie an; das BFF sieht eine angemeldete Anfrage, die Mia nie wollte. Ein Bearer Token hält die SPA, und nur deren eigener Code fügt es an, den eine fremde Website weder ausführen noch lesen kann; es gibt also nichts, was automatisch mitreist."
      },
      "lab": [
        {
          "flow": "bff",
          "step": 14
        }
      ],
      "source": "RFC 10017 §6.1.3.3; RFC 6750 §5.3"
    },
    {
      "id": "BFF-07",
      "objective": "L4",
      "type": "single",
      "kind": "read",
      "prompt": {
        "en": "The BFF rejects every /api request that lacks the X-CSRF header. An attacker has taken over a forgotten subdomain, blog.example.com. It is the same site as expenses.example.com, so SameSite does not keep the cookie off. Why does the header still stop a page there from making Mia's browser send the request below?",
        "de": "Das BFF lehnt jede /api-Anfrage ohne den Header X-CSRF ab. Ein Angreifer hat eine vergessene Subdomain übernommen, blog.example.com. Sie gehört zur selben Website wie expenses.example.com, SameSite hält das Cookie also nicht zurück. Warum verhindert der Header trotzdem, dass eine Seite dort Mias Browser die folgende Anfrage schicken lässt?"
      },
      "code": [
        {
          "lang": "text",
          "text": "GET /api/reports HTTP/1.1\nHost: expenses.example.com\nCookie: __Host-Http-session=Zq81…\nX-CSRF: 1"
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "The value 1 is replaced per session by a random secret that the subdomain's page cannot read or guess.",
            "de": "Der Wert 1 wird pro Session durch ein zufälliges Geheimnis ersetzt, das die Seite der Subdomain weder lesen noch erraten kann."
          },
          "whyNot": {
            "en": "that would be an anti-forgery token, a different technique; here the value is a constant 1.",
            "de": "Das wäre ein Anti-Forgery-Token, eine andere Technik; hier ist der Wert fest 1."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "The BFF checks a signature over the header and cookie that only the expenses app's own JavaScript can create.",
            "de": "Das BFF prüft eine Signatur über Header und Cookie, die nur das eigene JavaScript der Spesen-App erzeugen kann."
          },
          "whyNot": {
            "en": "there is no signature; the protection comes entirely from the browser's CORS rules.",
            "de": "Es gibt keine Signatur; der Schutz kommt ganz aus den CORS-Regeln des Browsers."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "A cross-origin request with a custom header needs a CORS preflight first, which the BFF refuses, so it is never sent.",
            "de": "Eine Cross-Origin-Anfrage mit eigenem Header braucht zuerst einen CORS-Preflight, den das BFF ablehnt; sie wird also nie geschickt."
          },
          "correct": true
        },
        {
          "key": "D",
          "text": {
            "en": "Browsers silently remove non-standard headers from requests to other origins, so the header can only come from the same tab.",
            "de": "Browser entfernen nicht standardisierte Header stillschweigend aus Anfragen an andere Origins, der Header kann also nur aus demselben Tab kommen."
          },
          "whyNot": {
            "en": "browsers do not strip such headers; they ask the server first (preflight) and send nothing if it refuses.",
            "de": "Browser entfernen solche Header nicht; sie fragen zuerst den Server (Preflight) und schicken nichts, wenn er ablehnt."
          }
        }
      ],
      "explanation": {
        "en": "SameSite works per site, and every subdomain of example.com is the same site, so the cookie would be attached; this is exactly the case RFC 10017 names as the limit of SameSite. The header is static and not secret; its value lies in what browsers require before sending it. A form post or link cannot carry custom headers, and blog.example.com is a different origin, so a fetch() with the header triggers a CORS preflight that the BFF answers without permission; the real request never leaves the browser. The app's own JavaScript runs on the same origin, needs no preflight and can add the header freely.",
        "de": "SameSite wirkt pro Website, und jede Subdomain von example.com gehört zur selben Website, das Cookie würde also mitgeschickt; genau diesen Fall nennt RFC 10017 als Grenze von SameSite. Der Header ist fest und nicht geheim; sein Wert liegt darin, was Browser verlangen, bevor sie ihn schicken. Ein Formular oder ein Link kann keine eigenen Header tragen, und blog.example.com ist ein anderer Origin, also löst ein fetch() mit dem Header einen CORS-Preflight aus, den das BFF ohne Erlaubnis beantwortet; die eigentliche Anfrage verlässt den Browser nie. Das eigene JavaScript der App läuft auf demselben Origin, braucht keinen Preflight und kann den Header frei setzen."
      },
      "lab": [
        {
          "flow": "bff",
          "step": 14
        }
      ],
      "source": "RFC 10017 §6.1.3.3.1, §6.1.3.3.2; RFC 6454; Fetch Standard"
    },
    {
      "id": "BFF-08",
      "objective": "L5",
      "type": "order",
      "kind": "sequence",
      "prompt": {
        "en": "Mia is signed in and clicks \"Reports\". Put the steps in the order they happen.",
        "de": "Mia ist angemeldet und klickt auf \"Spesen\". Bringe die Schritte in die Reihenfolge, in der sie geschehen."
      },
      "items": [
        {
          "en": "The app's JavaScript calls GET /api/reports on its own origin; the browser adds the session cookie.",
          "de": "Das JavaScript der App ruft GET /api/reports auf dem eigenen Origin auf; der Browser fügt das Session-Cookie an."
        },
        {
          "en": "The BFF looks up the session and finds Mia's access token on the server.",
          "de": "Das BFF sucht die Session und findet Mias Access Token auf dem Server."
        },
        {
          "en": "The BFF calls the Expenses API with Authorization: Bearer and the access token.",
          "de": "Das BFF ruft die Expenses API mit Authorization: Bearer und dem Access Token auf."
        },
        {
          "en": "The API validates the token (signature, iss, aud, exp) and finds the role Expenses.Approver.",
          "de": "Die API prüft das Token (Signatur, iss, aud, exp) und findet die Rolle Expenses.Approver."
        },
        {
          "en": "The API returns the reports to the BFF.",
          "de": "Die API gibt die Spesen an das BFF zurück."
        },
        {
          "en": "The BFF passes only the data on to the browser.",
          "de": "Das BFF reicht nur die Daten an den Browser weiter."
        }
      ],
      "explanation": {
        "en": "The browser only ever talks to the BFF, with a cookie; the BFF translates the session into a bearer token and is the only party that talks to the API. The API sees exactly the same kind of request as in flow 1 and validates the token before it decides on the role. The answer travels back the same way, and the token never leaves the server.",
        "de": "Der Browser spricht immer nur mit dem BFF, mit einem Cookie; das BFF übersetzt die Session in ein Bearer Token und ist die einzige Partei, die mit der API spricht. Die API sieht genau dieselbe Art Anfrage wie in Ablauf 1 und prüft das Token, bevor sie über die Rolle entscheidet. Die Antwort reist auf demselben Weg zurück, und das Token verlässt den Server nie."
      },
      "whyNot": [
        {
          "en": "Putting the API call before the session lookup – the BFF cannot know which token to attach until it has found the session for this cookie.",
          "de": "Den API-Aufruf vor die Session-Suche setzen – das BFF weiss erst, welches Token es anhängen muss, wenn es die Session zu diesem Cookie gefunden hat."
        },
        {
          "en": "Letting the browser call the API directly with the cookie – the API knows nothing about the BFF's session and accepts only bearer tokens.",
          "de": "Den Browser die API direkt mit dem Cookie aufrufen lassen – die API kennt die Session des BFF nicht und akzeptiert nur Bearer Tokens."
        },
        {
          "en": "Deciding on the role before validating – a claim from an unverified token proves nothing.",
          "de": "Über die Rolle vor der Prüfung entscheiden – ein Claim aus einem ungeprüften Token beweist nichts."
        }
      ],
      "lab": [
        {
          "flow": "bff",
          "step": 14
        }
      ],
      "source": "RFC 10017 §6.1"
    },
    {
      "id": "BFF-09",
      "objective": "L5",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "To save a network hop, a developer proposes that the BFF's /api/me endpoint also returns Mia's access token, so the frontend can call the Expenses API directly. How do you assess this?",
        "de": "Um einen Netzwerk-Hop zu sparen, schlägt ein Entwickler vor, dass der Endpunkt /api/me des BFF auch Mias Access Token zurückgibt, damit das Frontend die Expenses API direkt aufrufen kann. Wie beurteilst du das?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "It undoes the pattern: the token is back in the browser, where XSS can copy it and use it anywhere until it expires.",
            "de": "Es hebt das Muster auf: Das Token ist wieder im Browser, wo XSS es kopieren und bis zum Ablauf überall verwenden kann."
          },
          "correct": true
        },
        {
          "key": "B",
          "text": {
            "en": "Acceptable if the frontend keeps the token in a JavaScript variable only, because injected script cannot read variables.",
            "de": "Vertretbar, wenn das Frontend das Token nur in einer JavaScript-Variable hält, weil eingeschleustes Script keine Variablen lesen kann."
          },
          "whyNot": {
            "en": "injected script runs in the same JavaScript context and can read or intercept what the app's code handles (the risk flow 1 has).",
            "de": "Eingeschleustes Script läuft im selben JavaScript-Kontext und kann lesen oder abfangen, was der Code der App verarbeitet (das Risiko von Ablauf 1)."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "Acceptable, because the token says azpacr 2, so the API would refuse it when it is sent from another machine.",
            "de": "Vertretbar, weil im Token azpacr 2 steht und die API es darum ablehnen würde, wenn es von einem anderen Rechner kommt."
          },
          "whyNot": {
            "en": "azpacr only records how the client authenticated to Entra; a plain bearer token works from any machine.",
            "de": "azpacr hält nur fest, wie sich der Client bei Entra ausgewiesen hat; ein gewöhnliches Bearer Token funktioniert von jedem Rechner."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "Acceptable, because the response travels over the same HttpOnly session, which protects the token like the cookie.",
            "de": "Vertretbar, weil die Antwort über dieselbe HttpOnly-Session reist, die das Token wie das Cookie schützt."
          },
          "whyNot": {
            "en": "HttpOnly applies to the cookie only; a token in a JSON body is fully visible to JavaScript.",
            "de": "HttpOnly gilt nur für das Cookie; ein Token in einem JSON-Body ist für JavaScript vollständig sichtbar."
          }
        }
      ],
      "explanation": {
        "en": "The whole point of the BFF is that the browser holds no token; it receives data, nothing else. Once a token is in a response body, any script in the page can read it, send it away and use it from anywhere until exp, because a bearer token is not bound to the browser or the BFF. If latency matters, optimise the BFF's proxying, do not hand out the token.",
        "de": "Der ganze Sinn des BFF ist, dass der Browser kein Token hält; er bekommt Daten, sonst nichts. Steht ein Token in einem Antwort-Body, kann jedes Script in der Seite es lesen, wegschicken und bis exp von überall verwenden, weil ein Bearer Token weder an den Browser noch an das BFF gebunden ist. Wenn die Latenz zählt, optimiert man das Weiterleiten im BFF, statt das Token herauszugeben."
      },
      "lab": [
        {
          "flow": "bff",
          "step": 11
        }
      ],
      "source": "RFC 10017 §5.1.1, §5.1.2, §6.1.4"
    },
    {
      "id": "BFF-10",
      "objective": "L1",
      "type": "single",
      "kind": "contrast",
      "prompt": {
        "en": "A team wants to protect the SPA of flow 1 from XSS without a BFF: it keeps all tokens in a Web Worker, so no script in the page can ever read them. Why does RFC 10017 say this still does not stop an attacker from obtaining tokens, while the BFF does?",
        "de": "Ein Team will die SPA aus Ablauf 1 ohne BFF gegen XSS schützen: Es hält alle Tokens in einem Web Worker, damit kein Script in der Seite sie je lesen kann. Warum stoppt das laut RFC 10017 einen Angreifer trotzdem nicht darin, an Tokens zu kommen, das BFF aber schon?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "A Web Worker shares its memory with the page, so injected script reads the tokens there like any JavaScript variable of the app.",
            "de": "Ein Web Worker teilt seinen Speicher mit der Seite, eingeschleustes Script liest die Tokens dort also genau wie jede JavaScript-Variable der App."
          },
          "whyNot": {
            "en": "a Web Worker runs in its own context and the page can only exchange messages with it; that isolation is real, it just does not help against a new flow.",
            "de": "Ein Web Worker läuft in einem eigenen Kontext, und die Seite kann nur Nachrichten mit ihm austauschen; diese Trennung ist echt, sie hilft nur nicht gegen einen neuen Ablauf."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "Injected script can start its own silent sign-in in a hidden iframe and redeem the code itself; at a BFF it lacks the BFF's key.",
            "de": "Eingeschleustes Script startet in einem versteckten iframe eine eigene stille Anmeldung und löst den Code selbst ein; beim BFF fehlt ihm dessen Nachweis."
          },
          "correct": true
        },
        {
          "key": "C",
          "text": {
            "en": "Entra does not issue tokens to code running in a Web Worker, so the app must fall back to localStorage, which injected script can read.",
            "de": "Entra stellt Code, der in einem Web Worker läuft, keine Tokens aus, die App muss also auf localStorage ausweichen, das eingeschleustes Script lesen kann."
          },
          "whyNot": {
            "en": "where the app stores tokens is its own choice; Entra neither knows nor cares.",
            "de": "Wo die App Tokens ablegt, entscheidet sie selbst; Entra weiss davon nichts."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "The BFF encrypts the tokens before it hands them to the browser; a Web Worker has no key store and has to keep them unencrypted.",
            "de": "Das BFF verschlüsselt die Tokens, bevor es sie dem Browser übergibt; ein Web Worker hat keinen eigenen Schlüsselspeicher und muss sie unverschlüsselt halten."
          },
          "whyNot": {
            "en": "the BFF never hands tokens to the browser, encrypted or not; the browser only gets a session cookie.",
            "de": "Das BFF gibt dem Browser nie Tokens, weder verschlüsselt noch unverschlüsselt; der Browser bekommt nur ein Session-Cookie."
          }
        }
      ],
      "explanation": {
        "en": "The attacker does not need the app's tokens: Mia still has a session at Entra, so injected script on the app's origin can run a new authorization code flow (with its own PKCE) in a hidden iframe, wherever the browser still lets that iframe reach the session, catch the code and redeem it at the token endpoint like the SPA does. That yields fresh tokens, refresh token included, no matter where the app keeps its own; RFC 10017 calls this \"acquisition and extraction of new tokens\" and states that even completely isolated storage cannot address it. With the BFF the client is confidential: a code is only redeemable with the BFF's private key, so script in the page is left with proxying requests through the BFF while the page is open.",
        "de": "Der Angreifer braucht die Tokens der App gar nicht: Mia hat weiterhin eine Sitzung bei Entra, also kann eingeschleustes Script auf dem Origin der App in einem versteckten iframe einen neuen Authorization Code Flow (mit eigenem PKCE) starten, sofern der Browser dem iframe diese Sitzung noch zugänglich macht, den Code abfangen und ihn wie die SPA am Token-Endpunkt einlösen. Das ergibt frische Tokens samt Refresh Token, egal wo die App ihre eigenen aufbewahrt; RFC 10017 nennt das \"Acquisition and Extraction of New Tokens\" und hält fest, dass auch ein vollständig isolierter Speicher dagegen nicht hilft. Beim BFF ist der Client vertraulich: Ein Code lässt sich nur mit dem privaten Schlüssel des BFF einlösen, dem Script in der Seite bleibt also nur, Anfragen über das BFF zu schicken, solange die Seite offen ist."
      },
      "lab": [
        {
          "flow": "bff",
          "step": 9
        }
      ],
      "source": "RFC 10017 §5.1.3, §6.1.4, §8, §8.3"
    },
    {
      "id": "BFF-11",
      "objective": "L2",
      "type": "single",
      "kind": "diagnose",
      "prompt": {
        "en": "Example Corp moves the expenses app to the BFF but keeps the app registration of flow 1: the BFF's callback was added as a redirect URI under the platform \"Single-page application\". The BFF's token request (code, code_verifier, client_assertion) fails with the answer below. What is the cause?",
        "de": "Example Corp stellt die Spesen-App auf das BFF um, behält aber die App-Registrierung aus Ablauf 1: Der Callback des BFF wurde als Redirect-URI unter der Plattform \"Single-page application\" eingetragen. Die Token-Anfrage des BFF (code, code_verifier, client_assertion) scheitert mit der Antwort unten. Was ist die Ursache?"
      },
      "code": [
        {
          "lang": "text",
          "text": "\"error_codes\": [9002327],\n\"error_description\": \"AADSTS9002327: Tokens issued for the 'Single-Page Application'\n                      client-type may only be redeemed via cross-origin requests.\""
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "The BFF's certificate is not uploaded yet, so Entra cannot tell it is a confidential client and applies the SPA rules instead.",
            "de": "Das Zertifikat des BFF ist noch nicht hochgeladen, darum erkennt Entra keinen Confidential Client und wendet die SPA-Regeln an."
          },
          "whyNot": {
            "en": "a missing certificate makes the client assertion fail (invalid_client, AADSTS700027); how the code may be redeemed comes from the redirect URI's platform.",
            "de": "Ein fehlendes Zertifikat lässt die Client Assertion scheitern (invalid_client, AADSTS700027); wie der Code eingelöst werden darf, ergibt sich aus der Plattform der Redirect-URI."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "In Entra every code must be redeemed by the browser, so the page has to call the token endpoint with fetch() and pass the tokens on.",
            "de": "Bei Entra muss jeder Code vom Browser eingelöst werden, die Seite muss also den Token-Endpunkt per fetch() aufrufen und die Tokens weitergeben."
          },
          "whyNot": {
            "en": "confidential clients redeem codes server to server; that is the point of the BFF.",
            "de": "Confidential Clients lösen Codes von Server zu Server ein; genau darum geht es beim BFF."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "The code was issued for a SPA redirect URI, so it may only be redeemed by a browser; the callback belongs under \"Web\".",
            "de": "Der Code wurde für eine SPA-Redirect-URI ausgestellt und darf nur vom Browser eingelöst werden; der Callback gehört unter \"Web\"."
          },
          "correct": true
        },
        {
          "key": "D",
          "text": {
            "en": "The BFF has to enable CORS: the token endpoint only accepts its request once the BFF answers with Access-Control-Allow-Origin.",
            "de": "Das BFF muss CORS aktivieren: Der Token-Endpunkt nimmt seine Anfrage erst an, wenn das BFF mit Access-Control-Allow-Origin antwortet."
          },
          "whyNot": {
            "en": "CORS is enforced by browsers for their own requests; a server-to-server request involves no CORS at all.",
            "de": "CORS setzen Browser für ihre eigenen Anfragen durch; eine Anfrage von Server zu Server hat mit CORS nichts zu tun."
          }
        }
      ],
      "explanation": {
        "en": "In Entra the platform of the redirect URI decides how a code may be redeemed (Entra-specific). A code for a \"Single-page application\" URI may only be redeemed cross-origin, from a browser that sends an Origin header; the BFF redeems it server to server without Origin, so Entra refuses. Registered under \"Web\", the callback's code is redeemed from the server, where the BFF as a confidential client proves itself with the client assertion and gets tokens that say azpacr 2. Adding a fake Origin header on the server would be no fix: the registration would still describe a browser app.",
        "de": "Bei Entra bestimmt die Plattform der Redirect-URI, wie ein Code eingelöst werden darf (Entra-spezifisch). Ein Code für eine URI unter \"Single-page application\" darf nur Cross-Origin eingelöst werden, von einem Browser, der einen Origin-Header schickt; das BFF löst ihn von Server zu Server ohne Origin ein, also lehnt Entra ab. Mit dem Callback unter \"Web\" wird der Code auf dem Server eingelöst, wo sich das BFF als Confidential Client mit der Client Assertion ausweist und Tokens mit azpacr 2 bekommt. Ein gefälschter Origin-Header auf dem Server wäre keine Lösung: Die Registrierung beschriebe weiterhin eine Browser-App."
      },
      "lab": [
        {
          "flow": "bff",
          "step": 9
        }
      ],
      "source": "Entra-Fehlerreferenz; MS Learn: Auth code flow; MS Learn: Error codes"
    },
    {
      "id": "BFF-12",
      "objective": "L3",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "expenses.example.com answers every http:// request with a redirect to https://. A developer wants to drop Secure from the session cookie (and the __Host-Http- prefix with it): \"No page is ever served over plain HTTP anyway.\" Mia works on café Wi-Fi, where an attacker can read and alter traffic. Why is Secure still needed?",
        "de": "expenses.example.com beantwortet jede http://-Anfrage mit einem Redirect auf https://. Ein Entwickler will Secure beim Session-Cookie streichen (und damit auch das Präfix __Host-Http-): \"Über reines HTTP wird ohnehin nie eine Seite ausgeliefert.\" Mia arbeitet im WLAN eines Cafés, wo ein Angreifer den Verkehr lesen und verändern kann. Warum braucht es Secure trotzdem?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Secure encrypts the cookie value with the site's TLS key, so even a copied value would be useless to anyone except the BFF.",
            "de": "Secure verschlüsselt den Cookie-Wert mit dem TLS-Schlüssel der Website, damit selbst ein kopierter Wert für alle ausser dem BFF wertlos ist."
          },
          "whyNot": {
            "en": "Secure only restricts which connections carry the cookie; the value itself is not encrypted by the attribute.",
            "de": "Secure schränkt nur ein, über welche Verbindungen das Cookie reist; den Wert selbst verschlüsselt das Attribut nicht."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "Without Secure, scripts on the page could read the cookie again, because HttpOnly only takes effect in combination with Secure.",
            "de": "Ohne Secure könnten Scripts in der Seite das Cookie wieder lesen, weil HttpOnly überhaupt nur zusammen mit Secure wirkt."
          },
          "whyNot": {
            "en": "HttpOnly works on its own; it hides the cookie from scripts regardless of Secure.",
            "de": "HttpOnly wirkt für sich allein; es verbirgt das Cookie vor Scripts, unabhängig von Secure."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "Secure tells the browser to send the cookie only to the BFF's registered IP address, which nobody else on the café Wi-Fi can spoof.",
            "de": "Secure sagt dem Browser, das Cookie nur an die registrierte IP-Adresse des BFF zu schicken, die im WLAN niemand fälschen kann."
          },
          "whyNot": {
            "en": "cookies are bound to host names, not IP addresses, and Secure says nothing about addresses at all.",
            "de": "Cookies sind an Hostnamen gebunden, nicht an IP-Adressen, und Secure sagt über Adressen gar nichts."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "Without Secure the browser adds the cookie to any http:// request to the host, even one an attacker triggers, before a redirect.",
            "de": "Ohne Secure hängt der Browser das Cookie an jede http://-Anfrage an den Host, auch an eine vom Angreifer ausgelöste, vor jedem Redirect."
          },
          "correct": true
        }
      ],
      "explanation": {
        "en": "The redirect is the server's answer, but the browser decides which cookies to attach when it sends the request, before any answer exists. An attacker on the network can make Mia's browser load http://expenses.example.com/… (for example through an image in any unencrypted page) and read the session cookie from that plain-text request; the redirect comes too late. Secure keeps the cookie off every non-HTTPS request, and HSTS additionally stops the browser from using http:// for the host at all. Since the prefix requires Secure, dropping Secure also gives up the binding to exactly this host.",
        "de": "Der Redirect ist die Antwort des Servers, aber welche Cookies mitgehen, entscheidet der Browser beim Absenden der Anfrage, bevor es eine Antwort gibt. Ein Angreifer im Netz kann Mias Browser http://expenses.example.com/… laden lassen (etwa über ein Bild in irgendeiner unverschlüsselten Seite) und das Session-Cookie aus dieser Klartext-Anfrage lesen; der Redirect kommt zu spät. Secure hält das Cookie von jeder Anfrage ohne HTTPS fern, und HSTS verhindert zusätzlich, dass der Browser für den Host überhaupt http:// verwendet. Weil das Präfix Secure verlangt, gibt man mit Secure auch die Bindung an genau diesen Host auf."
      },
      "lab": [
        {
          "flow": "bff",
          "step": 13
        }
      ],
      "source": "RFC 6265bis; RFC 6797"
    },
    {
      "id": "BFF-13",
      "objective": "L4",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "An old endpoint of the BFF approves a report with `GET /api/reports/4711/approve`. An attacker emails Mia a link to exactly this URL on expenses.example.com. Unlike in the lab, the session cookie has SameSite=Lax, as in many existing apps. What happens when Mia clicks the link?",
        "de": "Ein alter Endpunkt des BFF gibt einen Bericht mit `GET /api/reports/4711/approve` frei. Ein Angreifer schickt Mia per Mail einen Link auf genau diese URL auf expenses.example.com. Anders als im Lab hat das Session-Cookie SameSite=Lax, wie in vielen bestehenden Apps. Was passiert, wenn Mia auf den Link klickt?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "The cookie stays off the request, because SameSite=Lax leaves it off every request that starts outside expenses.example.com.",
            "de": "Das Cookie bleibt weg, weil SameSite=Lax es bei jeder Anfrage weglässt, die ausserhalb von expenses.example.com beginnt."
          },
          "whyNot": {
            "en": "that describes Strict; Lax makes an exception for top-level navigations with safe methods.",
            "de": "Das beschreibt Strict; Lax macht eine Ausnahme für Seitenwechsel mit sicheren Methoden."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "The cookie is sent, as it is a top-level GET navigation; only the X-CSRF check stops it, and the endpoint should be a POST.",
            "de": "Das Cookie wird mitgeschickt, da es ein Seitenwechsel per GET ist; nur die X-CSRF-Prüfung stoppt ihn, und der Endpunkt gehört auf POST."
          },
          "correct": true
        },
        {
          "key": "C",
          "text": {
            "en": "The cookie is sent, but HttpOnly keeps the browser from attaching it to requests that Mia did not type into the address bar herself.",
            "de": "Das Cookie wird mitgeschickt, aber HttpOnly hält den Browser davon ab, es an Anfragen zu hängen, die Mia nicht selbst eingetippt hat."
          },
          "whyNot": {
            "en": "HttpOnly only hides the cookie from scripts; the browser attaches it to requests regardless of who started them.",
            "de": "HttpOnly verbirgt das Cookie nur vor Scripts; der Browser hängt es an Anfragen, egal wer sie ausgelöst hat."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "The cookie is sent, and the BFF cannot tell this click from Mia's own clicks, so no check on the server could ever stop it.",
            "de": "Das Cookie wird mitgeschickt, und das BFF kann diesen Klick nicht von Mias eigenen unterscheiden, keine Prüfung auf dem Server könnte ihn also stoppen."
          },
          "whyNot": {
            "en": "the X-CSRF check is exactly such a check: a navigation from a link cannot carry a custom header.",
            "de": "Die X-CSRF-Prüfung ist genau eine solche Prüfung: Ein Seitenwechsel über einen Link kann keinen eigenen Header tragen."
          }
        }
      ],
      "explanation": {
        "en": "Lax deliberately still sends the cookie on top-level navigations with safe methods such as GET, so that links from mail or other sites do not land Mia signed out. HTTP defines GET as safe (no state change); an endpoint that approves on GET breaks that assumption, and Lax then offers no protection at all. The lab's BFF rejects /api calls without the X-CSRF header, and a link cannot add headers, so the click fails; but the endpoint then rests on a single check. As a POST, Lax keeps the cookie off cross-site requests and the header check becomes a second layer. With the lab's SameSite=Strict the click would arrive without the cookie at all.",
        "de": "Lax schickt das Cookie bei Seitenwechseln mit sicheren Methoden wie GET absichtlich weiterhin mit, damit Mia über Links aus Mails oder von anderen Websites nicht abgemeldet ankommt. HTTP definiert GET als sicher (keine Zustandsänderung); ein Endpunkt, der per GET freigibt, verletzt diese Annahme, und Lax schützt dann gar nicht. Das BFF des Labs lehnt /api-Aufrufe ohne den Header X-CSRF ab, und ein Link kann keine Header anfügen, der Klick scheitert also; der Endpunkt hängt dann aber an einer einzigen Prüfung. Als POST hält Lax das Cookie bei Anfragen von fremden Websites zurück, und die Header-Prüfung wird zur zweiten Schicht. Mit SameSite=Strict wie im Lab käme der Klick gar ohne Cookie an."
      },
      "lab": [
        {
          "flow": "bff",
          "step": 13
        }
      ],
      "source": "RFC 6265bis; RFC 9110 §9.2.1; RFC 10017 §6.1.3.3"
    },
    {
      "id": "BFF-14",
      "objective": "L5",
      "type": "single",
      "kind": "contrast",
      "prompt": {
        "en": "Infostealer malware on Mia's laptop copies credentials out of her browser. In flow 1 it would have taken her access token; with the BFF it takes the session cookie's value. Mia notices and signs out, and the BFF deletes her session and its tokens on the server. The Expenses API validates tokens locally and does not use CAE. What can each copy still do?",
        "de": "Infostealer-Malware auf Mias Laptop kopiert Nachweise aus ihrem Browser. In Ablauf 1 hätte sie ihr Access Token erbeutet, mit dem BFF erbeutet sie den Wert des Session-Cookies. Mia bemerkt es und meldet sich ab, und das BFF löscht ihre Session samt Tokens auf dem Server. Die Expenses API prüft Tokens lokal und nutzt kein CAE. Was kann jede Kopie danach noch?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "The cookie copy is useless, its session is gone; the token copy works at the API until exp, since the API checks it locally.",
            "de": "Die Kopie des Cookies ist wertlos, ihre Session ist weg; die Token-Kopie gilt bei der API bis exp, weil die API sie lokal prüft."
          },
          "correct": true
        },
        {
          "key": "B",
          "text": {
            "en": "Neither works any more: signing out ends Mia's session at Entra, which then invalidates every token and cookie issued for her.",
            "de": "Keine funktioniert mehr: Die Abmeldung beendet Mias Sitzung bei Entra, das dann jedes für sie ausgestellte Token und Cookie ungültig macht."
          },
          "whyNot": {
            "en": "signing out does not recall access tokens already issued; an API that validates locally accepts them until exp.",
            "de": "Eine Abmeldung holt bereits ausgestellte Access Tokens nicht zurück; eine API, die lokal prüft, nimmt sie bis exp an."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "The cookie copy works until its own expiry date, since only a browser can delete a cookie; the token copy stops at sign-out.",
            "de": "Die Kopie des Cookies gilt bis zu ihrem eigenen Ablaufdatum, weil nur ein Browser ein Cookie löschen kann; die Token-Kopie endet mit der Abmeldung."
          },
          "whyNot": {
            "en": "the browser's expiry date only matters for the browser; the BFF decides whether a session ID still means anything.",
            "de": "Das Ablaufdatum zählt nur für den Browser; ob eine Session-ID noch etwas bedeutet, entscheidet das BFF."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "The cookie copy works as long as the BFF's refresh token lives; the token copy stops, because the API asks Entra on every call.",
            "de": "Die Kopie des Cookies gilt, solange das Refresh Token des BFF lebt; die Token-Kopie endet, weil die API bei jedem Aufruf Entra fragt."
          },
          "whyNot": {
            "en": "the API does not ask Entra per call; it validates the token locally with cached keys.",
            "de": "Die API fragt Entra nicht bei jedem Aufruf; sie prüft das Token lokal mit zwischengespeicherten Schlüsseln."
          }
        }
      ],
      "explanation": {
        "en": "A session cookie is only a pointer to state on the server, so whoever runs the server can end it at any moment; once the BFF has deleted the session, the copied value points nowhere. A JWT access token carries everything the API needs and is checked with Entra's published keys without asking anyone, so a copy stays usable until exp. Keeping the tokens in the BFF therefore also puts revocation in one place you control. The limit: while the session was still alive, the copied cookie worked from any machine, because a session ID is a bearer credential for the BFF.",
        "de": "Ein Session-Cookie ist nur ein Verweis auf einen Zustand auf dem Server, wer den Server betreibt, kann ihn also jederzeit beenden; hat das BFF die Session gelöscht, zeigt der kopierte Wert ins Leere. Ein JWT-Access-Token trägt alles, was die API braucht, und wird mit den veröffentlichten Schlüsseln von Entra geprüft, ohne jemanden zu fragen; eine Kopie bleibt also bis exp nutzbar. Die Tokens im BFF zu halten, legt darum auch den Widerruf an eine Stelle, die man selbst kontrolliert. Die Grenze: Solange die Session noch lebte, funktionierte das kopierte Cookie von jedem Rechner aus, denn eine Session-ID ist gegenüber dem BFF ein Inhaber-Nachweis."
      },
      "lab": [
        {
          "flow": "bff",
          "step": 12
        }
      ],
      "source": "RFC 10017 §6.1.2; RFC 9068 §4; MS Learn: Access tokens"
    },
    {
      "id": "BFF-15",
      "objective": "L1",
      "type": "single",
      "kind": "diagnose",
      "prompt": {
        "en": "Mia reports that two expense reports were approved in her name, although she never opened them. The BFF's log shows the lines below; Mia's own requests that morning came from the same IP address and session. The session cookie is HttpOnly, and the BFF rejects every /api request without the X-CSRF header. What happened, and which measure addresses it?",
        "de": "Mia meldet, dass zwei Spesenberichte in ihrem Namen genehmigt wurden, obwohl sie sie nie geöffnet hat. Das Log des BFF zeigt die Zeilen unten; Mias eigene Anfragen an diesem Morgen kamen von derselben IP-Adresse und aus derselben Session. Das Session-Cookie ist HttpOnly, und das BFF lehnt jede /api-Anfrage ohne Header X-CSRF ab. Was ist passiert, und welche Massnahme setzt dort an?"
      },
      "code": [
        {
          "lang": "text",
          "text": "10:41:07  POST /api/reports/4711/approve  session=…9f2c  ip=198.51.100.24  origin=https://expenses.example.com  x-csrf=1  → 200\n10:41:07  POST /api/reports/4712/approve  session=…9f2c  ip=198.51.100.24  origin=https://expenses.example.com  x-csrf=1  → 200"
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "The cookie was copied out of Mia's browser and replayed from the attacker's machine; SameSite=Strict on the cookie would stop this.",
            "de": "Das Cookie wurde aus Mias Browser kopiert und vom Rechner des Angreifers aus wiederverwendet; SameSite=Strict am Cookie würde das stoppen."
          },
          "whyNot": {
            "en": "HttpOnly keeps the cookie away from script, the IP address is Mia's own, and SameSite governs cross-site requests, not requests from the app's own page.",
            "de": "HttpOnly hält das Cookie von Script fern, die IP-Adresse ist Mias eigene, und SameSite regelt Cross-Site-Anfragen, nicht Anfragen aus der eigenen Seite der App."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "Another site forged the requests (CSRF), so the X-CSRF check must be broken; repairing that check in the BFF closes the hole.",
            "de": "Eine andere Website hat die Anfragen gefälscht (CSRF), also muss die X-CSRF-Prüfung defekt sein; sie im BFF zu reparieren, schliesst die Lücke."
          },
          "whyNot": {
            "en": "A page on another site cannot add the X-CSRF header without the BFF's CORS consent, and its requests would carry its own Origin; these carry the app's.",
            "de": "Eine Seite einer anderen Website kann den Header X-CSRF ohne CORS-Freigabe des BFF nicht setzen, und ihre Anfragen trügen ihren eigenen Origin; diese tragen den der App."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "Script injected into the expenses page sent them via the BFF; only stopping such script, e.g. with a strict CSP, helps here.",
            "de": "In die Expenses-Seite eingeschleustes Script schickte sie über das BFF; hier hilft nur, solches Script zu verhindern, etwa mit strenger CSP."
          },
          "correct": true
        },
        {
          "key": "D",
          "text": {
            "en": "The BFF leaked Mia's access token to the page; shorter access token lifetimes would limit how long an injected script can use it.",
            "de": "Das BFF hat Mias Access Token an die Seite verraten; kürzere Laufzeiten der Access Tokens würden begrenzen, wie lange ein Script es nutzen kann."
          },
          "whyNot": {
            "en": "The BFF never hands tokens to the browser; the requests went through the BFF, which renews tokens itself, so their lifetime does not limit a script that uses the session.",
            "de": "Das BFF gibt dem Browser nie Tokens; die Anfragen liefen über das BFF, das die Tokens selbst erneuert, ihre Laufzeit begrenzt also kein Script, das die Session benutzt."
          }
        }
      ],
      "explanation": {
        "en": "Same IP address, same session, the expenses app as Origin and a valid X-CSRF header: these requests came from inside the expenses page in Mia's browser. Injected script runs in the app's own context, so it sets the header just like the app's code, and the browser adds the cookie; RFC 10017 notes that such requests are indistinguishable from the app's own. The BFF kept the tokens out of reach, but nothing in the OAuth design stops this client hijacking except keeping malicious code from running in the first place: secure coding, code analysis and a Content Security Policy.",
        "de": "Dieselbe IP-Adresse, dieselbe Session, die Expenses-App als Origin und ein gültiger Header X-CSRF: Diese Anfragen kamen aus der Expenses-Seite in Mias Browser. Eingeschleustes Script läuft im eigenen Kontext der App, also setzt es den Header genau wie der Code der App, und der Browser hängt das Cookie an; RFC 10017 hält fest, dass solche Anfragen von denen der App nicht zu unterscheiden sind. Das BFF hat die Tokens unerreichbar gehalten, aber nichts im OAuth-Design stoppt dieses Client Hijacking, ausser zu verhindern, dass bösartiger Code überhaupt läuft: sichere Programmierung, Code-Analyse und eine Content Security Policy."
      },
      "lab": [
        {
          "flow": "bff",
          "step": 13
        }
      ],
      "source": "RFC 10017 §5.1.4, §6.1.3.3, §6.1.4.1, §6.1.4.2"
    }
  ]
};

export default QUIZ;
