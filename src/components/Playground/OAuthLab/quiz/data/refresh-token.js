// Quiz content (EN/DE): learning objectives, one lesson per objective and the
// question pool. Facts and sources were reviewed; keep both languages in step.
const QUIZ = {
  "id": "refresh-token",
  "prefix": "RT",
  "objectives": [
    {
      "id": "L1",
      "text": {
        "en": "Why short-lived access tokens plus a refresh token: a self-contained JWT can hardly be withdrawn, so its lifetime limits the damage.",
        "de": "Warum kurzlebige Access Tokens plus Refresh Token: Ein selbsttragendes JWT lässt sich kaum zurückziehen, darum begrenzt seine Laufzeit den Schaden."
      }
    },
    {
      "id": "L2",
      "text": {
        "en": "The sequence: 401 invalid_token, the client renews (grant_type=refresh_token) and repeats the call; the API does not talk to Entra along the way.",
        "de": "Der Ablauf: 401 invalid_token, der Client erneuert (grant_type=refresh_token) und wiederholt den Aufruf; die API spricht dabei nicht mit Entra."
      }
    },
    {
      "id": "L3",
      "text": {
        "en": "Claims are worked out again at every renewal: a role change only takes effect with the new access token (option change=role).",
        "de": "Claims werden bei jeder Erneuerung neu berechnet: Eine Rollenänderung wirkt erst mit dem neuen Access Token (Option change=role)."
      }
    },
    {
      "id": "L4",
      "text": {
        "en": "Rotation and lifetime: a new refresh token at every renewal, reuse detection (RFC 9700) vs. Entra's behaviour, the fixed 24 hours for SPA refresh tokens at Entra (option change=old).",
        "de": "Rotation und Laufzeit: neues Refresh Token bei jeder Erneuerung, Wiederverwendungserkennung (RFC 9700) vs. Verhalten von Entra, feste 24 Stunden für SPA-Refresh-Tokens bei Entra (Option change=old)."
      }
    },
    {
      "id": "L5",
      "text": {
        "en": "Revocation and its limits: what \"Revoke sessions\" and a password change do and do not do (access tokens already issued stay valid until exp).",
        "de": "Widerruf und seine Grenzen: was \"Revoke sessions\" und ein Passwortwechsel bewirken und was nicht (bereits ausgestellte Access Tokens bleiben bis exp gültig)."
      }
    }
  ],
  "lessons": {
    "L1": {
      "title": {
        "en": "A JWT cannot be taken back, so its lifetime limits the damage",
        "de": "Ein JWT lässt sich nicht zurückholen, darum begrenzt seine Laufzeit den Schaden"
      },
      "core": {
        "en": "A JWT access token is self-contained: the API validates signature and claims with Entra's public keys and does not ask Entra per request (it only fetches the JWKS now and then). The flip side is that nobody can take an issued token back; whoever holds it can use it until exp. Short access tokens limit that window, and every renewal with the refresh token goes back to Entra, which can then refuse (revoked, expired) or issue updated claims. The refresh token goes only to Entra's token endpoint; it is opaque, and an API must never accept it. Without CAE, the access token lifetime is therefore the only lever for how quickly a revocation takes effect at the API.",
        "de": "Ein JWT-Access-Token ist selbsttragend: Die API prüft Signatur und Claims mit den öffentlichen Schlüsseln von Entra und fragt Entra nicht pro Anfrage (sie holt nur ab und zu die JWKS). Die Kehrseite: Niemand kann ein ausgestelltes Token zurückholen; wer es hat, kann es bis exp benutzen. Kurze Access Tokens begrenzen dieses Fenster, und jede Erneuerung mit dem Refresh Token führt zurück zu Entra, das dann ablehnen (widerrufen, abgelaufen) oder aktualisierte Claims ausstellen kann. Das Refresh Token geht nur an den Token-Endpunkt von Entra; es ist undurchsichtig, und eine API darf es nie annehmen. Ohne CAE ist darum die Laufzeit des Access Tokens der einzige Hebel dafür, wie schnell ein Widerruf bei der API wirkt."
      },
      "pitfalls": [
        {
          "en": "\"The API looks tokens up at Entra\" or \"a fresh JWKS reveals revocations\": the API validates locally, and the JWKS holds only public signing keys, not revoked tokens or users.",
          "de": "\"Die API schlägt Tokens bei Entra nach\" oder \"eine frische JWKS zeigt Widerrufe\": Die API prüft lokal, und die JWKS enthält nur öffentliche Signaturschlüssel, keine widerrufenen Tokens oder Personen."
        },
        {
          "en": "\"Revoke sessions also withdraws issued access tokens\": it stops refresh tokens at Entra; access tokens keep working until exp.",
          "de": "\"Revoke sessions zieht auch ausgestellte Access Tokens zurück\": Es stoppt Refresh Tokens bei Entra; Access Tokens funktionieren bis exp weiter."
        }
      ],
      "takeaway": {
        "en": "Access tokens are checked locally and cannot be recalled, so they live short; the refresh token brings the client back to Entra regularly, where revocation and current claims take effect.",
        "de": "Access Tokens werden lokal geprüft und lassen sich nicht zurückrufen, darum leben sie kurz; das Refresh Token bringt den Client regelmässig zu Entra zurück, wo Widerruf und aktuelle Claims greifen."
      },
      "deep": {
        "en": "Example Corp's CISO wants calls in a leaver's name to stop within 30 minutes: 1. On leaving, an admin disables the account and selects \"Revoke sessions\"; from then on refresh tokens fail. 2. An access token issued just before is still accepted by the API until exp, by default up to about 90 minutes (Entra picks 60 to 90). 3. Without CAE the lever is the lifetime itself: a token lifetime policy can set access tokens anywhere from 10 minutes to one day; refresh token lifetimes are not configurable. 4. With 15 minutes, even a few minutes of clock-skew tolerance keep the window well under 30 minutes. 5. The price is more frequent renewals; Microsoft describes exactly this trade-off.",
        "de": "Die CISO von Example Corp will, dass Aufrufe im Namen einer ausgetretenen Person nach spätestens 30 Minuten aufhören: 1. Beim Austritt sperrt ein Admin das Konto und wählt \"Revoke sessions\"; ab dann scheitern Refresh Tokens. 2. Ein kurz vorher ausgestelltes Access Token nimmt die API bis exp weiter an, standardmässig bis etwa 90 Minuten (Entra wählt 60 bis 90). 3. Ohne CAE ist der Hebel die Laufzeit selbst: Eine Token-Lifetime-Policy kann Access Tokens zwischen 10 Minuten und einem Tag festlegen; die Laufzeit von Refresh Tokens lässt sich nicht einstellen. 4. Mit 15 Minuten bleibt das Fenster auch mit ein paar Minuten Spielraum für Uhrabweichungen klar unter 30 Minuten. 5. Der Preis sind häufigere Erneuerungen; Microsoft beschreibt genau diesen Zielkonflikt."
      },
      "lab": [
        {
          "flow": "refresh-token",
          "step": 1
        }
      ],
      "source": "RFC 6749 §1.5, §10.4; MS Learn: Access tokens; MS Learn: Configurable token lifetimes; MS Learn: Refresh tokens"
    },
    "L2": {
      "title": {
        "en": "401, renew at Entra, repeat once; the API stays out of it",
        "de": "401, bei Entra erneuern, einmal wiederholen; die API bleibt draussen"
      },
      "core": {
        "en": "The API checks exp with its own clock (with a little clock-skew leeway) and, for an expired token, answers 401 with WWW-Authenticate: Bearer error=\"invalid_token\", without asking Entra; it makes no introspection call and never sees the refresh token. The client (MSAL in the SPA) then sends grant_type=refresh_token with its refresh token to Entra's token endpoint, as a public client without a secret; the refresh token is bound to the client it was issued to, and at Entra a SPA's refresh token is only redeemed in a cross-origin browser request (Origin header). Entra builds the new access token from the directory as it is now and returns a new refresh token too; the SPA keeps the newest and repeats the call. In practice MSAL usually renews shortly before exp, so the 401 is seen mainly after sleep or a long pause. A renewal returns a token for the scope requested, so if a 401 persists after one renewal, the client must not loop: renew and retry once.",
        "de": "Die API prüft exp mit ihrer eigenen Uhr (mit etwas Spielraum für Uhrabweichungen) und antwortet bei einem abgelaufenen Token mit 401 und WWW-Authenticate: Bearer error=\"invalid_token\", ohne Entra zu fragen; sie ruft keinen Introspection-Endpunkt auf und sieht das Refresh Token nie. Der Client (MSAL in der SPA) schickt dann grant_type=refresh_token mit seinem Refresh Token an den Token-Endpunkt von Entra, als Public Client ohne Secret; das Refresh Token ist an den Client gebunden, für den es ausgestellt wurde, und bei Entra wird das Refresh Token einer SPA nur in einer Cross-Origin-Anfrage aus dem Browser eingelöst (Origin-Header). Entra baut das neue Access Token aus dem heutigen Stand des Verzeichnisses und gibt auch ein neues Refresh Token zurück; die SPA behält das neueste und wiederholt den Aufruf. In der Praxis erneuert MSAL meist kurz vor exp, die 401 sieht man also vor allem nach dem Ruhezustand oder einer langen Pause. Eine Erneuerung liefert ein Token für den verlangten Scope; bleibt die 401 nach einer Erneuerung, darf der Client nicht in eine Schleife geraten: einmal erneuern und wiederholen."
      },
      "pitfalls": [
        {
          "en": "\"The API renews the token or checks the refresh token at Entra\": the API only sees access tokens and decides locally; renewing is the client's job.",
          "de": "\"Die API erneuert das Token oder prüft das Refresh Token bei Entra\": Die API sieht nur Access Tokens und entscheidet lokal; Erneuern ist Sache des Clients."
        },
        {
          "en": "\"Send the old access token along, or decode the refresh token first\": the grant takes no access token, claims are worked out afresh, and Entra's refresh tokens are encrypted and must not be parsed.",
          "de": "\"Das alte Access Token mitschicken oder das Refresh Token zuerst decodieren\": Der Grant nimmt kein Access Token, Claims werden neu berechnet, und die Refresh Tokens von Entra sind verschlüsselt und dürfen nicht ausgewertet werden."
        }
      ],
      "takeaway": {
        "en": "The API says 401 invalid_token on its own, the client renews at Entra with grant_type=refresh_token and repeats once; if the error_description names something a new token cannot fix, such as the audience, fix the request instead.",
        "de": "Die API sagt selbst 401 invalid_token, der Client erneuert bei Entra mit grant_type=refresh_token und wiederholt einmal; nennt die error_description etwas, das ein neues Token nicht behebt, etwa den Empfänger, korrigiert man die Anfrage."
      },
      "deep": {
        "en": "1. Step 1–2: after 95 minutes the SPA calls GET /reports with access token #1, which has expired. 2. Step 3: the API compares exp with its clock and answers 401 invalid_token (\"The token expired at …\"). 3. Step 4: MSAL posts client_id, grant_type=refresh_token, refresh_token #1 and the scope to Entra, with Origin and no secret. 4. Steps 5–6: Entra checks the refresh token, works out the claims afresh and returns access token #2 and refresh token #2. 5. Steps 7–9: the SPA repeats the call with #2; the API validates it, finds Expenses.Approver and answers 200. Counter-example: if the SPA asks for User.Read, every renewed token has aud Graph, the API's 401 names the audience, and an interceptor that renews on every 401 loops forever; the fix is to request api://a9e3…/Expenses.ReadWrite.",
        "de": "1. Schritt 1–2: Nach 95 Minuten ruft die SPA GET /reports mit Access Token #1 auf, das abgelaufen ist. 2. Schritt 3: Die API vergleicht exp mit ihrer Uhr und antwortet mit 401 invalid_token (\"The token expired at …\"). 3. Schritt 4: MSAL schickt client_id, grant_type=refresh_token, Refresh Token #1 und den Scope an Entra, mit Origin und ohne Secret. 4. Schritte 5–6: Entra prüft das Refresh Token, berechnet die Claims neu und gibt Access Token #2 und Refresh Token #2 zurück. 5. Schritte 7–9: Die SPA wiederholt den Aufruf mit #2; die API prüft es, findet Expenses.Approver und antwortet mit 200. Gegenbeispiel: Verlangt die SPA User.Read, hat jedes erneuerte Token aud Graph, die 401 der API nennt den Empfänger, und ein Interceptor, der bei jeder 401 erneuert, dreht endlos; die Lösung ist, api://a9e3…/Expenses.ReadWrite zu verlangen."
      },
      "lab": [
        {
          "flow": "refresh-token",
          "step": 2
        },
        {
          "flow": "auth-code-pkce",
          "step": 4
        }
      ],
      "source": "RFC 6749 §6, §10.4; RFC 6750 §3, §3.1; RFC 7519 §4.1.4; MS Learn: Refresh tokens; MS Learn: Auth code flow; MS Learn: Acquire and cache tokens with MSAL"
    },
    "L3": {
      "title": {
        "en": "A token is a snapshot; the next one shows the directory as it is now",
        "de": "Ein Token ist eine Momentaufnahme; das nächste zeigt das Verzeichnis, wie es jetzt ist"
      },
      "core": {
        "en": "An access token records the user's claims at the moment it was issued, and the API, which checks it locally, has no way of knowing that something has changed since (assuming the API does not support CAE). At each renewal Entra works out the claims afresh from the directory; the refresh token does not freeze any roles. So a role change takes effect with the first access token issued after it: a removed role disappears from roles, and the API then answers 403 (valid token, missing permission), not 401. MSAL hands out a cached access token as long as it has not expired, and its sessionStorage cache survives a reload, so a page reload alone does not fetch a new token; the next renewal or a request with forceRefresh does. App roles are assigned to users or groups by an admin; they are neither requested through scope nor consented to.",
        "de": "Ein Access Token hält die Claims der Person im Moment der Ausstellung fest, und die API, die es lokal prüft, kann nicht wissen, dass sich seither etwas geändert hat (vorausgesetzt, die API unterstützt CAE nicht). Bei jeder Erneuerung berechnet Entra die Claims neu aus dem Verzeichnis; das Refresh Token friert keine Rollen ein. Eine Rollenänderung wirkt also mit dem ersten Access Token, das danach ausgestellt wird: Eine entzogene Rolle verschwindet aus roles, und die API antwortet dann mit 403 (gültiges Token, fehlende Berechtigung), nicht mit 401. MSAL gibt ein zwischengespeichertes Access Token heraus, solange es nicht abgelaufen ist, und sein Cache im sessionStorage übersteht ein Neuladen; ein Neuladen allein holt also kein neues Token, erst die nächste Erneuerung oder eine Anfrage mit forceRefresh. App-Rollen weist ein Admin Personen oder Gruppen zu; man verlangt sie weder über scope, noch stimmt man ihnen zu."
      },
      "pitfalls": [
        {
          "en": "\"Entra tells the API about the change at once\" or \"the refresh token keeps the roles until a new interactive sign-in\": without CAE the API never hears from Entra, and the refresh token does not freeze claims.",
          "de": "\"Entra meldet der API die Änderung sofort\" oder \"das Refresh Token hält die Rollen bis zur nächsten interaktiven Anmeldung\": Ohne CAE hört die API nie von Entra, und das Refresh Token friert keine Claims ein."
        },
        {
          "en": "\"Request the role via scope or consent to it\": scope requests delegated permissions (scp); roles come only from the admin's assignment.",
          "de": "\"Die Rolle über scope verlangen oder ihr zustimmen\": scope verlangt delegierte Berechtigungen (scp); roles kommt nur aus der Zuweisung durch den Admin."
        }
      ],
      "takeaway": {
        "en": "A role change reaches the API with the next access token Entra issues, not before and not later; until then the old snapshot applies.",
        "de": "Eine Rollenänderung erreicht die API mit dem nächsten Access Token, das Entra ausstellt, nicht vorher und nicht später; bis dahin gilt die alte Momentaufnahme."
      },
      "deep": {
        "en": "With option change=role: 1. At 09:30 Entra issues Mia an access token with Expenses.Approver, valid until about 10:45. 2. At 10:00 an admin removes Mia from sg-expenses-approvers. 3. Until the token expires the API keeps allowing her calls: the token still says Approver. 4. At the next renewal (step 5) Entra works out her claims from the directory; the new access token has no roles. 5. Steps 7–9: the API validates the new token and answers 403. The mirror case: Leo is added at 10:00, but his cached token from 09:30 has no role, so he gets 403 even after a reload until MSAL fetches a new token.",
        "de": "Mit der Option change=role: 1. Um 09:30 stellt Entra Mia ein Access Token mit Expenses.Approver aus, gültig bis etwa 10:45. 2. Um 10:00 entfernt ein Admin Mia aus sg-expenses-approvers. 3. Bis das Token abläuft, erlaubt die API ihre Aufrufe weiter: Das Token sagt noch Approver. 4. Bei der nächsten Erneuerung (Schritt 5) berechnet Entra ihre Claims aus dem Verzeichnis; das neue Access Token hat kein roles. 5. Schritte 7–9: Die API prüft das neue Token und antwortet mit 403. Der Spiegelfall: Leo wird um 10:00 aufgenommen, aber sein zwischengespeichertes Token von 09:30 hat keine Rolle, also erhält er auch nach einem Neuladen 403, bis MSAL ein neues Token holt."
      },
      "lab": [
        {
          "flow": "refresh-token",
          "step": 1,
          "opts": {
            "change": "role"
          }
        }
      ],
      "source": "MS Learn: Access tokens; MS Learn: Continuous access evaluation; MS Learn: Acquire and cache tokens with MSAL; MSAL.js docs: Token lifetimes; MS Learn: App roles; RFC 6750 §3.1"
    },
    "L4": {
      "title": {
        "en": "Strict rotation per RFC 9700 vs. what Entra does for SPAs",
        "de": "Strenge Rotation nach RFC 9700 vs. was Entra bei SPAs tut"
      },
      "core": {
        "en": "RFC 9700 requires refresh tokens of public clients to be either sender-constrained or rotated. With strict rotation the server invalidates a refresh token once used; if the replaced token shows up again, the server cannot tell the client from a thief and revokes the active refresh token as well. Entra issues a new refresh token at every renewal but does not invalidate the old one: the client must discard it itself, and a stolen copy keeps working until the deadline or a revocation. For SPAs Entra protects instead with a fixed lifetime: refresh tokens sent to a redirect URI of type spa expire 24 hours after sign-in, and every refresh token obtained from them carries over that deadline; frequent use does not extend it. After that, renewal fails with invalid_grant, AADSTS700084, and the SPA reruns authorization code + PKCE in a top-level page; thanks to Mia's SSO session she usually sees only a reload, and Entra applies its current rules (MFA, Conditional Access) again.",
        "de": "RFC 9700 verlangt, dass Refresh Tokens von Public Clients entweder sender-gebunden sind oder rotiert werden. Bei strenger Rotation macht der Server ein Refresh Token nach der Nutzung ungültig; taucht das ersetzte Token wieder auf, kann der Server Client und Dieb nicht unterscheiden und widerruft auch das aktive Refresh Token. Entra stellt bei jeder Erneuerung ein neues Refresh Token aus, macht das alte aber nicht ungültig: Der Client muss es selbst verwerfen, und eine gestohlene Kopie funktioniert bis zur Frist oder zu einem Widerruf. Bei SPAs schützt Entra stattdessen mit einer festen Laufzeit: Refresh Tokens, die an eine Redirect-URI vom Typ spa gehen, laufen 24 Stunden nach der Anmeldung ab, und jedes daraus erneuerte Refresh Token übernimmt diese Frist; häufige Nutzung verlängert sie nicht. Danach scheitert die Erneuerung mit invalid_grant, AADSTS700084, und die SPA durchläuft Authorization Code + PKCE erneut in einer ganzen Seite; dank Mias SSO-Sitzung sieht sie meist nur ein Neuladen, und Entra wendet seine aktuellen Regeln (MFA, Conditional Access) erneut an."
      },
      "pitfalls": [
        {
          "en": "\"Entra invalidates refresh token #1 as soon as #2 is issued\" or \"Entra detected reuse\": Entra replaces but does not invalidate, and AADSTS700084 names the fixed SPA lifetime.",
          "de": "\"Entra macht Refresh Token #1 ungültig, sobald #2 ausgestellt ist\" oder \"Entra hat eine Wiederverwendung erkannt\": Entra ersetzt, macht aber nicht ungültig, und AADSTS700084 nennt die feste SPA-Laufzeit."
        },
        {
          "en": "\"A SPA that renews hourly stays signed in forever\" or \"the first refresh token is still valid\": all refresh tokens of one sign-in share the same 24-hour deadline.",
          "de": "\"Eine SPA, die stündlich erneuert, bleibt für immer angemeldet\" oder \"das erste Refresh Token gilt noch\": Alle Refresh Tokens einer Anmeldung teilen dieselbe 24-Stunden-Frist."
        }
      ],
      "takeaway": {
        "en": "RFC 9700: rotate or sender-constrain, and treat reuse of a replaced token as theft; Entra: always a new refresh token, old ones not invalidated, but for SPAs a hard 24-hour limit from sign-in.",
        "de": "RFC 9700: rotieren oder sender-binden und die Wiederverwendung eines ersetzten Tokens als Diebstahl behandeln; Entra: immer ein neues Refresh Token, alte nicht ungültig, aber bei SPAs eine harte 24-Stunden-Grenze ab Anmeldung."
      },
      "deep": {
        "en": "Two pictures: (a) Entra, option change=old: Mia signed in 25 hours ago, MSAL renewed about every hour; at step 5 Entra finds the sign-in behind the refresh token is older than 24 hours and answers 400 invalid_grant, AADSTS700084; the SPA sends the browser through the sign-in flow again (a hidden iframe works only where the browser still allows third-party cookies), gets tokens with a new 24-hour window and repeats the call. (b) Another authorization server with strict rotation: two tabs share one cache in localStorage and both renew with RT-5 within 60 milliseconds; the first gets RT-6, the second use of RT-5 looks like theft, so the server revokes RT-6 and both tabs are signed out. Lesson from (b): never present the same refresh token twice, for example by letting only one tab renew at a time while the others take the result from the shared cache. At Entra the same race is harmless.",
        "de": "Zwei Bilder: (a) Entra, Option change=old: Mia hat sich vor 25 Stunden angemeldet, MSAL hat etwa stündlich erneuert; in Schritt 5 stellt Entra fest, dass die Anmeldung hinter dem Refresh Token älter als 24 Stunden ist, und antwortet mit 400 invalid_grant, AADSTS700084; die SPA schickt den Browser erneut durch den Anmeldeablauf (ein versteckter iframe funktioniert nur, wo der Browser noch Third-Party-Cookies erlaubt), erhält Tokens mit neuem 24-Stunden-Fenster und wiederholt den Aufruf. (b) Ein anderer Autorisierungsserver mit strenger Rotation: Zwei Tabs teilen einen Cache im localStorage und erneuern beide innert 60 Millisekunden mit RT-5; der erste erhält RT-6, die zweite Nutzung von RT-5 sieht wie Diebstahl aus, also widerruft der Server RT-6, und beide Tabs sind abgemeldet. Lehre aus (b): Dasselbe Refresh Token nie zweimal vorlegen, etwa indem nur ein Tab aufs Mal erneuert und die anderen das Ergebnis aus dem gemeinsamen Cache nehmen. Bei Entra ist dasselbe Rennen harmlos."
      },
      "lab": [
        {
          "flow": "refresh-token",
          "step": 6
        },
        {
          "flow": "refresh-token",
          "step": 5,
          "opts": {
            "change": "old"
          }
        }
      ],
      "source": "RFC 9700 §2.2.2, §4.14.2; RFC 6749 §6; MS Learn: Refresh tokens; MS Learn: Auth code flow"
    },
    "L5": {
      "title": {
        "en": "Revoke sessions, password change, sign-out: what each one stops",
        "de": "Revoke sessions, Passwortwechsel, Abmelden: was was stoppt"
      },
      "core": {
        "en": "Entra can stop refresh tokens, but not access tokens that APIs validate locally: those stay valid until exp unless the API supports CAE. \"Revoke sessions\" makes all of the user's refresh tokens and session cookies at Entra useless, so the very next renewal fails. A password change by the user revokes refresh tokens of public clients that came from a password-based sign-in; tokens from passwordless sign-ins and tokens of confidential clients stay alive. Signing out (single sign-out) ends the session cookie at Entra, but refresh tokens of public clients stay alive: it cleans up the user's own browser, not a copy someone else took. In every case the remaining window for an already issued access token is why access tokens are short-lived.",
        "de": "Entra kann Refresh Tokens stoppen, aber keine Access Tokens, die APIs lokal prüfen: Diese bleiben bis exp gültig, ausser die API unterstützt CAE. \"Revoke sessions\" macht alle Refresh Tokens und Sitzungs-Cookies der Person bei Entra unbrauchbar, schon die nächste Erneuerung scheitert also. Ein Passwortwechsel durch die Person widerruft die Refresh Tokens von Public Clients, die aus einer Anmeldung mit Passwort stammen; Tokens aus passwortlosen Anmeldungen und Tokens von Confidential Clients bleiben gültig. Abmelden (Single Sign-out) beendet das Sitzungs-Cookie bei Entra, aber Refresh Tokens von Public Clients bleiben gültig: Es räumt den eigenen Browser der Person auf, nicht eine Kopie, die jemand anderes genommen hat. In jedem Fall ist das Restfenster eines bereits ausgestellten Access Tokens der Grund, warum Access Tokens kurz leben."
      },
      "pitfalls": [
        {
          "en": "\"After Revoke sessions or a password change the access token stops at once\": the API never asks Entra, so it accepts the token until exp.",
          "de": "\"Nach Revoke sessions oder einem Passwortwechsel ist das Access Token sofort tot\": Die API fragt Entra nie, sie nimmt das Token also bis exp an."
        },
        {
          "en": "\"Signing out revokes all refresh tokens\": that is what Revoke sessions does; sign-out only ends the cookie-based session at Entra.",
          "de": "\"Abmelden widerruft alle Refresh Tokens\": Das tut Revoke sessions; Abmelden beendet nur die Cookie-basierte Sitzung bei Entra."
        }
      ],
      "takeaway": {
        "en": "Revocation acts on refresh tokens and sessions at Entra, never on access tokens already in someone's hands; those run until exp unless CAE closes the gap.",
        "de": "Widerruf wirkt auf Refresh Tokens und Sitzungen bei Entra, nie auf Access Tokens, die schon jemand in der Hand hat; diese laufen bis exp, ausser CAE schliesst die Lücke."
      },
      "deep": {
        "en": "Three cases with Mia (API without CAE): 1. Laptop stolen with the SPA open, admin selects \"Revoke sessions\" at 14:00: the thief can call the API until the access token's exp at 15:05, but the next renewal fails. 2. Mia changes her password after signing in with it this morning: her SPA refresh token is revoked, the access token runs until exp, then the SPA sends her to sign in. 3. An attacker copied her refresh token through XSS at 09:00 (sign-in at 08:00), and at 09:30 Mia signs out: the session cookie at Entra is gone, but the copied refresh token keeps working until 08:00 tomorrow, the SPA deadline. To stop it, an admin uses \"Revoke sessions\"; access tokens already issued still run until exp.",
        "de": "Drei Fälle mit Mia (API ohne CAE): 1. Laptop mit offener SPA gestohlen, ein Admin wählt um 14:00 \"Revoke sessions\": Der Dieb kann die API bis zum exp des Access Tokens um 15:05 aufrufen, aber die nächste Erneuerung scheitert. 2. Mia ändert ihr Passwort, nachdem sie sich heute Morgen damit angemeldet hat: Ihr SPA-Refresh-Token wird widerrufen, das Access Token läuft bis exp, dann schickt die SPA sie zur Anmeldung. 3. Ein Angreifer hat um 09:00 per XSS ihr Refresh Token kopiert (Anmeldung um 08:00), und um 09:30 meldet sich Mia ab: Das Sitzungs-Cookie bei Entra ist weg, aber das kopierte Refresh Token funktioniert bis morgen um 08:00, der SPA-Frist. Um es zu stoppen, wählt ein Admin \"Revoke sessions\"; bereits ausgestellte Access Tokens laufen dann noch bis exp."
      },
      "lab": [
        {
          "flow": "refresh-token",
          "step": 5
        }
      ],
      "source": "MS Learn: Refresh tokens; MS Learn: Revoke user access; MS Learn: Continuous access evaluation"
    }
  },
  "questions": [
    {
      "id": "RT-01",
      "objective": "L1",
      "type": "single",
      "kind": "reasoning",
      "prompt": {
        "en": "An architect asks: \"Why not simply give the SPA an access token that lives 24 hours and skip the refresh token?\" What is the strongest reason against it?",
        "de": "Eine Architektin fragt: \"Warum geben wir der SPA nicht einfach ein Access Token, das 24 Stunden lebt, und verzichten auf das Refresh Token?\" Was ist der stärkste Grund dagegen?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "JWT signatures weaken as the signing key ages, so Entra has to re-sign every token about once an hour to keep it trustworthy.",
            "de": "JWT-Signaturen werden mit dem Alter des Signaturschlüssels schwächer, darum muss Entra jedes Token etwa stündlich neu signieren, damit es vertrauenswürdig bleibt."
          },
          "whyNot": {
            "en": "A signature does not wear out; the reason for short lifetimes is that an issued token cannot be revoked.",
            "de": "Eine Signatur nutzt sich nicht ab; der Grund für kurze Laufzeiten ist, dass sich ein ausgestelltes Token nicht widerrufen lässt."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "The API checks the JWT itself and never asks Entra, so an issued token cannot be withdrawn; only its lifetime limits a stolen copy.",
            "de": "Die API prüft das JWT selbst und fragt Entra nie, also lässt sich ein ausgestelltes Token nicht zurückziehen; nur seine Laufzeit begrenzt eine gestohlene Kopie."
          },
          "correct": true
        },
        {
          "key": "C",
          "text": {
            "en": "Short access tokens reduce the load on Entra, because the API then has to look up each incoming token there less often.",
            "de": "Kurze Access Tokens entlasten Entra, weil die API dann jedes eingehende Token seltener dort nachschlagen muss."
          },
          "whyNot": {
            "en": "The API does not look tokens up at Entra at all; it only fetches the JWKS occasionally.",
            "de": "Die API schlägt Tokens gar nicht bei Entra nach; sie holt nur gelegentlich die JWKS."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "The refresh token is the long-lived access token: the API accepts it once the short access token has expired, without asking Entra.",
            "de": "Das Refresh Token ist das langlebige Access Token: Die API akzeptiert es, sobald das kurze Access Token abgelaufen ist, ohne Entra zu fragen."
          },
          "whyNot": {
            "en": "The refresh token is only ever sent to Entra's token endpoint; an API must never accept it, and it is opaque to everyone but Entra.",
            "de": "Das Refresh Token geht nur an den Token-Endpunkt von Entra; eine API darf es nie annehmen, und ausser Entra kann es niemand lesen."
          }
        }
      ],
      "explanation": {
        "en": "A JWT access token is self-contained: the API validates signature and claims with Entra's public keys and has no reason to call Entra per request. The flip side is that nobody can take an issued token back; whoever holds it can use it until exp. Short access tokens limit that window, and each renewal with the refresh token goes back to Entra, which can then refuse (revoked, expired) or issue updated claims.",
        "de": "Ein JWT-Access-Token ist selbsttragend: Die API prüft Signatur und Claims mit den öffentlichen Schlüsseln von Entra und muss Entra pro Anfrage nicht fragen. Die Kehrseite: Niemand kann ein ausgestelltes Token zurückholen; wer es hat, kann es bis exp benutzen. Kurze Access Tokens begrenzen dieses Fenster, und jede Erneuerung mit dem Refresh Token führt zurück zu Entra, das dann ablehnen kann (widerrufen, abgelaufen) oder aktualisierte Claims ausstellt."
      },
      "lab": [
        {
          "flow": "refresh-token",
          "step": 3
        }
      ],
      "source": "RFC 6749 §1.5, §10.4; MS Learn: Access tokens, Refresh tokens"
    },
    {
      "id": "RT-02",
      "objective": "L2",
      "type": "order",
      "kind": "sequence",
      "prompt": {
        "en": "Mia comes back after 95 minutes and clicks Reports. Put the events into the correct order.",
        "de": "Mia kommt nach 95 Minuten zurück und klickt auf Spesenberichte. Bringe die Ereignisse in die richtige Reihenfolge."
      },
      "items": [
        {
          "en": "The SPA calls GET /reports with access token #1, which has expired.",
          "de": "Die SPA ruft GET /reports mit Access Token #1 auf, das abgelaufen ist."
        },
        {
          "en": "The API checks exp itself and answers 401 with WWW-Authenticate: Bearer error=\"invalid_token\".",
          "de": "Die API prüft exp selbst und antwortet mit 401 und WWW-Authenticate: Bearer error=\"invalid_token\"."
        },
        {
          "en": "MSAL sends grant_type=refresh_token with refresh token #1 to Entra's token endpoint.",
          "de": "MSAL schickt grant_type=refresh_token mit Refresh Token #1 an den Token-Endpunkt von Entra."
        },
        {
          "en": "Entra checks the refresh token, works out the claims afresh and returns access token #2 and refresh token #2.",
          "de": "Entra prüft das Refresh Token, berechnet die Claims neu und gibt Access Token #2 und Refresh Token #2 zurück."
        },
        {
          "en": "The SPA keeps only refresh token #2 and repeats GET /reports with access token #2.",
          "de": "Die SPA behält nur Refresh Token #2 und wiederholt GET /reports mit Access Token #2."
        },
        {
          "en": "The API validates access token #2, finds Expenses.Approver in roles and answers 200.",
          "de": "Die API prüft Access Token #2, findet Expenses.Approver in roles und antwortet mit 200."
        }
      ],
      "explanation": {
        "en": "The API only ever sees access tokens and decides locally; the SPA is the one that talks to Entra. The 401 with error=\"invalid_token\" tells the client that a new token may help, so MSAL renews at the token endpoint and the SPA repeats the failed request. In practice MSAL usually renews shortly before exp, so steps 1–2 are skipped; after sleep or a long pause they happen exactly like this.",
        "de": "Die API sieht immer nur Access Tokens und entscheidet lokal; mit Entra spricht die SPA. Die 401 mit error=\"invalid_token\" sagt dem Client, dass ein neues Token helfen kann, darum erneuert MSAL am Token-Endpunkt, und die SPA wiederholt die gescheiterte Anfrage. In der Praxis erneuert MSAL meist kurz vor exp, dann entfallen die Schritte 1–2; nach dem Ruhezustand oder einer langen Pause laufen sie genau so ab."
      },
      "whyNot": [
        {
          "en": "3 before 2 as a reaction of the API – The API never renews tokens and never contacts Entra; only the client holds the refresh token.",
          "de": "3 vor 2 als Reaktion der API – Die API erneuert nie Tokens und kontaktiert Entra nicht; nur der Client hält das Refresh Token."
        },
        {
          "en": "5 before 4 – The SPA cannot repeat the call with a token it does not have yet; retrying with #1 would just produce another 401.",
          "de": "5 vor 4 – Die SPA kann den Aufruf nicht mit einem Token wiederholen, das sie noch nicht hat; ein neuer Versuch mit #1 ergäbe nur wieder 401."
        },
        {
          "en": "6 directly after 2 – The API does not recover on its own: until the SPA has renewed (3–4) and repeated the call with #2 (5), every attempt is refused again.",
          "de": "6 direkt nach 2 – Die API erholt sich nicht von selbst: Bis die SPA erneuert (3–4) und den Aufruf mit #2 wiederholt hat (5), wird jeder Versuch erneut abgelehnt."
        }
      ],
      "lab": [
        {
          "flow": "refresh-token",
          "step": 2
        }
      ],
      "source": "RFC 6749 §6; RFC 6750 §3, §3.1; MS Learn: Auth code flow"
    },
    {
      "id": "RT-03",
      "objective": "L2",
      "type": "single",
      "kind": "read",
      "prompt": {
        "en": "The API sends this response in step 3. How did the API arrive at it?",
        "de": "Die API schickt in Schritt 3 diese Antwort. Wie ist die API dazu gekommen?"
      },
      "code": [
        {
          "lang": "http",
          "text": "HTTP/1.1 401 Unauthorized\nWWW-Authenticate: Bearer error=\"invalid_token\",\n  error_description=\"The token expired at 'Thu, 17 Dec 2026 09:18:00 GMT'\""
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "It sent the token to Entra's introspection endpoint, and Entra reported it as no longer active (active: false).",
            "de": "Sie hat das Token an den Introspection-Endpunkt von Entra geschickt, und Entra hat es als nicht mehr aktiv gemeldet (active: false)."
          },
          "whyNot": {
            "en": "Entra's access tokens are JWTs that APIs validate themselves; this API makes no introspection call.",
            "de": "Die Access Tokens von Entra sind JWTs, die APIs selbst prüfen; diese API ruft keinen Introspection-Endpunkt auf."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "It asked Entra whether Mia's refresh token is still valid and now answers 401 so that the SPA renews it in time.",
            "de": "Sie hat Entra gefragt, ob Mias Refresh Token noch gültig ist, und antwortet nun mit 401, damit die SPA es rechtzeitig erneuert."
          },
          "whyNot": {
            "en": "The API knows nothing about Mia's refresh token; it never sees it.",
            "de": "Die API weiss nichts über Mias Refresh Token; sie sieht es nie."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "It tried to renew the token at Entra's token endpoint on the SPA's behalf, and Entra refused the renewal.",
            "de": "Sie hat versucht, das Token im Auftrag der SPA am Token-Endpunkt von Entra zu erneuern, und Entra hat die Erneuerung abgelehnt."
          },
          "whyNot": {
            "en": "The API does not hold the SPA's refresh token and cannot renew for it; renewing is the client's job.",
            "de": "Die API hält das Refresh Token der SPA nicht und kann nicht für sie erneuern; das Erneuern ist Sache des Clients."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "It compared exp with its own clock in its local validation, allowing a little clock skew, without asking Entra.",
            "de": "Sie hat bei der lokalen Prüfung exp mit der eigenen Uhr verglichen, mit etwas Spielraum für Uhrabweichungen, ohne Entra zu fragen."
          },
          "correct": true
        }
      ],
      "explanation": {
        "en": "Expiry is part of every token check, and it needs nothing but the token and a clock: the API would refuse this token even if Entra were offline. The signature is still fine; the token is simply past exp. Per RFC 6750, invalid_token with status 401 tells the client the token is expired, revoked, malformed or invalid for other reasons, so the client may get a new token and retry.",
        "de": "Der Ablauf gehört zu jeder Token-Prüfung und braucht nichts ausser dem Token und einer Uhr: Die API würde dieses Token auch ablehnen, wenn Entra offline wäre. Die Signatur stimmt weiterhin; das Token ist schlicht nach exp. Nach RFC 6750 sagt invalid_token mit Status 401 dem Client, dass das Token abgelaufen, widerrufen, fehlerhaft oder aus anderen Gründen ungültig ist; der Client darf also ein neues Token holen und es erneut versuchen."
      },
      "lab": [
        {
          "flow": "refresh-token",
          "step": 3
        }
      ],
      "source": "RFC 6750 §3.1; RFC 7519 §4.1.4; MS Learn: Access tokens"
    },
    {
      "id": "RT-04",
      "objective": "L2",
      "type": "single",
      "kind": "read",
      "prompt": {
        "en": "This is the renewal request from step 4. Which statement about it is correct?",
        "de": "Das ist die Erneuerungsanfrage aus Schritt 4. Welche Aussage dazu stimmt?"
      },
      "code": [
        {
          "lang": "http",
          "text": "POST /8f2c6d1e-…/oauth2/v2.0/token\nHost: login.microsoftonline.com\nOrigin: https://expenses.example.com\nContent-Type: application/x-www-form-urlencoded\n\nclient_id=c1a5e7d2-93b4-4f61-8a0e-5d2c7b9f3e14\n&grant_type=refresh_token\n&refresh_token=1.AXkAHm0sj3pLD06cPSpbfh9sk…\n&scope=api%3A%2F%2Fa9e3…%2FExpenses.ReadWrite%20openid%20profile%20offline_access"
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "It goes from the browser to Entra without a secret; Entra accepts the refresh token only from the client it was issued to.",
            "de": "Sie geht ohne Secret direkt vom Browser zu Entra; Entra nimmt das Refresh Token nur vom Client an, für den es ausgestellt wurde."
          },
          "correct": true
        },
        {
          "key": "B",
          "text": {
            "en": "The SPA should add the expired access token as well, so that Entra can copy Mia's claims into the new token.",
            "de": "Die SPA sollte auch das abgelaufene Access Token mitschicken, damit Entra Mias Claims ins neue Token kopieren kann."
          },
          "whyNot": {
            "en": "The grant does not take an access token, and copying old claims is exactly what Entra avoids: claims are worked out afresh.",
            "de": "Der Grant nimmt kein Access Token entgegen, und alte Claims zu kopieren ist genau, was Entra vermeidet: Claims werden neu berechnet."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "The SPA should first decode the refresh token and check its expiry time, to avoid sending a request that is bound to fail.",
            "de": "Die SPA sollte das Refresh Token zuerst decodieren und seine Ablaufzeit prüfen, um keine aussichtslose Anfrage zu schicken."
          },
          "whyNot": {
            "en": "Entra's refresh tokens are encrypted and opaque; clients must not parse them and learn about expiry from the error response.",
            "de": "Die Refresh Tokens von Entra sind verschlüsselt und undurchsichtig; Clients dürfen sie nicht auswerten und erfahren den Ablauf aus der Fehlerantwort."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "The request should go through the Expenses API, because the API sent the 401 and is the one that needs the new token.",
            "de": "Die Anfrage sollte über die Expenses API laufen, weil die API die 401 geschickt hat und selbst das neue Token braucht."
          },
          "whyNot": {
            "en": "The API never holds or redeems the SPA's refresh token; the client renews and then repeats its own call.",
            "de": "Die API hält oder löst das Refresh Token der SPA nie ein; der Client erneuert und wiederholt danach seinen eigenen Aufruf."
          }
        }
      ],
      "explanation": {
        "en": "A SPA is a public client, so the refresh request carries no secret; the refresh token is bound to the client (and user) it was issued to, which is why client_id must match. At Entra, a SPA's refresh token is only redeemed in a cross-origin browser request, which the Origin header shows. Entra then builds the new access token from the current directory, not from the old token.",
        "de": "Eine SPA ist ein Public Client, darum enthält die Erneuerung kein Secret; das Refresh Token ist an den Client (und die Person) gebunden, für den es ausgestellt wurde, darum muss client_id passen. Bei Entra wird das Refresh Token einer SPA nur in einer Cross-Origin-Anfrage aus dem Browser eingelöst, was der Origin-Header zeigt. Entra baut das neue Access Token dann aus dem heutigen Stand des Verzeichnisses, nicht aus dem alten Token."
      },
      "lab": [
        {
          "flow": "refresh-token",
          "step": 4
        }
      ],
      "source": "RFC 6749 §6, §10.4; MS Learn: Refresh tokens; MS Learn: Auth code flow"
    },
    {
      "id": "RT-05",
      "objective": "L3",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "At 10:00 an admin removes Mia from sg-expenses-approvers. The SPA holds an access token issued at 09:30 that expires at 10:45. The Expenses API does not support CAE. What happens to Mia's calls to the API?",
        "de": "Um 10:00 entfernt ein Admin Mia aus sg-expenses-approvers. Die SPA hält ein Access Token, ausgestellt um 09:30, das um 10:45 abläuft. Die Expenses API unterstützt CAE nicht. Was passiert mit Mias Aufrufen an die API?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "They are refused from 10:00 on, because Entra informs the API about the change and the API then rejects the token.",
            "de": "Sie werden ab 10:00 abgelehnt, weil Entra die API über die Änderung informiert und die API das Token darauf ablehnt."
          },
          "whyNot": {
            "en": "That is what CAE provides for supporting APIs; without it the API never hears from Entra.",
            "de": "Das leistet CAE bei APIs, die es unterstützen; ohne CAE hört die API nie von Entra."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "They keep working until Mia signs in interactively again, because the refresh token carries her roles from the original sign-in.",
            "de": "Sie funktionieren weiter, bis sich Mia wieder interaktiv anmeldet, weil das Refresh Token ihre Rollen aus der ursprünglichen Anmeldung trägt."
          },
          "whyNot": {
            "en": "The refresh token does not freeze claims; Entra recomputes them at each renewal.",
            "de": "Das Refresh Token friert keine Claims ein; Entra berechnet sie bei jeder Erneuerung neu."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "They work while the 09:30 token is used; the first token renewed after 10:00 has no roles claim, and the API answers 403.",
            "de": "Sie funktionieren, solange das Token von 09:30 benutzt wird; das erste nach 10:00 erneuerte Token hat keinen Claim roles, die API antwortet 403."
          },
          "correct": true
        },
        {
          "key": "D",
          "text": {
            "en": "After the renewal the API answers 401 invalid_token, and the SPA keeps renewing because it expects a new token to help.",
            "de": "Nach der Erneuerung antwortet die API mit 401 invalid_token, und die SPA erneuert immer wieder, weil sie erwartet, dass ein neues Token hilft."
          },
          "whyNot": {
            "en": "A valid token without the role is a 403 case; 401 would wrongly suggest that a new token helps.",
            "de": "Ein gültiges Token ohne Rolle ist ein Fall für 403; 401 würde fälschlich nahelegen, dass ein neues Token hilft."
          }
        }
      ],
      "explanation": {
        "en": "A token is a snapshot of the moment it was issued: the 09:30 token still says Expenses.Approver, and the API, which checks it locally, has no way of knowing otherwise. At the next renewal Entra works out Mia's claims from the directory as it is now, so the new access token has no roles claim. The API then answers 403: the token is valid, but the permission is gone.",
        "de": "Ein Token ist eine Momentaufnahme seines Ausstellungszeitpunkts: Das Token von 09:30 sagt weiterhin Expenses.Approver, und die API, die es lokal prüft, kann es nicht besser wissen. Bei der nächsten Erneuerung berechnet Entra Mias Claims aus dem heutigen Stand des Verzeichnisses, darum hat das neue Access Token keinen Claim roles. Die API antwortet dann mit 403: Das Token ist gültig, aber die Berechtigung ist weg."
      },
      "lab": [
        {
          "flow": "refresh-token",
          "step": 1,
          "opts": {
            "change": "role"
          }
        }
      ],
      "source": "MS Learn: Access tokens, Continuous access evaluation; RFC 6750 §3.1"
    },
    {
      "id": "RT-06",
      "objective": "L4",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "Mia signed in yesterday at 08:00 and kept the SPA open; MSAL has renewed silently about every hour. Today at 09:00 the renewal fails with invalid_grant, AADSTS700084. What is the cause, and what does the SPA do?",
        "de": "Mia hat sich gestern um 08:00 angemeldet und die SPA offen gelassen; MSAL hat etwa stündlich still erneuert. Heute um 09:00 scheitert die Erneuerung mit invalid_grant, AADSTS700084. Was ist die Ursache, und was tut die SPA?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "The refresh token was revoked because it sat unused for too long; the SPA must ask an admin to restore Mia's revoked sessions first.",
            "de": "Das Refresh Token wurde widerrufen, weil es zu lange unbenutzt war; die SPA muss zuerst einen Admin bitten, Mias widerrufene Sitzungen wiederherzustellen."
          },
          "whyNot": {
            "en": "The SPA used the token every hour, so inactivity is not the cause, and no admin action is needed; a new sign-in solves it.",
            "de": "Die SPA hat das Token stündlich benutzt, Inaktivität ist also nicht die Ursache, und es braucht keinen Admin; eine neue Anmeldung löst es."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "SPA refresh tokens end 24 hours after sign-in, whatever renewals happen; the SPA reruns auth code + PKCE as a full-page redirect.",
            "de": "SPA-Refresh-Tokens enden 24 Stunden nach der Anmeldung, trotz Erneuerungen; die SPA wiederholt Auth Code + PKCE als ganzseitigen Redirect."
          },
          "correct": true
        },
        {
          "key": "C",
          "text": {
            "en": "Entra detected that an old refresh token was used again and revoked the whole token chain; Mia now has to change her password.",
            "de": "Entra hat erkannt, dass ein altes Refresh Token erneut benutzt wurde, und die ganze Token-Kette widerrufen; Mia muss jetzt ihr Passwort ändern."
          },
          "whyNot": {
            "en": "Entra does not do reuse detection on refresh tokens, and AADSTS700084 names the fixed SPA lifetime.",
            "de": "Entra erkennt keine Wiederverwendung von Refresh Tokens, und AADSTS700084 nennt die feste SPA-Laufzeit."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "The SPA should retry with refresh token #1 from yesterday's sign-in, which is still valid because only newer copies expire.",
            "de": "Die SPA sollte es mit Refresh Token #1 von der gestrigen Anmeldung erneut versuchen, das noch gilt, weil nur neuere Kopien ablaufen."
          },
          "whyNot": {
            "en": "All refresh tokens of this sign-in share the same deadline; #1 expired at the same moment.",
            "de": "Alle Refresh Tokens dieser Anmeldung teilen dieselbe Frist; #1 ist im selben Moment abgelaufen."
          }
        }
      ],
      "explanation": {
        "en": "At Entra, refresh tokens sent to a redirect URI of type spa expire 24 hours after sign-in, and every refresh token obtained from them carries over that deadline; frequent use does not extend it. AADSTS700084 says exactly that. The SPA must go through the authorization code flow again in a top-level page (a hidden iframe works only where the browser still allows third-party cookies, and Safari and Firefox block them); thanks to Mia's SSO session at Entra she usually sees nothing but a reload, and Entra applies its current rules (MFA, Conditional Access) again.",
        "de": "Bei Entra laufen Refresh Tokens, die an eine Redirect-URI vom Typ spa gehen, 24 Stunden nach der Anmeldung ab, und jedes daraus erneuerte Refresh Token übernimmt diese Frist; häufige Nutzung verlängert sie nicht. AADSTS700084 sagt genau das. Die SPA muss den Authorization Code Flow erneut in einer ganzen Seite durchlaufen (ein versteckter iframe funktioniert nur, wo der Browser noch Third-Party-Cookies erlaubt, und Safari und Firefox blockieren sie); dank Mias SSO-Sitzung bei Entra sieht sie meist nur ein Neuladen, und Entra wendet seine aktuellen Regeln (MFA, Conditional Access) erneut an."
      },
      "lab": [
        {
          "flow": "refresh-token",
          "step": 5,
          "opts": {
            "change": "old"
          }
        }
      ],
      "source": "MS Learn: Refresh tokens; MS Learn: Auth code flow"
    },
    {
      "id": "RT-07",
      "objective": "L4",
      "type": "multi",
      "kind": "contrast",
      "prompt": {
        "en": "Which statements about refresh token rotation are correct? Select all that apply.",
        "de": "Welche Aussagen über die Rotation von Refresh Tokens stimmen? Wähle alle zutreffenden."
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "RFC 9700 requires refresh tokens for public clients to be either sender-constrained or rotated.",
            "de": "RFC 9700 verlangt, dass Refresh Tokens für Public Clients entweder sender-gebunden sind oder rotiert werden."
          },
          "correct": true
        },
        {
          "key": "B",
          "text": {
            "en": "Entra invalidates refresh token #1 as soon as it issues #2, so a stolen copy of #1 is worthless.",
            "de": "Entra macht Refresh Token #1 ungültig, sobald es #2 ausstellt, darum ist eine gestohlene Kopie von #1 wertlos."
          },
          "whyNot": {
            "en": "Microsoft states that old refresh tokens are not revoked when used; a stolen #1 keeps working until the deadline or a revocation.",
            "de": "Microsoft hält fest, dass alte Refresh Tokens bei der Nutzung nicht widerrufen werden; ein gestohlenes #1 funktioniert bis zur Frist oder zu einem Widerruf weiter."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "With strict rotation, presenting an already replaced refresh token reveals a copy in two hands, so the server revokes the active one.",
            "de": "Bei strenger Rotation verrät ein bereits ersetztes Refresh Token, dass eine Kopie in zwei Händen ist, darum widerruft der Server das aktive."
          },
          "correct": true
        },
        {
          "key": "D",
          "text": {
            "en": "Because every renewal returns a new refresh token, a SPA that renews hourly at Entra stays signed in indefinitely.",
            "de": "Weil jede Erneuerung ein neues Refresh Token liefert, bleibt eine SPA, die bei Entra stündlich erneuert, unbegrenzt angemeldet."
          },
          "whyNot": {
            "en": "For SPAs every new refresh token keeps the original 24-hour deadline; after that a new sign-in is required.",
            "de": "Bei SPAs behält jedes neue Refresh Token die ursprüngliche 24-Stunden-Frist; danach ist eine neue Anmeldung nötig."
          }
        },
        {
          "key": "E",
          "text": {
            "en": "At Entra the SPA has to discard refresh token #1 itself; Entra keeps accepting it until it expires or is revoked.",
            "de": "Bei Entra muss die SPA Refresh Token #1 selbst verwerfen; Entra nimmt es weiter an, bis es abläuft oder widerrufen wird."
          },
          "correct": true
        }
      ],
      "explanation": {
        "en": "RFC 9700 §2.2.2 demands sender-constrained or rotated refresh tokens for public clients (A). With rotation the old token is invalidated; if it shows up again, either the client or an attacker holds a copy, and since the server cannot tell which, it revokes the active refresh token (C). Entra does issue a new refresh token at each use but does not revoke the old one; Microsoft tells clients to delete it (E). Entra's protection for SPAs comes from the fixed 24-hour limit and the binding to browser requests instead.",
        "de": "RFC 9700 §2.2.2 verlangt für Public Clients sender-gebundene oder rotierte Refresh Tokens (A). Bei Rotation wird das alte Token ungültig; taucht es wieder auf, hat entweder der Client oder ein Angreifer eine Kopie, und weil der Server nicht weiss, wer, widerruft er das aktive Refresh Token (C). Entra stellt zwar bei jeder Nutzung ein neues Refresh Token aus, widerruft das alte aber nicht; Microsoft verlangt, dass Clients es löschen (E). Bei SPAs schützt Entra stattdessen mit der festen 24-Stunden-Grenze und der Bindung an Browser-Anfragen."
      },
      "lab": [
        {
          "flow": "refresh-token",
          "step": 6
        },
        {
          "flow": "refresh-token",
          "step": 5,
          "opts": {
            "change": "old"
          }
        }
      ],
      "source": "RFC 9700 §2.2.2, §4.14.2; RFC 6749 §6; MS Learn: Refresh tokens"
    },
    {
      "id": "RT-08",
      "objective": "L5",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "Mia's laptop is stolen with the SPA open. At 14:00 an admin selects \"Revoke sessions\" for Mia. The SPA on the laptop holds an access token that expires at 15:05 and a refresh token. The Expenses API does not support CAE. What can the thief still do?",
        "de": "Mias Laptop wird mit offener SPA gestohlen. Um 14:00 wählt ein Admin für Mia \"Revoke sessions\". Die SPA auf dem Laptop hält ein Access Token, das um 15:05 abläuft, und ein Refresh Token. Die Expenses API unterstützt CAE nicht. Was kann der Dieb noch tun?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Nothing: from 14:00 the API rejects the access token, because Entra has revoked all of Mia's tokens.",
            "de": "Nichts: Ab 14:00 lehnt die API das Access Token ab, weil Entra alle Tokens von Mia widerrufen hat."
          },
          "whyNot": {
            "en": "Entra cannot reach into an API that validates tokens locally; without CAE the access token works until exp.",
            "de": "Entra kann nicht in eine API eingreifen, die Tokens lokal prüft; ohne CAE funktioniert das Access Token bis exp."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "Keep renewing until the refresh token's 24-hour deadline, because \"Revoke sessions\" only ends the browser session at Entra.",
            "de": "Bis zur 24-Stunden-Frist des Refresh Tokens weiter erneuern, weil \"Revoke sessions\" nur die Browser-Sitzung bei Entra beendet."
          },
          "whyNot": {
            "en": "Revocation covers the refresh tokens, not only the session cookie; that is its main purpose.",
            "de": "Der Widerruf erfasst die Refresh Tokens, nicht nur das Sitzungs-Cookie; genau dafür ist er da."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "Call the API until 15:05 and renew once more, because Entra only blocks refresh tokens issued after the revocation.",
            "de": "Die API bis 15:05 aufrufen und noch einmal erneuern, weil Entra nur Refresh Tokens sperrt, die nach dem Widerruf ausgestellt werden."
          },
          "whyNot": {
            "en": "Revocation applies to all refresh tokens issued before it; the very next renewal is refused.",
            "de": "Der Widerruf gilt für alle vorher ausgestellten Refresh Tokens; schon die nächste Erneuerung wird abgelehnt."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "Call the API with the access token until 15:05, but not get new tokens: the refresh token no longer works.",
            "de": "Die API bis 15:05 mit dem Access Token aufrufen, aber keine neuen Tokens holen: Das Refresh Token funktioniert nicht mehr."
          },
          "correct": true
        }
      ],
      "explanation": {
        "en": "\"Revoke sessions\" makes all of the user's refresh tokens (and session cookies) at Entra useless, so the next renewal fails. The access token, however, is checked by the API alone, which never asks Entra and therefore never learns of the revocation; it stays valid until exp. That remaining window is exactly why access tokens are short-lived; CAE closes it for APIs that support it.",
        "de": "\"Revoke sessions\" macht alle Refresh Tokens (und Sitzungs-Cookies) der Person bei Entra unbrauchbar, die nächste Erneuerung scheitert also. Das Access Token prüft aber die API allein; sie fragt Entra nie und erfährt darum nichts vom Widerruf, es bleibt bis exp gültig. Genau wegen dieses Restfensters leben Access Tokens kurz; CAE schliesst es für APIs, die es unterstützen."
      },
      "lab": [
        {
          "flow": "refresh-token",
          "step": 8
        }
      ],
      "source": "MS Learn: Refresh tokens, Revoke user access, Continuous access evaluation"
    },
    {
      "id": "RT-09",
      "objective": "L5",
      "type": "single",
      "kind": "reasoning",
      "prompt": {
        "en": "Mia signed in to Example Expenses with her password this morning. Now she changes her password. Which statement is correct at Entra?",
        "de": "Mia hat sich heute Morgen mit ihrem Passwort bei Example Expenses angemeldet. Jetzt ändert sie ihr Passwort. Welche Aussage stimmt bei Entra?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Her access token and her refresh token both stop working at once, since both were based on the old password.",
            "de": "Ihr Access Token und ihr Refresh Token funktionieren beide sofort nicht mehr, da beide auf dem alten Passwort beruhten."
          },
          "whyNot": {
            "en": "An access token contains nothing about the password and is never re-checked at Entra; it stays valid until exp.",
            "de": "Ein Access Token enthält nichts über das Passwort und wird nie bei Entra nachgeprüft; es bleibt bis exp gültig."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "Nothing changes for the SPA: tokens are independent of the password, and only \"Revoke sessions\" would ever stop them.",
            "de": "Für die SPA ändert sich nichts: Tokens sind unabhängig vom Passwort, und nur \"Revoke sessions\" würde sie stoppen."
          },
          "whyNot": {
            "en": "That would be true for a passwordless (for example passkey) sign-in, but Mia used her password.",
            "de": "Das gälte für eine passwortlose Anmeldung (etwa mit Passkey), aber Mia hat ihr Passwort verwendet."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "Her refresh token is revoked (public client, password sign-in); the access token already issued stays valid until exp.",
            "de": "Ihr Refresh Token wird widerrufen (Public Client, Anmeldung mit Passwort); das bereits ausgestellte Access Token gilt bis exp."
          },
          "correct": true
        },
        {
          "key": "D",
          "text": {
            "en": "Her access token is rejected at once, but the refresh token keeps working until its 24-hour deadline is reached.",
            "de": "Ihr Access Token wird sofort abgelehnt, aber das Refresh Token funktioniert weiter, bis seine 24-Stunden-Frist erreicht ist."
          },
          "whyNot": {
            "en": "It is the other way round: Entra can stop refresh tokens, not access tokens that APIs check themselves.",
            "de": "Es ist umgekehrt: Entra kann Refresh Tokens stoppen, nicht Access Tokens, die APIs selbst prüfen."
          }
        }
      ],
      "explanation": {
        "en": "Microsoft documents that a password change by the user revokes refresh tokens of public clients that came from a password-based sign-in; tokens from passwordless sign-ins and tokens of confidential clients stay alive. Access tokens are unaffected either way, because the API validates them locally until exp. So the SPA keeps working for up to the remaining access token lifetime and then has to send Mia to sign in again.",
        "de": "Microsoft dokumentiert, dass ein Passwortwechsel durch die Person die Refresh Tokens von Public Clients widerruft, die aus einer Anmeldung mit Passwort stammen; Tokens aus passwortlosen Anmeldungen und Tokens von Confidential Clients bleiben gültig. Access Tokens sind so oder so nicht betroffen, weil die API sie bis exp lokal prüft. Die SPA funktioniert also noch für die restliche Laufzeit des Access Tokens und muss Mia dann zur Anmeldung schicken."
      },
      "lab": [
        {
          "flow": "refresh-token",
          "step": 5
        }
      ],
      "source": "MS Learn: Refresh tokens"
    },
    {
      "id": "RT-10",
      "objective": "L1",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "Example Corp's CISO demands: once an employee has left, no call to the Expenses API may succeed in her name more than 30 minutes later. When someone leaves, an admin disables the account and selects \"Revoke sessions\" at once. The API does not support CAE, and token lifetimes are at their defaults. Which additional measure meets the demand?",
        "de": "Die CISO von Example Corp verlangt: Ist eine Mitarbeiterin ausgetreten, darf spätestens 30 Minuten danach kein Aufruf an die Expenses API in ihrem Namen mehr gelingen. Bei einem Austritt sperrt ein Admin sofort das Konto und wählt \"Revoke sessions\". Die API unterstützt CAE nicht, die Token-Laufzeiten sind auf den Standardwerten. Welche zusätzliche Massnahme erfüllt die Forderung?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "None: \"Revoke sessions\" also withdraws the access tokens already issued, so the API refuses them at the next call.",
            "de": "Keine: \"Revoke sessions\" zieht auch die bereits ausgestellten Access Tokens zurück, die API lehnt sie also beim nächsten Aufruf ab."
          },
          "whyNot": {
            "en": "Revocation stops refresh tokens at Entra; the API never asks Entra about access tokens, so they keep working until exp.",
            "de": "Der Widerruf stoppt Refresh Tokens bei Entra; die API fragt Entra nie nach Access Tokens, darum funktionieren diese bis exp weiter."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "Limit the SPA's refresh tokens to 15 minutes, so that the SPA has to go back to Entra and its revocation within that window.",
            "de": "Die Refresh Tokens der SPA auf 15 Minuten begrenzen, damit die SPA innerhalb dieses Fensters zu Entra und dessen Widerruf zurück muss."
          },
          "whyNot": {
            "en": "Refresh token lifetimes cannot be configured at Entra, and an access token issued before would still live up to 90 minutes.",
            "de": "Die Laufzeit von Refresh Tokens lässt sich bei Entra nicht einstellen, und ein vorher ausgestelltes Access Token lebte trotzdem bis zu 90 Minuten."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "Let the API fetch Entra's JWKS every 15 minutes instead of caching it, so that it learns of revocations in time.",
            "de": "Die API die JWKS von Entra alle 15 Minuten holen lassen, statt sie zwischenzuspeichern, damit sie rechtzeitig von Widerrufen erfährt."
          },
          "whyNot": {
            "en": "The JWKS holds Entra's public signing keys, not revoked tokens or users; a fresh copy still validates the old token.",
            "de": "Die JWKS enthält die öffentlichen Signaturschlüssel von Entra, keine widerrufenen Tokens oder Personen; auch eine frische Kopie bestätigt das alte Token."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "A token lifetime policy setting access tokens to 15 minutes; renewing after that fails, as refresh tokens are revoked.",
            "de": "Eine Token-Lifetime-Policy mit 15 Minuten für Access Tokens; danach scheitert die Erneuerung, weil die Refresh Tokens widerrufen sind."
          },
          "correct": true
        }
      ],
      "explanation": {
        "en": "The API checks access tokens on its own, so a token issued just before the revocation stays valid until exp, with the defaults up to 90 minutes. Without CAE the only lever is the lifetime itself: a token lifetime policy can set the access token lifetime anywhere from 10 minutes to one day. With 15 minutes, even the usual few minutes of clock-skew tolerance in the API keep the window well under 30 minutes. Microsoft describes exactly this trade-off: a shorter lifetime shortens how long a client keeps access after the account is disabled, at the price of more frequent renewals.",
        "de": "Die API prüft Access Tokens selbst, also bleibt ein Token, das kurz vor dem Widerruf ausgestellt wurde, bis exp gültig, mit den Standardwerten bis zu 90 Minuten. Ohne CAE ist der einzige Hebel die Laufzeit selbst: Eine Token-Lifetime-Policy kann die Laufzeit von Access Tokens zwischen 10 Minuten und einem Tag festlegen. Mit 15 Minuten bleibt das Fenster auch mit den üblichen paar Minuten Spielraum für Uhrabweichungen in der API klar unter 30 Minuten. Microsoft beschreibt genau diesen Zielkonflikt: Eine kürzere Laufzeit verkürzt, wie lange ein Client nach der Sperre des Kontos noch Zugriff hat, auf Kosten häufigerer Erneuerungen."
      },
      "lab": [
        {
          "flow": "refresh-token",
          "step": 3
        }
      ],
      "source": "MS Learn: Configurable token lifetimes; MS Learn: Access tokens; MS Learn: Refresh tokens"
    },
    {
      "id": "RT-11",
      "objective": "L3",
      "type": "single",
      "kind": "diagnose",
      "prompt": {
        "en": "At 10:00 UTC an admin adds Leo to sg-expenses-approvers. At 10:20 Leo opens Reports in Example Expenses and gets 403 \"Role Expenses.Approver required.\" He reloads the page: 403 again. The access token the SPA sends looks like this, decoded and shortened (iat = 09:30 UTC, exp = 10:50 UTC). What explains it?",
        "de": "Um 10:00 UTC nimmt ein Admin Leo in sg-expenses-approvers auf. Um 10:20 öffnet Leo in Example Expenses die Spesenberichte und erhält 403 \"Role Expenses.Approver required.\" Er lädt die Seite neu: wieder 403. Das Access Token, das die SPA schickt, sieht decodiert und gekürzt so aus (iat = 09:30 UTC, exp = 10:50 UTC). Was erklärt das?"
      },
      "code": [
        {
          "lang": "json",
          "text": "{\n  \"aud\": \"a9e3b4c6-1d2f-4a7e-b8c9-0e1f2a3b4c5d\",\n  \"iat\": 1797499800,\n  \"exp\": 1797504600,\n  \"name\": \"Leo Brandt\",\n  \"scp\": \"Expenses.ReadWrite\",\n  \"ver\": \"2.0\"\n}"
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "The token is from 09:30, before the change, and the reload reused it from MSAL's cache; Entra's next token has the role.",
            "de": "Das Token ist von 09:30, vor der Änderung, und das Neuladen nahm es wieder aus dem Cache von MSAL; das nächste Token hat die Rolle."
          },
          "correct": true
        },
        {
          "key": "B",
          "text": {
            "en": "The refresh token holds the roles from Leo's sign-in; only a new interactive sign-in puts Expenses.Approver into his tokens.",
            "de": "Das Refresh Token hält die Rollen von Leos Anmeldung fest; erst eine neue interaktive Anmeldung bringt Expenses.Approver in seine Tokens."
          },
          "whyNot": {
            "en": "The refresh token does not freeze claims; Entra works them out afresh at every renewal, so no new sign-in is needed.",
            "de": "Das Refresh Token friert keine Claims ein; Entra berechnet sie bei jeder Erneuerung neu, eine neue Anmeldung ist also nicht nötig."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "The SPA has to ask for the role: with Expenses.Approver added to scope, Entra puts it into the next token it issues.",
            "de": "Die SPA muss die Rolle anfordern: Mit Expenses.Approver im Parameter scope setzt Entra sie ins nächste Token, das es ausstellt."
          },
          "whyNot": {
            "en": "scope requests delegated permissions for the app (scp); app roles are assigned to users or groups by an admin and cannot be requested.",
            "de": "Mit scope verlangt man delegierte Berechtigungen für die App (scp); App-Rollen weist ein Admin Personen oder Gruppen zu, anfordern lassen sie sich nicht."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "Leo must consent to Expenses.Approver himself at his next sign-in, because app roles in user tokens need his consent.",
            "de": "Leo muss Expenses.Approver bei seiner nächsten Anmeldung selbst zustimmen, weil App-Rollen in Benutzer-Tokens seine Einwilligung brauchen."
          },
          "whyNot": {
            "en": "App roles are assigned, not consented to; the group membership from 10:00 is all it takes.",
            "de": "App-Rollen werden zugewiesen, nicht per Einwilligung erteilt; die Gruppenmitgliedschaft seit 10:00 genügt."
          }
        }
      ],
      "explanation": {
        "en": "The token was issued at 09:30 and lives until 10:50; it shows Leo as he was then, without roles. MSAL hands out a cached access token as long as it has not expired, and its cache in sessionStorage survives a reload, so the SPA keeps sending the same token. The first token Entra issues after 10:00, at the next renewal or on a request with forceRefresh, is worked out from the directory as it is now and carries Expenses.Approver.",
        "de": "Das Token wurde um 09:30 ausgestellt und lebt bis 10:50; es zeigt Leo, wie er damals war, ohne roles. MSAL gibt ein zwischengespeichertes Access Token heraus, solange es nicht abgelaufen ist, und sein Cache im sessionStorage übersteht ein Neuladen, darum schickt die SPA weiter dasselbe Token. Das erste Token, das Entra nach 10:00 ausstellt, bei der nächsten Erneuerung oder bei einer Anfrage mit forceRefresh, wird aus dem heutigen Stand des Verzeichnisses berechnet und trägt Expenses.Approver."
      },
      "lab": [
        {
          "flow": "refresh-token",
          "step": 1,
          "opts": {
            "change": "role"
          }
        },
        {
          "flow": "auth-code-pkce",
          "step": 16,
          "opts": {
            "user": "leo"
          }
        }
      ],
      "source": "MS Learn: Acquire and cache tokens with MSAL; MSAL.js docs: Token lifetimes; MS Learn: App roles; MS Learn: Access tokens"
    },
    {
      "id": "RT-12",
      "objective": "L2",
      "type": "single",
      "kind": "diagnose",
      "prompt": {
        "en": "A new developer configures Example Expenses to request the scope User.Read. The SPA has an interceptor that answers every 401 by calling acquireTokenSilent with forceRefresh and repeating the call. Mia's browser now shows the loop below, without end. What is the cause?",
        "de": "Ein neuer Entwickler konfiguriert Example Expenses so, dass es den Scope User.Read anfordert. Die SPA hat einen Interceptor, der auf jede 401 mit acquireTokenSilent und forceRefresh reagiert und den Aufruf wiederholt. Mias Browser zeigt nun die folgende Schleife, ohne Ende. Was ist die Ursache?"
      },
      "code": [
        {
          "lang": "text",
          "text": "GET  https://api.expenses.example.com/reports\n     → 401  WWW-Authenticate: Bearer error=\"invalid_token\",\n            error_description=\"The audience 'https://graph.microsoft.com' is invalid\"\nPOST https://login.microsoftonline.com/8f2c6d1e-…/oauth2/v2.0/token\n     grant_type=refresh_token&scope=User.Read%20openid%20profile%20offline_access&…\n     → 200 OK (access_token, refresh_token)\nGET  https://api.expenses.example.com/reports\n     → 401  (same header)\nPOST https://login.microsoftonline.com/8f2c6d1e-…/oauth2/v2.0/token   → 200 OK\n…"
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "The API's clock runs ahead of Entra's, so every new access token already looks expired by the time it arrives at the API.",
            "de": "Die Uhr der API geht gegenüber Entra vor, darum wirkt jedes neue Access Token schon abgelaufen, wenn es dann bei der API ankommt."
          },
          "whyNot": {
            "en": "Clock skew would produce an expiry message, but this one names the audience; a few minutes of leeway also cover small skews.",
            "de": "Eine Uhrabweichung ergäbe eine Meldung zum Ablauf, diese nennt aber den Empfänger; ein paar Minuten Spielraum decken kleine Abweichungen zudem ab."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "The SPA keeps sending refresh token #1, so Entra hands back the same, already rejected access token over and over again.",
            "de": "Die SPA schickt immer wieder Refresh Token #1, darum liefert Entra immer wieder dasselbe, bereits abgelehnte Access Token zurück."
          },
          "whyNot": {
            "en": "Each renewal succeeds and returns a new access token; at Entra even an old refresh token still yields a fresh one, not a copy of a rejected token.",
            "de": "Jede Erneuerung gelingt und liefert ein neues Access Token; bei Entra ergibt sogar ein altes Refresh Token ein frisches, keine Kopie eines abgelehnten Tokens."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "Each renewal asks for User.Read again, so each new token is for Graph too; the SPA must request the API's scope instead.",
            "de": "Jede Erneuerung verlangt wieder User.Read, also ist jedes neue Token wieder für Graph; die SPA muss den Scope der API verlangen."
          },
          "correct": true
        },
        {
          "key": "D",
          "text": {
            "en": "The API should exchange the Graph token at Entra for one with its own audience instead of refusing it with a 401.",
            "de": "Die API sollte das Graph-Token bei Entra gegen eines mit ihrem eigenen Empfänger tauschen, statt es mit 401 abzulehnen."
          },
          "whyNot": {
            "en": "An API accepts only tokens issued for it; the exchange would be OBO, which needs a token addressed to the API as its input, and Graph tokens are for Graph alone.",
            "de": "Eine API nimmt nur Tokens an, die für sie ausgestellt sind; der Tausch wäre OBO, das ein an die API adressiertes Token als Eingabe braucht, und Graph-Tokens sind allein für Graph bestimmt."
          }
        }
      ],
      "explanation": {
        "en": "The error_description names the cause: the token's audience is Microsoft Graph, not the Expenses API. invalid_token with 401 tells a client that a new token may help, which is true for an expired token; but a renewal returns a token for whatever scope is requested, and the SPA keeps asking for User.Read, so every new token has the same wrong audience. The fix is to request api://a9e3…/Expenses.ReadWrite for calls to the API; independently, a client should renew and retry once, never in a loop.",
        "de": "Die error_description nennt die Ursache: Der Empfänger des Tokens ist Microsoft Graph, nicht die Expenses API. invalid_token mit 401 sagt einem Client, dass ein neues Token helfen kann, was bei einem abgelaufenen Token stimmt; eine Erneuerung liefert aber ein Token für den verlangten Scope, und die SPA verlangt weiter User.Read, also hat jedes neue Token denselben falschen Empfänger. Die Lösung ist, für Aufrufe an die API api://a9e3…/Expenses.ReadWrite zu verlangen; unabhängig davon soll ein Client einmal erneuern und wiederholen, nie in einer Schleife."
      },
      "lab": [
        {
          "flow": "refresh-token",
          "step": 2
        },
        {
          "flow": "auth-code-pkce",
          "step": 4
        }
      ],
      "source": "RFC 6750 §3.1; MS Learn: Access tokens; MS Learn: Acquire and cache tokens with MSAL; MS Learn: OBO flow"
    },
    {
      "id": "RT-13",
      "objective": "L4",
      "type": "single",
      "kind": "diagnose",
      "prompt": {
        "en": "Example Corp runs a second SPA against an authorization server that implements strict refresh token rotation with reuse detection, as RFC 9700 describes. Its token cache is in localStorage, which all tabs of the site share, and each tab renews on its own timer. Users with two tabs open are sometimes signed out in both at once. What does this server log show?",
        "de": "Example Corp betreibt eine zweite SPA mit einem Autorisierungsserver, der strenge Rotation von Refresh Tokens mit Wiederverwendungserkennung umsetzt, wie RFC 9700 sie beschreibt. Ihr Token-Cache liegt im localStorage, den alle Tabs der Website teilen, und jeder Tab erneuert nach seinem eigenen Zeitgeber. Wer zwei Tabs offen hat, wird manchmal in beiden gleichzeitig abgemeldet. Was zeigt dieses Server-Log?"
      },
      "code": [
        {
          "lang": "text",
          "text": "10:00:00.120  grant_type=refresh_token  refresh_token=RT-5  → 200 (access token + RT-6)\n10:00:00.180  grant_type=refresh_token  refresh_token=RT-5  → 400 invalid_grant\n              note: RT-5 already replaced, reuse detected, active refresh token RT-6 revoked\n11:05:12.400  grant_type=refresh_token  refresh_token=RT-6  → 400 invalid_grant"
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "localStorage is cleared as soon as a tab is closed, so the remaining tab loses its refresh token and must sign in again.",
            "de": "localStorage wird geleert, sobald ein Tab geschlossen wird, darum verliert der verbleibende Tab sein Refresh Token und muss sich neu anmelden."
          },
          "whyNot": {
            "en": "localStorage survives closing tabs and even the browser; sessionStorage is the storage tied to a tab.",
            "de": "localStorage übersteht das Schliessen von Tabs und sogar des Browsers; an einen Tab gebunden ist der sessionStorage."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "Both tabs renewed with RT-5 almost at once; the second use looks just like theft, so the server revoked RT-6 for both.",
            "de": "Beide Tabs erneuerten fast gleichzeitig mit RT-5; die zweite Nutzung sieht wie Diebstahl aus, darum widerrief der Server RT-6 für beide."
          },
          "correct": true
        },
        {
          "key": "C",
          "text": {
            "en": "The server refuses renewals while the current access token is still valid, so the early request of one tab ended the session.",
            "de": "Der Server lehnt Erneuerungen ab, solange das aktuelle Access Token noch gilt, darum beendete die frühe Anfrage eines Tabs die Sitzung."
          },
          "whyNot": {
            "en": "Nothing in OAuth forbids an early renewal, and the log names the actual reason: RT-5 had already been replaced.",
            "de": "Nichts in OAuth verbietet eine frühe Erneuerung, und das Log nennt den tatsächlichen Grund: RT-5 war bereits ersetzt."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "The server binds each refresh token to one browser tab, so the second tab was not allowed to present a token from the first.",
            "de": "Der Server bindet jedes Refresh Token an einen Browser-Tab, darum durfte der zweite Tab kein Token des ersten vorlegen."
          },
          "whyNot": {
            "en": "The server only sees HTTP requests from the same origin with the same token; it cannot tell tabs apart, and its log names reuse as the reason.",
            "de": "Der Server sieht nur HTTP-Anfragen vom selben Origin mit demselben Token; Tabs kann er nicht unterscheiden, und sein Log nennt die Wiederverwendung als Grund."
          }
        }
      ],
      "explanation": {
        "en": "With strict rotation the server invalidates a refresh token once it has been used and remembers it. If the replaced token shows up again, the server cannot tell whether the client or a thief sent it, so it revokes the active refresh token as well (RFC 9700 §4.14.2). Two tabs sharing one cache and renewing at the same moment produce exactly this pattern: the second tab presents RT-5 sixty milliseconds after the first has replaced it. It follows that a client facing strict rotation must never present the same refresh token twice, for example by letting only one tab renew at a time while the others take the result from the shared cache. At Entra the same pattern is harmless, because Entra does not invalidate the replaced token.",
        "de": "Bei strenger Rotation macht der Server ein Refresh Token nach seiner Nutzung ungültig und merkt es sich. Taucht das ersetzte Token wieder auf, kann der Server nicht unterscheiden, ob der Client oder ein Dieb es geschickt hat, darum widerruft er auch das aktive Refresh Token (RFC 9700 §4.14.2). Zwei Tabs, die einen Cache teilen und im selben Moment erneuern, erzeugen genau dieses Muster: Der zweite Tab legt RT-5 sechzig Millisekunden vor, nachdem der erste es ersetzt hat. Daraus folgt: Ein Client darf bei strenger Rotation dasselbe Refresh Token nie zweimal vorlegen, etwa indem nur ein Tab aufs Mal erneuert und die anderen das Ergebnis aus dem gemeinsamen Cache nehmen. Bei Entra ist dasselbe Muster harmlos, weil Entra das ersetzte Token nicht ungültig macht."
      },
      "lab": [
        {
          "flow": "refresh-token",
          "step": 4
        }
      ],
      "source": "RFC 9700 §2.2.2, §4.14.2; HTML Standard: Web storage; MS Learn: Refresh tokens"
    },
    {
      "id": "RT-14",
      "objective": "L5",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "Through an XSS hole in Example Expenses an attacker copied Mia's refresh token at 09:00; she had signed in at 08:00. At 09:30 Mia notices something odd and clicks Sign out: the SPA clears its cache and sends the browser to Entra's logout endpoint, which ends her session there. What can the attacker still do with the copied refresh token?",
        "de": "Über eine XSS-Lücke in Example Expenses hat ein Angreifer um 09:00 Mias Refresh Token kopiert; sie hatte sich um 08:00 angemeldet. Um 09:30 bemerkt Mia etwas Seltsames und klickt auf Abmelden: Die SPA leert ihren Cache und schickt den Browser zum Logout-Endpunkt von Entra, der ihre Sitzung dort beendet. Was kann der Angreifer mit dem kopierten Refresh Token noch tun?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Keep renewing until 08:00 tomorrow: signing out ends the session cookie at Entra, but refresh tokens stay alive.",
            "de": "Bis morgen um 08:00 weiter erneuern: Die Abmeldung beendet das Sitzungs-Cookie bei Entra, Refresh Tokens bleiben gültig."
          },
          "correct": true
        },
        {
          "key": "B",
          "text": {
            "en": "Nothing more: signing out at Entra revokes all of Mia's refresh tokens, so his next renewal attempt fails.",
            "de": "Nichts mehr: Die Abmeldung bei Entra widerruft alle Refresh Tokens von Mia, darum scheitert sein nächster Erneuerungsversuch."
          },
          "whyNot": {
            "en": "That is what \"Revoke sessions\" does; signing out only ends the cookie-based session at Entra.",
            "de": "Das tut \"Revoke sessions\"; die Abmeldung beendet nur die Cookie-basierte Sitzung bei Entra."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "Only use the access tokens he already holds, until their exp: signing out revokes refresh tokens but not access tokens.",
            "de": "Nur noch die Access Tokens benutzen, die er schon hat, bis zu deren exp: Die Abmeldung widerruft Refresh Tokens, aber keine Access Tokens."
          },
          "whyNot": {
            "en": "That describes \"Revoke sessions\" (refresh tokens dead, access tokens alive until exp); signing out does not even stop the refresh tokens.",
            "de": "Das beschreibt \"Revoke sessions\" (Refresh Tokens tot, Access Tokens bis exp gültig); die Abmeldung stoppt nicht einmal die Refresh Tokens."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "Keep renewing for good, because every renewal returns a refresh token with a new 24-hour window of its own.",
            "de": "Für immer weiter erneuern, weil jede Erneuerung ein Refresh Token mit einem eigenen, neuen 24-Stunden-Fenster liefert."
          },
          "whyNot": {
            "en": "Every refresh token that comes from a SPA sign-in keeps the original deadline; after 24 hours the attacker would need a new sign-in.",
            "de": "Jedes Refresh Token aus einer SPA-Anmeldung behält die ursprüngliche Frist; nach 24 Stunden bräuchte der Angreifer eine neue Anmeldung."
          }
        }
      ],
      "explanation": {
        "en": "Microsoft's revocation table lists single sign-out as revoking session cookies, while refresh tokens of public clients stay alive. Signing out cleans up Mia's own browser, not the attacker's copy, which keeps working until the SPA deadline of 24 hours after sign-in. To stop it, an admin has to revoke the refresh tokens, for example with \"Revoke sessions\"; access tokens already issued then still run until exp.",
        "de": "Die Widerrufstabelle von Microsoft führt bei Single Sign-out widerrufene Sitzungs-Cookies auf, während Refresh Tokens von Public Clients gültig bleiben. Die Abmeldung räumt Mias eigenen Browser auf, nicht die Kopie des Angreifers; diese funktioniert bis zur SPA-Frist von 24 Stunden nach der Anmeldung. Um sie zu stoppen, muss ein Admin die Refresh Tokens widerrufen, etwa mit \"Revoke sessions\"; bereits ausgestellte Access Tokens laufen dann noch bis exp."
      },
      "lab": [
        {
          "flow": "refresh-token",
          "step": 1
        },
        {
          "flow": "refresh-token",
          "step": 5,
          "opts": {
            "change": "old"
          }
        }
      ],
      "source": "MS Learn: Refresh tokens"
    },
    {
      "id": "RT-15",
      "objective": "L1",
      "type": "single",
      "kind": "contrast",
      "prompt": {
        "en": "In a review someone objects: \"We keep access tokens short to limit the damage, yet the SPA's refresh token lives 24 hours. A stolen refresh token is just a long-lived access token, so the short access tokens gain us nothing.\" What is the decisive difference?",
        "de": "In einem Review wendet jemand ein: \"Wir halten Access Tokens kurz, um den Schaden zu begrenzen, aber das Refresh Token der SPA lebt 24 Stunden. Ein gestohlenes Refresh Token ist einfach ein langlebiges Access Token, also bringen uns die kurzen Access Tokens nichts.\" Was ist der entscheidende Unterschied?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "A refresh token only works at Entra, which checks it at every use and can refuse it; an access token is checked by the API alone.",
            "de": "Ein Refresh Token wirkt nur bei Entra, das es bei jeder Verwendung prüft und ablehnen kann; ein Access Token prüft allein die API."
          },
          "correct": true
        },
        {
          "key": "B",
          "text": {
            "en": "A refresh token is bound to the SPA's PKCE verifier, so without that verifier a stolen copy cannot be redeemed anywhere at all.",
            "de": "Ein Refresh Token ist an den PKCE-Verifier der SPA gebunden, ohne diesen Verifier lässt sich eine gestohlene Kopie gar nicht einlösen."
          },
          "whyNot": {
            "en": "A refresh request carries only client_id and the refresh token; the verifier is used once, when the code is redeemed.",
            "de": "Eine Erneuerungsanfrage enthält nur client_id und das Refresh Token; der Verifier wird einmal verwendet, beim Einlösen des Codes."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "A refresh token is encrypted for Entra, so a thief cannot use it, whereas an access token is a JWT that anyone can read.",
            "de": "Ein Refresh Token ist für Entra verschlüsselt, ein Dieb kann es also nicht benutzen, während ein Access Token ein für alle lesbares JWT ist."
          },
          "whyNot": {
            "en": "Encryption only means that nobody but Entra can read the content; the thief does not need to read it, only to present it.",
            "de": "Verschlüsselung heisst nur, dass niemand ausser Entra den Inhalt lesen kann; der Dieb muss ihn nicht lesen, nur vorlegen."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "The API checks refresh tokens against Entra's revocation list on every call, while it accepts access tokens without asking.",
            "de": "Die API prüft Refresh Tokens bei jedem Aufruf gegen die Widerrufsliste von Entra, während sie Access Tokens ohne Rückfrage annimmt."
          },
          "whyNot": {
            "en": "An API never sees refresh tokens; they go only to Entra's token endpoint.",
            "de": "Eine API sieht nie ein Refresh Token; es geht nur an den Token-Endpunkt von Entra."
          }
        }
      ],
      "explanation": {
        "en": "Where a token is checked decides whether it can be withdrawn. An access token is validated by the API locally, so once issued it works until exp. A refresh token is only ever presented to Entra's token endpoint, and Entra checks it at every use: after \"Revoke sessions\" or, for a password sign-in, a password change it refuses, and the thief gets no new access token. A stolen refresh token is still serious, which is why it must be stored carefully and why Entra caps SPA refresh tokens at 24 hours, but it is a credential that Entra can still switch off.",
        "de": "Wo ein Token geprüft wird, entscheidet, ob es sich zurückziehen lässt. Ein Access Token prüft die API lokal, einmal ausgestellt gilt es also bis exp. Ein Refresh Token wird nur am Token-Endpunkt von Entra vorgelegt, und Entra prüft es bei jeder Verwendung: Nach \"Revoke sessions\" oder, bei einer Anmeldung mit Passwort, nach einem Passwortwechsel lehnt es ab, und der Dieb erhält kein neues Access Token. Ein gestohlenes Refresh Token ist trotzdem ernst, darum muss es sorgfältig aufbewahrt werden, und Entra begrenzt SPA-Refresh-Tokens auf 24 Stunden, aber es ist ein Nachweis, den Entra noch abschalten kann."
      },
      "lab": [
        {
          "flow": "refresh-token",
          "step": 3
        }
      ],
      "source": "RFC 6749 §1.5, §6, §10.4; MS Learn: Refresh tokens; MS Learn: Access tokens"
    },
    {
      "id": "RT-16",
      "objective": "L3",
      "type": "single",
      "kind": "diagnose",
      "prompt": {
        "en": "At 10:00 an admin removes Mia from sg-expenses-approvers. Her team lead expected the SPA's next renewal to fail \"because Mia lost her role\" and asks why it did not. The Expenses API does not support CAE. The SPA's log shows this. Which reading is correct?",
        "de": "Um 10:00 entfernt ein Admin Mia aus sg-expenses-approvers. Ihre Teamleiterin erwartete, dass die nächste Erneuerung der SPA scheitert, \"weil Mia ihre Rolle verloren hat\", und fragt, warum das nicht geschah. Die Expenses API unterstützt kein CAE. Das Log der SPA zeigt Folgendes. Welche Deutung stimmt?"
      },
      "code": [
        {
          "lang": "text",
          "text": "10:45:58  POST login.microsoftonline.com/…/token  grant_type=refresh_token  → 200 (access_token, refresh_token)\n10:45:59  POST api.expenses.example.com/reports/4711/approve  Bearer <new access token>  → 403 \"Role Expenses.Approver required.\""
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Losing the role should revoke the refresh token; that the renewal worked shows a delay at Entra, and the next one will fail.",
            "de": "Der Verlust der Rolle sollte das Refresh Token widerrufen; dass die Erneuerung klappte, zeigt eine Verzögerung bei Entra, die nächste scheitert."
          },
          "whyNot": {
            "en": "Group and role changes are not among the events that revoke refresh tokens; the next renewal works as well and again yields a token without the role.",
            "de": "Gruppen- und Rollenänderungen gehören nicht zu den Ereignissen, die Refresh Tokens widerrufen; auch die nächste Erneuerung klappt und liefert wieder ein Token ohne die Rolle."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "The refresh token still carries Expenses.Approver from her sign-in; the 403 comes from the API asking Entra about her groups.",
            "de": "Das Refresh Token trägt noch Expenses.Approver aus ihrer Anmeldung; das 403 kommt daher, dass die API Entra nach ihren Gruppen fragt."
          },
          "whyNot": {
            "en": "The refresh token does not freeze any roles, and the API does not ask Entra per call; it reads roles from the new token, which has none.",
            "de": "Das Refresh Token friert keine Rollen ein, und die API fragt Entra nicht bei jedem Aufruf; sie liest roles aus dem neuen Token, das keine enthält."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "MSAL answered from its cache instead of calling Entra; only a new interactive sign-in would show Entra the role change.",
            "de": "MSAL antwortete aus seinem Cache, statt Entra zu fragen; erst eine neue interaktive Anmeldung würde Entra die Rollenänderung zeigen."
          },
          "whyNot": {
            "en": "The log shows a real POST to the token endpoint answered with 200; and no new sign-in is needed, as every renewal reflects the directory.",
            "de": "Das Log zeigt einen echten POST an den Token-Endpunkt mit Antwort 200; und eine neue Anmeldung braucht es nicht, weil jede Erneuerung das Verzeichnis abbildet."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "A role change revokes nothing: Entra renews as usual, works out Mia's claims afresh, and the new token has no roles, hence 403.",
            "de": "Eine Rollenänderung widerruft nichts: Entra erneuert wie immer, berechnet Mias Claims neu, und das neue Token hat kein roles, daher 403."
          },
          "correct": true
        }
      ],
      "explanation": {
        "en": "A role is a claim, not part of the session: Entra revokes refresh tokens for events such as \"Revoke sessions\" or a password change; Microsoft's list of these events contains no group or role change. So the renewal at 10:45 is routine, and it is exactly the moment Entra works out Mia's claims from the directory as it is now; the new access token simply carries no roles. The API, which decides on the token in front of it, answers 403: valid token, missing permission. Mia stays signed in and can keep doing whatever she is still allowed to do.",
        "de": "Eine Rolle ist ein Claim, kein Teil der Session: Entra widerruft Refresh Tokens bei Ereignissen wie \"Revoke sessions\" oder einem Passwortwechsel; Microsofts Liste dieser Ereignisse enthält keine Gruppen- oder Rollenänderung. Die Erneuerung um 10:45 ist also Routine, und genau in diesem Moment berechnet Entra Mias Claims aus dem Verzeichnis, wie es jetzt ist; das neue Access Token trägt einfach kein roles. Die API, die anhand des vorliegenden Tokens entscheidet, antwortet mit 403: gültiges Token, fehlende Berechtigung. Mia bleibt angemeldet und kann weiterhin tun, was sie noch darf."
      },
      "lab": [
        {
          "flow": "refresh-token",
          "step": 4,
          "opts": {
            "change": "role"
          }
        }
      ],
      "source": "MS Learn: Refresh tokens; MS Learn: Access tokens; MS Learn: App roles; RFC 6750 §3.1"
    }
  ]
};

export default QUIZ;
