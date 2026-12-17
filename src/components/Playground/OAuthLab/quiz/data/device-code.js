// Quiz content (EN/DE): learning objectives, one lesson per objective and the
// question pool. Facts and sources were reviewed; keep both languages in step.
const QUIZ = {
  "id": "device-code",
  "prefix": "DC",
  "objectives": [
    {
      "id": "L1",
      "text": {
        "en": "When to use it: devices and CLIs without a usable browser or keyboard; sign-in on a second device.",
        "de": "Wann einsetzen: Geräte und CLIs ohne brauchbaren Browser oder Tastatur; Anmeldung auf einem zweiten Gerät."
      }
    },
    {
      "id": "L2",
      "text": {
        "en": "Mechanics: device_code vs. user_code, verification_uri, interval, expires_in; poll answers authorization_pending, slow_down, access_denied (Entra: authorization_declined), expired_token.",
        "de": "Mechanik: device_code vs. user_code, verification_uri, interval, expires_in; Antworten beim Polling authorization_pending, slow_down, access_denied (Entra: authorization_declined), expired_token."
      }
    },
    {
      "id": "L3",
      "text": {
        "en": "Who receives the tokens: the CLI that holds the device_code, not the phone.",
        "de": "Wer die Tokens erhält: das CLI, das den device_code hält, nicht das Handy."
      }
    },
    {
      "id": "L4",
      "text": {
        "en": "Device code phishing and countermeasures (Conditional Access, confirmation page, training).",
        "de": "Device-Code-Phishing und Gegenmassnahmen (Conditional Access, Bestätigungsseite, Schulung)."
      }
    },
    {
      "id": "L5",
      "text": {
        "en": "Boundaries: auth code + PKCE with loopback redirect for CLIs that have a browser, no ROPC; the flow blocked by Conditional Access.",
        "de": "Abgrenzung: Auth Code + PKCE mit Loopback-Redirect für CLIs mit Browser, kein ROPC; der durch Conditional Access gesperrte Ablauf."
      }
    }
  ],
  "lessons": {
    "L1": {
      "title": {
        "en": "Device code: limited input, sign-in elsewhere",
        "de": "Device Code: eingeschränkte Eingabe, Anmeldung anderswo"
      },
      "core": {
        "en": "The device authorization grant is for a client that must act for a person but cannot show Entra's sign-in page or receive a redirect itself, such as a CLI over SSH, a smart TV with a remote or a wall display. The person signs in on a second device with a real browser, while the waiting client collects the tokens by polling the token endpoint. RFC 8628 requires four things: the device is online, it can make outbound HTTPS requests, it can display or otherwise communicate a URI and a code to the person, and the person has a second device with a browser. It does not require a keyboard, a browser or inbound connections on the device, so NAT or a firewall allowing only outbound HTTPS is no obstacle. Without a person (a nightly job), with a browser at hand (a SPA) or for an API acting for a user (OBO), other flows fit.",
        "de": "Der Device Authorization Grant ist für einen Client, der für eine Person handeln muss, aber selbst weder die Anmeldeseite von Entra zeigen noch einen Redirect empfangen kann, etwa ein CLI über SSH, ein Smart-TV mit Fernbedienung oder ein Wandbildschirm. Die Person meldet sich auf einem zweiten Gerät mit echtem Browser an, während der wartende Client die Tokens per Polling am Token-Endpunkt abholt. RFC 8628 verlangt vier Dinge: Das Gerät ist online, es kann ausgehende HTTPS-Anfragen machen, es kann der Person eine URI und einen Code anzeigen oder sonst mitteilen, und die Person hat ein zweites Gerät mit Browser. Eine Tastatur, einen Browser oder eingehende Verbindungen auf dem Gerät verlangt er nicht, NAT oder eine Firewall, die nur ausgehendes HTTPS erlaubt, sind also kein Hindernis. Ohne Person (ein nächtlicher Job), mit Browser zur Hand (eine SPA) oder für eine API, die für eine Person handelt (OBO), passen andere Abläufe."
      },
      "pitfalls": [
        {
          "en": "\"Device code is for anything without a browser, including jobs\" – someone has to enter the code and sign in; with no person involved it is client credentials.",
          "de": "\"Device Code ist für alles ohne Browser, auch für Jobs\" – jemand muss den Code eingeben und sich anmelden; ohne beteiligte Person ist es Client Credentials."
        },
        {
          "en": "\"Limited input also covers devices with no output at all\" – the device must still get the code to the person, otherwise nobody can tie the sign-in to it.",
          "de": "\"Eingeschränkte Eingabe umfasst auch Geräte ganz ohne Ausgabe\" – das Gerät muss den Code trotzdem zur Person bringen, sonst kann niemand die Anmeldung damit verbinden."
        }
      ],
      "takeaway": {
        "en": "Device code is for limited input, not for missing output: the device shows a code, the person signs in elsewhere, and the device polls for the tokens.",
        "de": "Device Code ist für eingeschränkte Eingabe, nicht für fehlende Ausgabe: Das Gerät zeigt einen Code, die Person meldet sich anderswo an, und das Gerät holt die Tokens per Polling ab."
      },
      "deep": {
        "en": "Testing four candidates against the requirements: (1) Mia's CLI on a server reached over SSH: a user is present, no browser on the server, the code appears in her terminal; the textbook case. (2) A smart TV with only a remote: the person types the code on the phone, not on the TV, so the remote is enough. (3) A wall display behind NAT with outbound HTTPS only: it only sends requests and polls and never has to be reachable, so it works. (4) A sensor with no screen, no speaker and no other output: it cannot communicate a code, so the flow fails here. Contrast with the alternatives: the Exporter (no person) uses client credentials, the SPA (browser present) uses authorization code + PKCE, and the API fetching Mia's photo from Graph uses OBO.",
        "de": "Vier Kandidaten an den Voraussetzungen messen: (1) Mias CLI auf einem Server, den sie über SSH erreicht: Eine Person ist da, kein Browser auf dem Server, der Code erscheint in ihrem Terminal; der Lehrbuchfall. (2) Ein Smart-TV nur mit Fernbedienung: Die Person tippt den Code auf dem Handy ein, nicht am TV, die Fernbedienung genügt also. (3) Ein Wandbildschirm hinter NAT mit nur ausgehendem HTTPS: Er schickt nur Anfragen und fragt nach und muss nie erreichbar sein, also geht es. (4) Ein Sensor ohne Bildschirm, ohne Lautsprecher und ohne andere Ausgabe: Er kann keinen Code mitteilen, also scheitert der Ablauf hier. Zum Vergleich die Alternativen: Der Exporter (keine Person) nutzt Client Credentials, die SPA (Browser vorhanden) Authorization Code + PKCE, und die API, die Mias Foto aus Graph holt, OBO."
      },
      "lab": [
        {
          "flow": "device-code",
          "step": 1
        }
      ],
      "source": "RFC 8628 §1; MS Learn: OAuth 2.0 device authorization grant"
    },
    "L2": {
      "title": {
        "en": "Two codes, one polling loop",
        "de": "Zwei Codes, eine Polling-Schleife"
      },
      "core": {
        "en": "POST /devicecode (client_id and scopes) returns two codes with different jobs: the short user_code for a human to enter at verification_uri, and the long device_code, the pickup ticket that the CLI keeps to itself and sends only to the token endpoint, with every poll. interval is the minimum wait in seconds between two polls, expires_in the lifetime of both codes; a client takes both from the response instead of hard-coding them. The poll answers tell the client what to do: authorization_pending means keep polling, slow_down means keep polling but add 5 seconds to the interval for this and all later requests, while access_denied (at Entra authorization_declined) and expired_token end the polling for good; after expiry nothing revives the codes, only a new device authorization request does. Tokens arrive only as the answer to a poll, because Entra never pushes anything to the client. The poll carries no secret, so Entra must see the app as a public client (\"Allow public client flows\" on); otherwise it treats it as confidential and demands a client_secret or client_assertion (AADSTS7000218).",
        "de": "POST /devicecode (client_id und Scopes) liefert zwei Codes mit verschiedenen Aufgaben: den kurzen user_code zum Eintippen unter verification_uri durch einen Menschen und den langen device_code, den Abholschein, den das CLI für sich behält und nur an den Token-Endpunkt schickt, bei jeder Abfrage. interval ist die Mindestwartezeit in Sekunden zwischen zwei Abfragen, expires_in die Lebensdauer beider Codes; ein Client nimmt beides aus der Antwort, statt es fest einzubauen. Die Antworten beim Polling sagen dem Client, was zu tun ist: authorization_pending heisst weiter nachfragen, slow_down heisst weiter nachfragen, aber das Intervall für diese und alle späteren Anfragen um 5 Sekunden verlängern, während access_denied (bei Entra authorization_declined) und expired_token das Polling endgültig beenden; nach dem Ablauf belebt nichts die Codes wieder, nur eine neue Device-Anfrage. Tokens kommen nur als Antwort auf eine Abfrage, denn Entra schickt dem Client nie etwas von sich aus. Die Abfrage enthält kein Secret, also muss Entra die App als Public Client sehen (\"Allow public client flows\" ein); sonst behandelt es sie als vertraulich und verlangt client_secret oder client_assertion (AADSTS7000218)."
      },
      "pitfalls": [
        {
          "en": "\"interval is the person's time limit\" – interval is the CLI's polling rhythm; the person's deadline is expires_in, and a user_code alone redeems nothing.",
          "de": "\"interval ist die Frist der Person\" – interval ist der Polling-Takt des CLI; die Frist der Person ist expires_in, und ein user_code allein löst nichts ein."
        },
        {
          "en": "\"On slow_down start over or back off exponentially; on AADSTS7000218 ship a secret\" – slow_down means add exactly 5 seconds and continue, and a secret shipped with a CLI proves nothing, so the fix is to declare the app a public client.",
          "de": "\"Bei slow_down von vorn beginnen oder exponentiell zurückweichen; bei AADSTS7000218 ein Secret mitliefern\" – slow_down heisst genau 5 Sekunden dazu und weiter, und ein mit dem CLI ausgeliefertes Secret beweist nichts, also ist die Lösung, die App als Public Client zu deklarieren."
        }
      ],
      "takeaway": {
        "en": "Show the user_code, keep the device_code, poll no faster than interval, add 5 seconds on slow_down, and stop on denial or expiry.",
        "de": "Den user_code zeigen, den device_code behalten, nicht schneller als interval nachfragen, bei slow_down 5 Sekunden dazugeben und bei Ablehnung oder Ablauf aufhören."
      },
      "deep": {
        "en": "(1) The CLI sends POST /devicecode with its client_id and scopes; in the lab example the answer has expires_in 900 (15 minutes) and interval 5. (2) The CLI shows Mia the verification_uri and the user_code and keeps the device_code. (3) It polls the token endpoint with grant_type=urn:ietf:params:oauth:grant-type:device_code, client_id and device_code, and gets authorization_pending while Mia is not done. (4) Mia opens the URI on her phone, enters the user_code (so Entra knows which waiting flow she belongs to), then signs in with MFA. (5) Only after that sign-in does Entra mark the device_code as approved. (6) The CLI's next poll returns access and refresh token. Variant: Mia goes to lunch, the 15 minutes pass, and the poll returns expired_token (AADSTS70019); there are no tokens and no refresh token, so the CLI stops and, if Mia still wants to sign in, requests new codes.",
        "de": "(1) Das CLI schickt POST /devicecode mit seiner client_id und den Scopes; im Beispiel des Labs hat die Antwort expires_in 900 (15 Minuten) und interval 5. (2) Das CLI zeigt Mia verification_uri und user_code und behält den device_code. (3) Es fragt am Token-Endpunkt mit grant_type=urn:ietf:params:oauth:grant-type:device_code, client_id und device_code nach und erhält authorization_pending, solange Mia nicht fertig ist. (4) Mia öffnet die URI auf dem Handy, gibt den user_code ein (so weiss Entra, zu welchem wartenden Ablauf sie gehört) und meldet sich dann mit MFA an. (5) Erst nach dieser Anmeldung markiert Entra den device_code als freigegeben. (6) Die nächste Abfrage des CLI liefert Access und Refresh Token. Variante: Mia geht zum Mittagessen, die 15 Minuten verstreichen, und die Abfrage liefert expired_token (AADSTS70019); es gibt keine Tokens und kein Refresh Token, also hört das CLI auf und verlangt, falls Mia sich noch anmelden will, neue Codes."
      },
      "lab": [
        {
          "flow": "device-code",
          "step": 2
        },
        {
          "flow": "device-code",
          "step": 7,
          "opts": {
            "scenario": "expired"
          }
        }
      ],
      "source": "RFC 8628 §3.1–§3.5; MS Learn: OAuth 2.0 device authorization grant; MS Learn: Invalid client error AADSTS7000218"
    },
    "L3": {
      "title": {
        "en": "The tokens go to whoever polls with the device_code",
        "de": "Die Tokens gehen an den, der mit dem device_code nachfragt"
      },
      "core": {
        "en": "The phone only hosts the sign-in: it ends on a confirmation page and never sees a token. Entra issues the tokens only in answer to a token request that carries the approved device_code, which the CLI holds, so the access and refresh token land on the polling device and carry the CLI's client ID in azp. There is no redirect to a client, no push over an open connection and no copy on the phone, and the CLI cannot read the phone's browser session, which is only a cookie at Entra. Entra does not know which physical device polls: whoever holds the device_code is served. As a consequence, device code puts a long-lived credential on the polling machine: at Entra a refresh token is bound to the user and the client, not to a device or SSH session, a public client redeems it with nothing but its client ID, Microsoft lists 90 days as the default lifetime, and each use returns a fresh one.",
        "de": "Das Handy ist nur der Ort der Anmeldung: Es endet auf einer Bestätigungsseite und sieht nie ein Token. Entra gibt die Tokens nur als Antwort auf eine Token-Anfrage aus, die den freigegebenen device_code enthält, und den hält das CLI; Access und Refresh Token landen also auf dem nachfragenden Gerät und tragen die Client-ID des CLI in azp. Es gibt keinen Redirect zu einem Client, kein Schicken über eine offene Verbindung und keine Kopie auf dem Handy, und das CLI kann die Browser-Sitzung des Handys nicht lesen, die nur ein Cookie bei Entra ist. Welches physische Gerät nachfragt, weiss Entra nicht: Bedient wird, wer den device_code hält. Daraus folgt, dass Device Code einen langlebigen Ausweis auf das nachfragende Gerät legt: Bei Entra ist ein Refresh Token an Person und Client gebunden, nicht an ein Gerät oder eine SSH-Sitzung, ein Public Client löst es mit nichts als seiner Client-ID ein, Microsoft nennt 90 Tage als Standardlaufzeit, und jede Verwendung liefert ein neues."
      },
      "pitfalls": [
        {
          "en": "\"The phone did the sign-in, so the phone (or both devices) gets the tokens\" – tokens are issued once, to the holder of the device_code.",
          "de": "\"Das Handy hat die Anmeldung gemacht, also erhält das Handy (oder beide Geräte) die Tokens\" – die Tokens werden einmal ausgegeben, an den, der den device_code hält."
        },
        {
          "en": "\"Closing the SSH session or signing out in the phone's browser cleans up\" – Entra knows nothing about the SSH session, and a browser sign-out ends the cookie session but leaves refresh tokens issued to apps alive; nor does a refresh ask for MFA again unless a policy demands it.",
          "de": "\"Die SSH-Sitzung schliessen oder sich im Browser des Handys abmelden räumt auf\" – Entra weiss nichts von der SSH-Sitzung, und eine Abmeldung im Browser beendet die Cookie-Sitzung, lässt aber an Apps ausgegebene Refresh Tokens gültig; auch verlangt eine Erneuerung nicht erneut MFA, ausser eine Richtlinie fordert es."
        }
      ],
      "takeaway": {
        "en": "Tokens go to whoever polls with the device_code, so a device code sign-in leaves the user's refresh token on the machine that runs the CLI.",
        "de": "Die Tokens gehen an den, der mit dem device_code nachfragt; eine Anmeldung per Device Code lässt das Refresh Token der Person also auf dem Rechner zurück, auf dem das CLI läuft."
      },
      "deep": {
        "en": "Mia on a shared build server where several admins have root: (1) She runs the Expenses CLI with device code there and signs in on her phone. (2) The phone shows \"you may close this window\" and holds no token. (3) The CLI's next poll with the approved device_code returns access and refresh token, and the CLI stores them in its cache on the server. (4) Mia closes SSH and signs out of Entra in her phone's browser; the cache on the server is untouched, and the refresh token stays valid. (5) Anyone with root can read the cache and redeem the refresh token for access tokens as Mia, for as long as it keeps being used and nobody revokes it. (6) The right practice: use device code only on machines you trust with that, and on shared ones sign out in the CLI or have the sessions revoked in Entra.",
        "de": "Mia auf einem gemeinsam genutzten Build-Server, auf dem mehrere Admins root-Rechte haben: (1) Sie startet dort das Expenses CLI mit Device Code und meldet sich auf dem Handy an. (2) Das Handy zeigt \"Sie können dieses Fenster schliessen\" und hält kein Token. (3) Die nächste Abfrage des CLI mit dem freigegebenen device_code liefert Access und Refresh Token, und das CLI legt sie in seinem Cache auf dem Server ab. (4) Mia schliesst SSH und meldet sich im Browser des Handys von Entra ab; der Cache auf dem Server bleibt unberührt, und das Refresh Token bleibt gültig. (5) Jeder mit root-Rechten kann den Cache lesen und das Refresh Token gegen Access Tokens als Mia einlösen, solange es genutzt und von niemandem widerrufen wird. (6) Richtig ist: Device Code nur auf Rechnern verwenden, denen man das anvertraut, und auf gemeinsam genutzten im CLI abmelden oder die Sitzungen in Entra widerrufen lassen."
      },
      "lab": [
        {
          "flow": "device-code",
          "step": 12
        }
      ],
      "source": "RFC 8628 §3.4, §3.5; MS Learn: OAuth 2.0 device authorization grant; MS Learn: Refresh tokens in the Microsoft identity platform"
    },
    "L4": {
      "title": {
        "en": "Device code phishing: a genuine sign-in for someone else's flow",
        "de": "Device-Code-Phishing: eine echte Anmeldung für den Ablauf eines anderen"
      },
      "core": {
        "en": "Nothing binds the person who enters a user_code to the device that started the flow: whoever holds the device_code receives the tokens for whoever signs in with the matching user_code. An attacker can start a flow with the client ID of any public client (it is in every request and cannot be kept secret), send the victim the genuine verification URL and his user_code, and wait. If the victim signs in on the real Entra page and passes MFA, the attacker's next poll returns her access and refresh token, and with the refresh token the access outlives the code. MFA, passkeys and checks of the page do not help, because the page is genuine and the victim completes every factor herself, and Entra does not compare the networks of the two devices. What works is removing the flow where it is not needed (Conditional Access, condition \"Authentication flows\", block device code flow with exceptions only for those who need it) and teaching people to enter a code only when a device in front of them shows it; Entra's confirmation page (\"Are you trying to sign in to …?\") supports this only if people read it.",
        "de": "Nichts bindet die Person, die einen user_code eingibt, an das Gerät, das den Ablauf gestartet hat: Wer den device_code hält, erhält die Tokens für die Person, die sich mit dem passenden user_code anmeldet. Ein Angreifer kann einen Ablauf mit der Client-ID irgendeines Public Clients starten (sie steht in jeder Anfrage und lässt sich nicht geheim halten), dem Opfer die echte Verifizierungs-URL und seinen user_code schicken und warten. Meldet sich das Opfer auf der echten Seite von Entra an und besteht MFA, liefert die nächste Abfrage des Angreifers ihr Access und Refresh Token, und mit dem Refresh Token überdauert der Zugriff den Code. MFA, Passkeys und das Prüfen der Seite helfen nicht, weil die Seite echt ist und das Opfer jeden Faktor selbst erfüllt, und Entra vergleicht die Netze der beiden Geräte nicht. Wirksam ist, den Ablauf dort zu entfernen, wo er nicht nötig ist (Conditional Access, Bedingung \"Authentication flows\", Device-Code-Ablauf sperren mit Ausnahmen nur für jene, die ihn brauchen), und den Leuten beizubringen, einen Code nur einzugeben, wenn ihn ein Gerät vor ihnen anzeigt; die Bestätigungsseite von Entra (\"Versuchen Sie, sich bei … anzumelden?\") hilft dabei nur, wenn man sie liest."
      },
      "pitfalls": [
        {
          "en": "\"MFA or phishing-resistant passkeys stop it\" – they stop fake pages and stolen passwords, but here the victim satisfies them herself on the genuine page, for the attacker's flow.",
          "de": "\"MFA oder phishing-resistente Passkeys verhindern es\" – sie stoppen gefälschte Seiten und gestohlene Passwörter, aber hier erfüllt das Opfer sie selbst auf der echten Seite, für den Ablauf des Angreifers."
        },
        {
          "en": "\"Keep the CLI's client ID secret\" – a public client's ID cannot be hidden, and attackers can use any other public app's ID.",
          "de": "\"Die Client-ID des CLI geheim halten\" – die ID eines Public Clients lässt sich nicht verbergen, und Angreifer können die ID jeder anderen öffentlichen App verwenden."
        }
      ],
      "takeaway": {
        "en": "Device code phishing steals no credentials, it borrows a genuine sign-in, so block the flow where it is not needed and never enter a code you did not start yourself.",
        "de": "Device-Code-Phishing stiehlt keine Anmeldedaten, es leiht sich eine echte Anmeldung; also den Ablauf sperren, wo er nicht nötig ist, und nie einen Code eingeben, den man nicht selbst ausgelöst hat."
      },
      "deep": {
        "en": "(1) The attacker sends POST /devicecode with the Expenses CLI's client ID and receives a device_code and the user_code UBN-QDY. (2) He emails Mia: \"Please confirm your access: open https://microsoft.com/devicelogin and enter UBN-QDY.\" (3) He polls and gets authorization_pending. (4) Mia opens the genuine page, enters the code, sees \"Are you trying to sign in to Expenses CLI?\" and confirms. (5) She signs in with MFA; Entra marks the attacker's device_code as approved for Mia. (6) The attacker's next poll returns Mia's access and refresh token. With a Conditional Access policy blocking device code flow for Mia, step 5 would end in a block and no tokens; with training, Mia would have stopped at step 4 because no device in front of her showed that code.",
        "de": "(1) Der Angreifer schickt POST /devicecode mit der Client-ID des Expenses CLI und erhält einen device_code und den user_code UBN-QDY. (2) Er mailt Mia: \"Bitte bestätigen Sie Ihren Zugang: Öffnen Sie https://microsoft.com/devicelogin und geben Sie UBN-QDY ein.\" (3) Er fragt nach und erhält authorization_pending. (4) Mia öffnet die echte Seite, gibt den Code ein, sieht \"Versuchen Sie, sich bei Expenses CLI anzumelden?\" und bestätigt. (5) Sie meldet sich mit MFA an; Entra markiert den device_code des Angreifers als für Mia freigegeben. (6) Die nächste Abfrage des Angreifers liefert Mias Access und Refresh Token. Mit einer Conditional-Access-Richtlinie, die den Device-Code-Ablauf für Mia sperrt, endete Schritt 5 mit einer Sperre und ohne Tokens; mit Schulung hätte Mia bei Schritt 4 aufgehört, weil kein Gerät vor ihr diesen Code anzeigte."
      },
      "lab": [
        {
          "flow": "device-code",
          "step": 1,
          "opts": {
            "scenario": "phishing"
          }
        },
        {
          "flow": "device-code",
          "step": 1
        }
      ],
      "source": "RFC 8628 §5.4; MS Learn: Conditional Access authentication flows; MS Learn: Block authentication flows with Conditional Access policy"
    },
    "L5": {
      "title": {
        "en": "Boundaries: loopback when a browser exists, never ROPC, blocked by policy",
        "de": "Abgrenzung: Loopback, wenn ein Browser da ist, nie ROPC, gesperrt per Richtlinie"
      },
      "core": {
        "en": "If a browser is available on the same machine, a CLI should default to authorization code + PKCE in the system browser, receiving the code on a loopback redirect (http://localhost:port): the person sees on their own screen which app asked, so the remote-phishing gap of device code does not arise; device code stays an opt-in fallback for headless machines (as with az login --use-device-code). ROPC is no alternative (the app sees the password, MFA and passkeys do not work, RFC 9700 says MUST NOT, OAuth 2.1 drops it), and neither is client credentials with a secret shipped in the CLI (not secret, and calls no longer run as the user). Device code needs no PKCE: PKCE protects a code that comes back through a browser redirect, whereas the device_code travels only in direct HTTPS between CLI and Entra and takes the verifier's role itself, hence its high entropy; the user_code is a short random code for humans that redeems nothing. A Conditional Access policy that blocks the device code flow is evaluated at sign-in, once Entra knows the user: /devicecode still hands out codes and the code page accepts the user_code, but after the sign-in Entra blocks (AADSTS53003) and the CLI never gets tokens.",
        "de": "Ist auf demselben Rechner ein Browser verfügbar, soll ein CLI standardmässig Authorization Code + PKCE im Systembrowser verwenden und den Code über einen Loopback-Redirect (http://localhost:Port) empfangen: Die Person sieht auf ihrem eigenen Bildschirm, welche App gefragt hat, also entsteht die Fern-Phishing-Lücke des Device Codes nicht; Device Code bleibt eine ausdrücklich gewählte Ausweichlösung für Rechner ohne Browser (wie bei az login --use-device-code). ROPC ist keine Alternative (die App sieht das Passwort, MFA und Passkeys funktionieren nicht, RFC 9700 sagt MUST NOT, OAuth 2.1 streicht es), ebenso wenig Client Credentials mit einem im CLI ausgelieferten Secret (nicht geheim, und die Aufrufe laufen nicht mehr im Namen der Person). Device Code braucht kein PKCE: PKCE schützt einen Code, der über einen Redirect im Browser zurückkommt, der device_code dagegen reist nur per direktem HTTPS zwischen CLI und Entra und übernimmt selbst die Rolle des Verifiers, daher seine hohe Entropie; der user_code ist ein kurzer Zufallscode für Menschen, der nichts einlöst. Eine Conditional-Access-Richtlinie, die den Device-Code-Ablauf sperrt, wird bei der Anmeldung ausgewertet, sobald Entra die Person kennt: /devicecode gibt weiterhin Codes aus, und die Code-Seite nimmt den user_code an, aber nach der Anmeldung sperrt Entra (AADSTS53003), und das CLI erhält nie Tokens."
      },
      "pitfalls": [
        {
          "en": "\"Device code is the safest choice for every CLI because it needs no redirect URI\" – nothing ties the sign-in to the device that started it, which is exactly what enables device code phishing.",
          "de": "\"Device Code ist für jedes CLI die sicherste Wahl, weil er keine Redirect-URI braucht\" – nichts bindet die Anmeldung an das Gerät, das sie gestartet hat, und genau das ermöglicht Device-Code-Phishing."
        },
        {
          "en": "\"In device code the user_code or MFA takes the place of PKCE\" – the user_code is never redeemed, and MFA proves who signs in, not who collects the tokens; what makes PKCE unnecessary is that no redeemable code passes through a browser.",
          "de": "\"Beim Device Code übernimmt der user_code oder MFA die Rolle von PKCE\" – der user_code wird nie eingelöst, und MFA beweist, wer sich anmeldet, nicht wer die Tokens abholt; PKCE ist überflüssig, weil kein einlösbarer Code über einen Browser läuft."
        }
      ],
      "takeaway": {
        "en": "Browser on the machine: authorization code + PKCE with a loopback redirect; no browser: device code, ideally restricted by Conditional Access; never ROPC.",
        "de": "Browser auf dem Rechner: Authorization Code + PKCE mit Loopback-Redirect; kein Browser: Device Code, am besten per Conditional Access eingeschränkt; nie ROPC."
      },
      "deep": {
        "en": "Example Corp has a policy \"Authentication flows: Device code flow, Block\" with no exception for Mia. (1) Mia runs `expenses login --use-device-code` on the SSH server. (2) POST /devicecode succeeds: no user is known yet, so a user-based policy has nothing to evaluate, and the CLI shows the code. (3) The CLI polls and gets authorization_pending. (4) Mia enters the user_code on her phone, which is accepted, because the code page only links the phone to the waiting flow. (5) She signs in with valid credentials and MFA; now Conditional Access is evaluated and blocks the flow with AADSTS53003. (6) The CLI's polling ends without tokens; the Expenses API never sees anything, and it could not tell which flow produced a token anyway. On her laptop with a browser, the same CLI would use authorization code + PKCE with a loopback redirect, which the policy does not block.",
        "de": "Example Corp hat eine Richtlinie \"Authentication flows: Device code flow, Block\" ohne Ausnahme für Mia. (1) Mia startet `expenses login --use-device-code` auf dem SSH-Server. (2) POST /devicecode gelingt: Noch ist keine Person bekannt, eine personenbezogene Richtlinie hat also nichts auszuwerten, und das CLI zeigt den Code. (3) Das CLI fragt nach und erhält authorization_pending. (4) Mia gibt den user_code auf dem Handy ein, und er wird angenommen, weil die Code-Seite nur das Handy mit dem wartenden Ablauf verbindet. (5) Sie meldet sich mit gültigen Anmeldedaten und MFA an; jetzt wird Conditional Access ausgewertet und sperrt den Ablauf mit AADSTS53003. (6) Das Polling des CLI endet ohne Tokens; die Expenses API sieht nie etwas und könnte ohnehin nicht erkennen, mit welchem Ablauf ein Token entstand. Auf ihrem Laptop mit Browser verwendete dasselbe CLI Authorization Code + PKCE mit Loopback-Redirect, das die Richtlinie nicht sperrt."
      },
      "lab": [
        {
          "flow": "device-code",
          "step": 1
        },
        {
          "flow": "device-code",
          "step": 3,
          "opts": {
            "scenario": "blocked"
          }
        }
      ],
      "source": "RFC 8252 §7.3; RFC 9700 §2.1.1, §2.4; RFC 7636 §1; RFC 8628 §3.2, §3.4, §5.1, §5.2; MS Learn: Conditional Access authentication flows; MS Learn: Microsoft Entra authentication and authorization error codes"
    }
  },
  "questions": [
    {
      "id": "DC-01",
      "objective": "L1",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "Which of these situations is the device authorization grant made for?",
        "de": "Für welche dieser Situationen ist der Device Authorization Grant gemacht?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "The Expenses Exporter, a nightly job with no person involved, needs a token for the Expenses API.",
            "de": "Der Expenses Exporter, ein nächtlicher Job ohne beteiligte Person, braucht ein Token für die Expenses API."
          },
          "whyNot": {
            "en": "With no person involved there is nobody to type a code; the Exporter uses the client credentials grant.",
            "de": "Ohne beteiligte Person gibt es niemanden, der einen Code eintippt; der Exporter verwendet den Client Credentials Grant."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "Mia works over SSH on a server without a browser; a CLI there must call the Expenses API as Mia.",
            "de": "Mia arbeitet über SSH auf einem Server ohne Browser; ein CLI dort muss die Expenses API als Mia aufrufen."
          },
          "correct": true
        },
        {
          "key": "C",
          "text": {
            "en": "The Expenses SPA in Mia's browser needs an access token to call the Expenses API for her.",
            "de": "Die Expenses-SPA in Mias Browser braucht ein Access Token, um für sie die Expenses API aufzurufen."
          },
          "whyNot": {
            "en": "The SPA runs in a browser and can use authorization code + PKCE directly.",
            "de": "Die SPA läuft in einem Browser und kann direkt Authorization Code + PKCE verwenden."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "The Expenses API needs to call Microsoft Graph in Mia's name to fetch her profile photo.",
            "de": "Die Expenses API muss Microsoft Graph in Mias Namen aufrufen, um ihr Profilfoto zu holen."
          },
          "whyNot": {
            "en": "A backend acting for a user who already sent it a token uses on-behalf-of, without any further user interaction.",
            "de": "Ein Backend, das für eine Person handelt, die ihm schon ein Token geschickt hat, verwendet On-Behalf-Of, ohne weitere Interaktion."
          }
        }
      ],
      "explanation": {
        "en": "Device code is for a client that must act for a person but cannot show Entra's sign-in page or receive a redirect itself. The person signs in on a second device with a real browser, and the waiting client collects the tokens by polling. Mia's SSH session is exactly that case: a user is present, a browser on the server is not.",
        "de": "Device Code ist für einen Client, der für eine Person handeln muss, aber selbst weder die Anmeldeseite von Entra zeigen noch einen Redirect empfangen kann. Die Person meldet sich auf einem zweiten Gerät mit echtem Browser an, und der wartende Client holt die Tokens per Polling ab. Mias SSH-Sitzung ist genau dieser Fall: Eine Person ist da, ein Browser auf dem Server nicht."
      },
      "lab": [
        {
          "flow": "device-code",
          "step": 1
        }
      ],
      "source": "RFC 8628 §1; MS Learn: OAuth 2.0 device authorization grant"
    },
    {
      "id": "DC-02",
      "objective": "L2",
      "type": "multi",
      "kind": "read",
      "prompt": {
        "en": "The CLI receives this answer from Entra's device authorization endpoint. Which statements are correct? Choose all that apply.",
        "de": "Das CLI erhält diese Antwort vom Device-Endpunkt von Entra. Welche Aussagen stimmen? Wähle alle zutreffenden."
      },
      "code": [
        {
          "lang": "http",
          "text": "HTTP/1.1 200 OK\nContent-Type: application/json\n\n{\n  \"user_code\": \"FCQ-BWB\",\n  \"device_code\": \"DAQABIQEAAAD…\",\n  \"verification_uri\": \"https://microsoft.com/devicelogin\",\n  \"expires_in\": 900,\n  \"interval\": 5,\n  \"message\": \"To sign in, use a web browser to open the page https://microsoft.com/devicelogin and enter the code FCQ-BWB to authenticate.\"\n}"
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "The CLI shows Mia user_code and verification_uri; the device_code goes only to the token endpoint.",
            "de": "Das CLI zeigt Mia user_code und verification_uri; der device_code geht nur an den Token-Endpunkt."
          },
          "correct": true
        },
        {
          "key": "B",
          "text": {
            "en": "The CLI should wait at least 5 seconds between two token requests while it polls.",
            "de": "Das CLI soll beim Polling mindestens 5 Sekunden zwischen zwei Token-Anfragen warten."
          },
          "correct": true
        },
        {
          "key": "C",
          "text": {
            "en": "Mia must type the code within 5 seconds, or the CLI has to start over.",
            "de": "Mia muss den Code innert 5 Sekunden eintippen, sonst muss das CLI von vorn beginnen."
          },
          "whyNot": {
            "en": "Five seconds is the polling interval for the CLI; Mia's time limit is expires_in, 15 minutes.",
            "de": "Fünf Sekunden sind das Polling-Intervall des CLI; Mias Frist ist expires_in, 15 Minuten."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "Anyone who learns FCQ-BWB can poll the token endpoint with it and collect Mia's tokens.",
            "de": "Wer FCQ-BWB erfährt, kann damit am Token-Endpunkt nachfragen und Mias Tokens abholen."
          },
          "whyNot": {
            "en": "The token endpoint wants the device_code; the user_code alone gets nobody any tokens.",
            "de": "Der Token-Endpunkt verlangt den device_code; der user_code allein bringt niemandem Tokens."
          }
        },
        {
          "key": "E",
          "text": {
            "en": "If nobody enters the code within 15 minutes, both codes become worthless.",
            "de": "Gibt niemand den Code innert 15 Minuten ein, sind beide Codes wertlos."
          },
          "correct": true
        }
      ],
      "explanation": {
        "en": "The response hands out two codes with different jobs: the short user_code is for a human to type at verification_uri, and the long device_code is the secret pickup ticket that the CLI keeps to itself and sends only to the token endpoint when polling. interval is the minimum wait between polls in seconds (RFC 8628: the client SHOULD wait that long); expires_in is the lifetime of both codes (900 s = 15 minutes). A client should take these values from the response rather than hard-code them.",
        "de": "Die Antwort enthält zwei Codes mit verschiedenen Aufgaben: Der kurze user_code ist zum Eintippen unter verification_uri, der lange device_code ist der geheime Abholschein, den das CLI für sich behält und nur beim Polling an den Token-Endpunkt schickt. interval ist die Mindestwartezeit zwischen zwei Abfragen in Sekunden (RFC 8628: Der Client SOLL so lange warten); expires_in ist die Lebensdauer beider Codes (900 s = 15 Minuten). Ein Client nimmt diese Werte aus der Antwort, statt sie fest einzubauen."
      },
      "lab": [
        {
          "flow": "device-code",
          "step": 3
        }
      ],
      "source": "RFC 8628 §3.2, §3.3; MS Learn: OAuth 2.0 device authorization grant"
    },
    {
      "id": "DC-03",
      "objective": "L2",
      "type": "single",
      "kind": "reasoning",
      "prompt": {
        "en": "A poorly written CLI ignores interval and polls the token endpoint every second. The server answers `{\"error\":\"slow_down\"}`. What does RFC 8628 require of the client?",
        "de": "Ein schlecht geschriebenes CLI ignoriert interval und fragt jede Sekunde am Token-Endpunkt nach. Der Server antwortet `{\"error\":\"slow_down\"}`. Was verlangt RFC 8628 vom Client?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Stop polling and start a new device authorization request with fresh codes.",
            "de": "Mit dem Polling aufhören und eine neue Device-Anfrage mit frischen Codes starten."
          },
          "whyNot": {
            "en": "Starting over is the reaction to expired_token or a refusal; after slow_down the device_code is still valid.",
            "de": "Von vorn beginnen ist die Reaktion auf expired_token oder eine Ablehnung; nach slow_down ist der device_code weiterhin gültig."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "Treat it like authorization_pending and keep polling at its current rhythm.",
            "de": "Es wie authorization_pending behandeln und im bisherigen Takt weiter nachfragen."
          },
          "whyNot": {
            "en": "Ignoring slow_down keeps hammering the server; the client must lengthen its interval.",
            "de": "Wer slow_down ignoriert, belastet den Server weiter; der Client muss sein Intervall verlängern."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "Keep polling, but add 5 seconds to its interval for this and all later requests.",
            "de": "Weiter nachfragen, aber das Intervall für diese und alle späteren Anfragen um 5 Sekunden verlängern."
          },
          "correct": true
        },
        {
          "key": "D",
          "text": {
            "en": "Back off exponentially, doubling the wait after each answer until it reaches expires_in.",
            "de": "Exponentiell zurückweichen und die Wartezeit nach jeder Antwort verdoppeln, bis expires_in erreicht ist."
          },
          "whyNot": {
            "en": "The RFC prescribes a fixed increase of 5 seconds, not exponential backoff.",
            "de": "Der RFC schreibt eine feste Verlängerung um 5 Sekunden vor, kein exponentielles Zurückweichen."
          }
        }
      ],
      "explanation": {
        "en": "slow_down is a non-terminal answer: the authorization is still pending, but the client is polling too fast. RFC 8628 says the interval must be increased by 5 seconds for this and all subsequent requests. Only access_denied (Entra: authorization_declined) and expired_token end the polling.",
        "de": "slow_down ist keine endgültige Antwort: Die Freigabe steht noch aus, aber der Client fragt zu schnell. RFC 8628 verlangt, das Intervall für diese und alle folgenden Anfragen um 5 Sekunden zu verlängern. Erst access_denied (bei Entra authorization_declined) und expired_token beenden das Polling."
      },
      "lab": [
        {
          "flow": "device-code",
          "step": 6
        }
      ],
      "source": "RFC 8628 §3.5"
    },
    {
      "id": "DC-04",
      "objective": "L2",
      "type": "order",
      "kind": "sequence",
      "prompt": {
        "en": "Put the steps of a successful device code sign-in in the right order.",
        "de": "Bringe die Schritte einer erfolgreichen Device-Code-Anmeldung in die richtige Reihenfolge."
      },
      "items": [
        {
          "en": "The CLI sends POST /devicecode with its client_id and the scopes it wants.",
          "de": "Das CLI schickt POST /devicecode mit seiner client_id und den gewünschten Scopes."
        },
        {
          "en": "Entra returns device_code, user_code and verification_uri; the CLI shows the user_code.",
          "de": "Entra gibt device_code, user_code und verification_uri zurück; das CLI zeigt den user_code an."
        },
        {
          "en": "Mia opens verification_uri on her phone and enters the user_code.",
          "de": "Mia öffnet verification_uri auf dem Handy und gibt den user_code ein."
        },
        {
          "en": "Mia signs in on the phone with MFA and confirms the Expenses CLI.",
          "de": "Mia meldet sich auf dem Handy mit MFA an und bestätigt das Expenses CLI."
        },
        {
          "en": "Entra marks the waiting device_code as approved for Mia.",
          "de": "Entra markiert den wartenden device_code als für Mia freigegeben."
        },
        {
          "en": "The CLI's next poll with the device_code returns an access token and a refresh token.",
          "de": "Die nächste Abfrage des CLI mit dem device_code liefert ein Access Token und ein Refresh Token."
        }
      ],
      "explanation": {
        "en": "The codes must exist before anyone can type one, and Entra needs the user_code first to know which waiting flow the sign-in belongs to. Only after a successful sign-in does Entra mark the device_code as approved. The tokens then go out in answer to a poll: Entra never pushes them anywhere.",
        "de": "Die Codes müssen existieren, bevor jemand einen eintippen kann, und Entra braucht zuerst den user_code, um zu wissen, zu welchem wartenden Ablauf die Anmeldung gehört. Erst nach erfolgreicher Anmeldung markiert Entra den device_code als freigegeben. Die Tokens gehen dann als Antwort auf eine Abfrage hinaus: Entra schickt sie nie von sich aus irgendwohin."
      },
      "whyNot": [
        {
          "en": "Signing in before entering the user_code is a common mix-up: without the code Entra cannot tie the sign-in to the CLI's flow.",
          "de": "Sich anzumelden, bevor der user_code eingegeben ist, ist eine häufige Verwechslung: Ohne Code kann Entra die Anmeldung nicht mit dem Ablauf des CLI verbinden."
        },
        {
          "en": "Putting the tokens right after the approval as a separate \"Entra sends the tokens\" step forgets that the CLI must collect them with a poll.",
          "de": "Die Tokens gleich nach der Freigabe als eigenen Schritt \"Entra schickt die Tokens\" anzunehmen, übersieht, dass das CLI sie mit einer Abfrage abholen muss."
        },
        {
          "en": "Putting the approval before the sign-in would mean a code alone approves access; the approval is the result of the sign-in.",
          "de": "Die Freigabe vor der Anmeldung hiesse, dass ein Code allein Zugang gewährt; die Freigabe ist das Ergebnis der Anmeldung."
        }
      ],
      "lab": [
        {
          "flow": "device-code",
          "step": 2
        }
      ],
      "source": "RFC 8628 §1, §3.1–3.5"
    },
    {
      "id": "DC-05",
      "objective": "L2",
      "type": "single",
      "kind": "read",
      "prompt": {
        "en": "Mia went to lunch without entering the code. When she is back, the CLI's poll gets this answer. What should the CLI do now?",
        "de": "Mia ist zum Mittagessen gegangen, ohne den Code einzugeben. Als sie zurück ist, erhält die Abfrage des CLI diese Antwort. Was soll das CLI jetzt tun?"
      },
      "code": [
        {
          "lang": "http",
          "text": "POST /8f2c6d1e-…/oauth2/v2.0/token\ngrant_type=urn:ietf:params:oauth:grant-type:device_code\n&client_id=d7f2c9a1-6e3b-4b8d-a2f5-9c0e1d4b7a68\n&device_code=DAQABIQEAAAD…\n\nHTTP/1.1 400 Bad Request\n{\"error\":\"expired_token\",\"error_description\":\"AADSTS70019: Verification code expired.\"}"
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Stop polling; if Mia still wants to sign in, request new codes and show the new user_code.",
            "de": "Mit dem Polling aufhören; will Mia sich noch anmelden, neue Codes verlangen und den neuen user_code zeigen."
          },
          "correct": true
        },
        {
          "key": "B",
          "text": {
            "en": "Keep polling with the same device_code; it becomes valid again once Mia enters the user_code.",
            "de": "Mit demselben device_code weiter nachfragen; er wird wieder gültig, sobald Mia den user_code eingibt."
          },
          "whyNot": {
            "en": "An expired device_code never becomes valid again; further polls only return errors.",
            "de": "Ein abgelaufener device_code wird nie wieder gültig; weitere Abfragen liefern nur Fehler."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "Use the refresh token from the earlier answers to get a new access token without Mia.",
            "de": "Mit dem Refresh Token aus den früheren Antworten ohne Mia ein neues Access Token holen."
          },
          "whyNot": {
            "en": "Every earlier answer was an error; no tokens, and so no refresh token, were ever issued in this flow.",
            "de": "Alle früheren Antworten waren Fehler; in diesem Ablauf wurden nie Tokens ausgestellt, also auch kein Refresh Token."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "Show the same user_code again; Entra extends its lifetime as soon as someone opens the page.",
            "de": "Denselben user_code nochmals zeigen; Entra verlängert seine Lebensdauer, sobald jemand die Seite öffnet."
          },
          "whyNot": {
            "en": "Expiry is fixed when the codes are issued; nothing extends it.",
            "de": "Der Ablauf ist bei der Ausgabe der Codes festgelegt; nichts verlängert ihn."
          }
        }
      ],
      "explanation": {
        "en": "expired_token is a final answer: expires_in has passed, and both the device_code and the user_code are now worthless. The client stops polling and may start a new device authorization request, which yields new codes. The short lifetime is deliberate: a code cannot lie around for hours, which also narrows the window for phishing.",
        "de": "expired_token ist eine endgültige Antwort: expires_in ist abgelaufen, und device_code wie user_code sind jetzt wertlos. Der Client hört mit dem Polling auf und darf eine neue Device-Anfrage starten, die neue Codes liefert. Die kurze Lebensdauer ist Absicht: Ein Code kann nicht stundenlang herumliegen, was auch das Zeitfenster für Phishing verkleinert."
      },
      "lab": [
        {
          "flow": "device-code",
          "step": 7,
          "opts": {
            "scenario": "expired"
          }
        }
      ],
      "source": "RFC 8628 §3.5; MS Learn: OAuth 2.0 device authorization grant"
    },
    {
      "id": "DC-06",
      "objective": "L3",
      "type": "single",
      "kind": "reasoning",
      "prompt": {
        "en": "Mia confirms the sign-in on her phone. Which device ends up holding her access token and refresh token, and why?",
        "de": "Mia bestätigt die Anmeldung auf ihrem Handy. Welches Gerät hält am Ende ihr Access Token und Refresh Token, und warum?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "The phone, because it did the sign-in; the CLI then reads the tokens from Mia's Entra session.",
            "de": "Das Handy, weil es die Anmeldung gemacht hat; das CLI liest die Tokens danach aus Mias Entra-Sitzung."
          },
          "whyNot": {
            "en": "The phone's browser session is a cookie at Entra, not a token store the CLI could read; the CLI has no access to it.",
            "de": "Die Browser-Sitzung des Handys ist ein Cookie bei Entra, kein Token-Speicher, den das CLI lesen könnte; das CLI hat keinen Zugriff darauf."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "Both: the phone receives them through a redirect, and the CLI gets a copy at its next poll.",
            "de": "Beide: Das Handy erhält sie über einen Redirect, und das CLI bekommt bei der nächsten Abfrage eine Kopie."
          },
          "whyNot": {
            "en": "There is no redirect to a client in this flow and no copy on the phone; tokens are issued once, to the poller.",
            "de": "In diesem Ablauf gibt es keinen Redirect zu einem Client und keine Kopie auf dem Handy; die Tokens gehen einmal an den, der nachfragt."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "The CLI, because Entra pushes them over the connection the CLI kept open since /devicecode.",
            "de": "Das CLI, weil Entra sie über die Verbindung schickt, die das CLI seit /devicecode offen hält."
          },
          "whyNot": {
            "en": "Each poll is a separate, short request; Entra cannot push anything, which is why the CLI has to keep asking.",
            "de": "Jede Abfrage ist eine eigene, kurze Anfrage; Entra kann nichts von sich aus schicken, darum muss das CLI immer wieder fragen."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "The CLI, because Entra issues them only to a token request that carries the device_code.",
            "de": "Das CLI, weil Entra sie nur auf eine Token-Anfrage hin ausgibt, die den device_code enthält."
          },
          "correct": true
        }
      ],
      "explanation": {
        "en": "The phone only hosts the sign-in: it ends with a confirmation page and never sees a token. Entra hands out the tokens in answer to a poll with the approved device_code, which only the CLI holds, so the access token carries the CLI's client ID in azp. Entra does not know which physical device sends that poll; whoever holds the device_code is served.",
        "de": "Das Handy ist nur der Ort der Anmeldung: Es endet mit einer Bestätigungsseite und sieht nie ein Token. Entra gibt die Tokens als Antwort auf eine Abfrage mit dem freigegebenen device_code aus, den nur das CLI hält; darum trägt das Access Token die Client-ID des CLI in azp. Welches Gerät diese Abfrage schickt, weiss Entra nicht; bedient wird, wer den device_code hält."
      },
      "lab": [
        {
          "flow": "device-code",
          "step": 12
        }
      ],
      "source": "RFC 8628 §3.4, §3.5; MS Learn: OAuth 2.0 device authorization grant"
    },
    {
      "id": "DC-07",
      "objective": "L4",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "An attacker starts a device code flow with the Expenses CLI's client ID and emails Mia: \"Please confirm your access: open https://microsoft.com/devicelogin and enter UBN-QDY.\" Mia does, on the genuine Entra page, and passes MFA. What is the result?",
        "de": "Ein Angreifer startet einen Device-Code-Ablauf mit der Client-ID des Expenses CLI und mailt Mia: \"Bitte bestätigen Sie Ihren Zugang: Öffnen Sie https://microsoft.com/devicelogin und geben Sie UBN-QDY ein.\" Mia tut es, auf der echten Seite von Entra, und besteht MFA. Was ist das Ergebnis?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Nothing: Entra sees that the code was requested from another network than Mia's phone and refuses.",
            "de": "Nichts: Entra sieht, dass der Code aus einem anderen Netz als Mias Handy verlangt wurde, und lehnt ab."
          },
          "whyNot": {
            "en": "Entra does not compare the network of the requesting device with that of the signing-in device; it only knows the code.",
            "de": "Entra vergleicht das Netz des anfragenden Geräts nicht mit dem des Geräts, auf dem sich jemand anmeldet; es kennt nur den Code."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "The attacker's next poll returns Mia's access and refresh token: Mia passed MFA for his flow.",
            "de": "Die nächste Abfrage des Angreifers liefert Mias Access und Refresh Token: Mia hat MFA für ihn bestanden."
          },
          "correct": true
        },
        {
          "key": "C",
          "text": {
            "en": "The tokens go to Mia's phone; the attacker holds only the user_code and so gains nothing at all.",
            "de": "Die Tokens gehen an Mias Handy; der Angreifer hat nur den user_code und gewinnt darum gar nichts."
          },
          "whyNot": {
            "en": "The tokens always go to the holder of the device_code, here the attacker; the phone never receives tokens.",
            "de": "Die Tokens gehen immer an den, der den device_code hält, hier den Angreifer; das Handy erhält nie Tokens."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "MFA stops it: to redeem the device_code, the attacker would also need Mia's second factor.",
            "de": "MFA verhindert es: Um den device_code einzulösen, bräuchte der Angreifer auch Mias zweiten Faktor."
          },
          "whyNot": {
            "en": "The device_code is redeemed without any user factor; MFA was satisfied by Mia herself during her sign-in.",
            "de": "Der device_code wird ohne Faktor einer Person eingelöst; MFA hat Mia selbst bei ihrer Anmeldung erfüllt."
          }
        }
      ],
      "explanation": {
        "en": "The flow works exactly as designed: whoever holds the device_code receives the tokens for whoever signs in with the matching user_code. Nothing binds the person who enters the code to the device that started the flow, and the page, the sign-in and the MFA are all genuine. With the refresh token the attacker can keep getting new access tokens long after the code has expired.",
        "de": "Der Ablauf funktioniert genau wie vorgesehen: Wer den device_code hält, erhält die Tokens für die Person, die sich mit dem passenden user_code anmeldet. Nichts bindet die Person, die den Code eingibt, an das Gerät, das den Ablauf gestartet hat, und Seite, Anmeldung und MFA sind alle echt. Mit dem Refresh Token kann der Angreifer noch lange nach Ablauf des Codes neue Access Tokens holen."
      },
      "lab": [
        {
          "flow": "device-code",
          "step": 1,
          "opts": {
            "scenario": "phishing"
          }
        }
      ],
      "source": "RFC 8628 §5.4; MS Learn: Conditional Access authentication flows"
    },
    {
      "id": "DC-08",
      "objective": "L4",
      "type": "multi",
      "kind": "contrast",
      "prompt": {
        "en": "Example Corp wants to protect its staff against device code phishing. Which measures are effective? Choose all that apply.",
        "de": "Example Corp will die Belegschaft vor Device-Code-Phishing schützen. Welche Massnahmen sind wirksam? Wähle alle zutreffenden."
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "A Conditional Access policy that blocks the device code flow for all except those who need it.",
            "de": "Eine Conditional-Access-Richtlinie, die den Device-Code-Ablauf für alle sperrt ausser für jene, die ihn brauchen."
          },
          "correct": true
        },
        {
          "key": "B",
          "text": {
            "en": "Requiring MFA for every sign-in, including sign-ins through the device code flow.",
            "de": "MFA für jede Anmeldung verlangen, auch für Anmeldungen über den Device-Code-Ablauf."
          },
          "whyNot": {
            "en": "The victim completes MFA herself, so MFA is satisfied for the attacker's flow.",
            "de": "Das Opfer erfüllt MFA selbst, also ist MFA auch für den Ablauf des Angreifers erfüllt."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "Replacing passwords and app-based MFA with phishing-resistant passkeys for all staff.",
            "de": "Passwörter und App-basierte MFA für alle durch phishing-resistente Passkeys ersetzen."
          },
          "whyNot": {
            "en": "Passkeys stop fake sign-in pages, but here the page is genuine; the passkey works just as well for the attacker's flow.",
            "de": "Passkeys stoppen gefälschte Anmeldeseiten, aber hier ist die Seite echt; der Passkey funktioniert für den Ablauf des Angreifers genauso."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "Teaching staff to enter a code only when a device in front of them is showing it.",
            "de": "Den Mitarbeitenden beibringen, einen Code nur einzugeben, wenn ihn ein Gerät vor ihnen anzeigt."
          },
          "correct": true
        },
        {
          "key": "E",
          "text": {
            "en": "Keeping the client ID of the Expenses CLI confidential so that attackers cannot start a flow.",
            "de": "Die Client-ID des Expenses CLI geheim halten, damit Angreifer keinen Ablauf starten können."
          },
          "whyNot": {
            "en": "The client ID of a public client is in every request and cannot be kept secret; attackers can also use other public apps' IDs.",
            "de": "Die Client-ID eines Public Clients steht in jeder Anfrage und lässt sich nicht geheim halten; Angreifer können zudem die IDs anderer öffentlicher Apps verwenden."
          }
        }
      ],
      "explanation": {
        "en": "The attack does not steal credentials; it tricks the victim into approving the attacker's flow on the genuine page. So the defence has to remove the flow where it is not needed (Conditional Access, condition \"Authentication flows\") or stop people from entering codes they did not start themselves. Entra's confirmation page (\"Are you trying to sign in to …?\") supports the training, but only if people read it.",
        "de": "Der Angriff stiehlt keine Anmeldedaten; er bringt das Opfer dazu, auf der echten Seite den Ablauf des Angreifers freizugeben. Die Abwehr muss also den Ablauf dort entfernen, wo er nicht nötig ist (Conditional Access, Bedingung \"Authentication flows\"), oder verhindern, dass Leute Codes eingeben, die sie nicht selbst ausgelöst haben. Die Bestätigungsseite von Entra (\"Versuchen Sie, sich bei … anzumelden?\") unterstützt die Schulung, aber nur, wenn man sie liest."
      },
      "lab": [
        {
          "flow": "device-code",
          "step": 9,
          "opts": {
            "scenario": "phishing"
          }
        },
        {
          "flow": "device-code",
          "step": 1
        }
      ],
      "source": "RFC 8628 §5.4; MS Learn: Conditional Access authentication flows; MS Learn: Block authentication flows with Conditional Access policy"
    },
    {
      "id": "DC-09",
      "objective": "L5",
      "type": "single",
      "kind": "contrast",
      "prompt": {
        "en": "Example Corp builds a new Expenses CLI for developer laptops, where a default browser is available. Which sign-in method should be its default?",
        "de": "Example Corp baut ein neues Expenses CLI für Entwickler-Laptops, auf denen ein Standardbrowser verfügbar ist. Welche Anmeldemethode soll der Standard sein?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Auth code + PKCE via the system browser, receiving the code on a loopback redirect (http://localhost:port).",
            "de": "Auth Code + PKCE über den Systembrowser, der Code kommt über einen Loopback-Redirect (http://localhost:Port) zurück."
          },
          "correct": true
        },
        {
          "key": "B",
          "text": {
            "en": "Device code for everyone: it needs no redirect URI at all and is therefore the safest choice for any kind of CLI.",
            "de": "Device Code für alle: Er braucht gar keine Redirect-URI und ist darum für jede Art von CLI die sicherste Wahl."
          },
          "whyNot": {
            "en": "Device code is not safer: nothing ties the sign-in to the device that started it, which is what enables device code phishing.",
            "de": "Device Code ist nicht sicherer: Nichts bindet die Anmeldung an das Gerät, das sie gestartet hat, und genau das ermöglicht Device-Code-Phishing."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "ROPC: the CLI asks for username and password right in the terminal, which avoids the browser hop entirely.",
            "de": "ROPC: Das CLI fragt Benutzername und Passwort direkt im Terminal ab und spart sich den Umweg über den Browser ganz."
          },
          "whyNot": {
            "en": "ROPC exposes the password to the app, does not work with MFA or passkeys; RFC 9700 says it MUST NOT be used, and OAuth 2.1 drops it.",
            "de": "Bei ROPC sieht die App das Passwort, es funktioniert nicht mit MFA oder Passkeys; RFC 9700 verbietet es (MUST NOT), und OAuth 2.1 streicht es."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "Client credentials with a secret shipped inside the CLI, so that developers need not sign in at all.",
            "de": "Client Credentials mit einem im CLI mitgelieferten Secret, damit sich die Entwickler überhaupt nicht anmelden müssen."
          },
          "whyNot": {
            "en": "A CLI is a public client and cannot keep a secret; and the calls would no longer be made as the developer.",
            "de": "Ein CLI ist ein Public Client und kann kein Geheimnis bewahren; ausserdem liefen die Aufrufe nicht mehr im Namen der Entwicklerin."
          }
        }
      ],
      "explanation": {
        "en": "When a browser is available on the same machine, the CLI starts the authorization code flow with PKCE in the system browser and listens on a loopback address for the redirect. The person sees exactly which app on their own screen asked for the sign-in, so the remote-phishing gap of device code does not arise. Device code stays as an opt-in fallback for headless machines, as with az login --use-device-code.",
        "de": "Ist auf demselben Rechner ein Browser verfügbar, startet das CLI den Authorization Code Flow mit PKCE im Systembrowser und wartet auf einer Loopback-Adresse auf den Redirect. Die Person sieht genau, welche App auf ihrem eigenen Bildschirm die Anmeldung verlangt hat, also entsteht die Phishing-Lücke des Device Codes gar nicht. Device Code bleibt eine ausdrücklich gewählte Ausweichlösung für Rechner ohne Browser, wie bei az login --use-device-code."
      },
      "lab": [
        {
          "flow": "device-code",
          "step": 1
        }
      ],
      "source": "RFC 8252 §7.3; RFC 9700 §2.4; MS Learn: OAuth 2.0 device authorization grant"
    },
    {
      "id": "DC-10",
      "objective": "L5",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "Example Corp has a Conditional Access policy \"Authentication flows: Device code flow, Block\" with no exception for Mia. She runs `expenses login --use-device-code` on the SSH server. Where does it stop?",
        "de": "Example Corp hat eine Conditional-Access-Richtlinie \"Authentication flows: Device code flow, Block\" ohne Ausnahme für Mia. Sie startet `expenses login --use-device-code` auf dem SSH-Server. Wo endet es?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Right away: POST /devicecode is refused, so the CLI never even shows Mia a code.",
            "de": "Sofort: POST /devicecode wird abgelehnt, also zeigt das CLI Mia gar nie einen Code an."
          },
          "whyNot": {
            "en": "At /devicecode no user is known yet, so there is nothing for a user-based policy to evaluate; Entra hands out codes as usual.",
            "de": "Bei /devicecode ist noch keine Person bekannt, also gibt es für eine personenbezogene Richtlinie nichts auszuwerten; Entra gibt die Codes wie üblich aus."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "At the API: the CLI gets tokens, but the Expenses API rejects tokens obtained by device code.",
            "de": "Bei der API: Das CLI erhält Tokens, aber die Expenses API lehnt per Device Code erhaltene Tokens ab."
          },
          "whyNot": {
            "en": "The policy acts at Entra and no token is issued; the API cannot tell which flow produced a token anyway.",
            "de": "Die Richtlinie greift bei Entra, und es wird gar kein Token ausgestellt; ausserdem kann die API nicht erkennen, mit welchem Ablauf ein Token entstand."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "After Mia signs in on her phone: Entra blocks with AADSTS53003; the CLI never gets tokens.",
            "de": "Nachdem sich Mia auf dem Handy angemeldet hat: Entra sperrt mit AADSTS53003; das CLI erhält nie Tokens."
          },
          "correct": true
        },
        {
          "key": "D",
          "text": {
            "en": "On the code page: Entra rejects the user_code as invalid before Mia can even sign in.",
            "de": "Auf der Code-Seite: Entra weist den user_code als ungültig ab, bevor Mia sich überhaupt anmelden kann."
          },
          "whyNot": {
            "en": "The user_code is valid; the code page only links the phone to the waiting flow, and the policy applies after sign-in.",
            "de": "Der user_code ist gültig; die Code-Seite verbindet nur das Handy mit dem wartenden Ablauf, die Richtlinie greift nach der Anmeldung."
          }
        }
      ],
      "explanation": {
        "en": "Conditional Access is evaluated at sign-in, once Entra knows who is signing in, and the condition \"Authentication flows\" lets a policy target exactly the device code flow. Mia's credentials are fine; the flow itself is not allowed, so she sees AADSTS53003 (blocked by Conditional Access) and the CLI's polling ends without tokens. The same rule blocks every attacker's flow, which is why companies use it and grant exceptions only to people and devices that really need the flow.",
        "de": "Conditional Access wird bei der Anmeldung ausgewertet, sobald Entra weiss, wer sich anmeldet, und mit der Bedingung \"Authentication flows\" kann eine Richtlinie genau den Device-Code-Ablauf treffen. Mias Anmeldedaten sind in Ordnung; der Ablauf selbst ist nicht erlaubt, also sieht sie AADSTS53003 (durch Conditional Access gesperrt), und das Polling des CLI endet ohne Tokens. Dieselbe Regel sperrt den Ablauf jedes Angreifers, darum setzen Firmen sie ein und machen Ausnahmen nur für Personen und Geräte, die den Ablauf wirklich brauchen."
      },
      "lab": [
        {
          "flow": "device-code",
          "step": 3,
          "opts": {
            "scenario": "blocked"
          }
        }
      ],
      "source": "MS Learn: Conditional Access authentication flows; MS Learn: Microsoft Entra authentication and authorization error codes"
    },
    {
      "id": "DC-11",
      "objective": "L1",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "Example Corp considers the device authorization grant for four devices that must act for a person. For which one does the flow NOT work, going by the requirements in RFC 8628?",
        "de": "Example Corp prüft den Device Authorization Grant für vier Geräte, die für eine Person handeln sollen. Bei welchem funktioniert der Ablauf NICHT, gemessen an den Voraussetzungen in RFC 8628?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "A wall display in the office: a screen but no keyboard, behind NAT, only outbound HTTPS allowed.",
            "de": "Ein Wandbildschirm im Büro: Bildschirm, aber keine Tastatur, hinter NAT, nur ausgehendes HTTPS erlaubt."
          },
          "whyNot": {
            "en": "The device only sends requests and polls; it never has to be reachable from outside, so NAT does not matter.",
            "de": "Das Gerät schickt nur Anfragen und fragt nach; es muss von aussen nie erreichbar sein, also spielt NAT keine Rolle."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "A sensor with no screen, no speaker and no other way at all to show something to a person.",
            "de": "Ein Sensor ohne Bildschirm, ohne Lautsprecher und ganz ohne andere Möglichkeit, einer Person etwas zu zeigen."
          },
          "correct": true
        },
        {
          "key": "C",
          "text": {
            "en": "A smart TV that is operated only with a remote control and is connected to the internet over Wi-Fi.",
            "de": "Ein Smart-TV, das nur mit einer Fernbedienung bedient wird und über WLAN mit dem Internet verbunden ist."
          },
          "whyNot": {
            "en": "The remote control is enough: the person types the code on the phone, not on the TV.",
            "de": "Die Fernbedienung genügt: Die Person tippt den Code auf dem Handy ein, nicht am TV."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "A CLI on a server that Mia reaches over SSH, with no browser installed on that server at all.",
            "de": "Ein CLI auf einem Server, den Mia über SSH erreicht, ohne jeden Browser auf diesem Server."
          },
          "whyNot": {
            "en": "This is the textbook case: the code appears in the terminal, and Mia signs in on another device.",
            "de": "Das ist der Lehrbuchfall: Der Code erscheint im Terminal, und Mia meldet sich auf einem anderen Gerät an."
          }
        }
      ],
      "explanation": {
        "en": "RFC 8628 asks four things: the device is online, it can make outbound HTTPS requests, it can display or otherwise communicate a URI and a code to the user, and the user has a second device with a browser. It does not ask for a keyboard, a browser or inbound connections on the device. So the flow is for devices with limited input, not for devices with no output at all: the device must still get the code to the person, or nobody can tie the sign-in to it.",
        "de": "RFC 8628 verlangt vier Dinge: Das Gerät ist online, es kann ausgehende HTTPS-Anfragen machen, es kann der Person eine URI und einen Code anzeigen oder sonst mitteilen, und die Person hat ein zweites Gerät mit Browser. Eine Tastatur, einen Browser oder eingehende Verbindungen auf dem Gerät verlangt er nicht. Der Ablauf ist also für Geräte mit eingeschränkter Eingabe gedacht, nicht für Geräte ganz ohne Ausgabe: Das Gerät muss den Code trotzdem zur Person bringen, sonst kann niemand die Anmeldung damit verbinden."
      },
      "lab": [
        {
          "flow": "device-code",
          "step": 3
        }
      ],
      "source": "RFC 8628 §1; MS Learn: OAuth 2.0 device authorization grant"
    },
    {
      "id": "DC-12",
      "objective": "L3",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "Mia signs in the Expenses CLI with device code on a shared build server, where several admins have root. Afterwards she closes her SSH session and signs out of Entra in her phone's browser. What is left behind?",
        "de": "Mia meldet das Expenses CLI per Device Code auf einem gemeinsam genutzten Build-Server an, auf dem mehrere Admins root-Rechte haben. Danach schliesst sie ihre SSH-Sitzung und meldet sich im Browser ihres Handys von Entra ab. Was bleibt zurück?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Nothing usable: the refresh token is tied to her SSH session and becomes invalid as soon as the session closes.",
            "de": "Nichts Brauchbares: Das Refresh Token hängt an ihrer SSH-Sitzung und wird ungültig, sobald die Sitzung endet."
          },
          "whyNot": {
            "en": "Entra knows nothing about the SSH session; the token lives in a file on the server, independent of who is logged in.",
            "de": "Entra weiss nichts von der SSH-Sitzung; das Token liegt in einer Datei auf dem Server, unabhängig davon, wer angemeldet ist."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "Her refresh token in the CLI's cache on the server, which anyone with root can redeem for access tokens as Mia.",
            "de": "Ihr Refresh Token im Cache des CLI auf dem Server, das jeder mit root-Rechten gegen Access Tokens als Mia einlösen kann."
          },
          "correct": true
        },
        {
          "key": "C",
          "text": {
            "en": "A refresh token, but one that is useless to others, because every refresh asks for Mia's MFA again on her phone.",
            "de": "Ein Refresh Token, das aber für andere nutzlos ist, weil jede Erneuerung erneut Mias MFA auf ihrem Handy verlangt."
          },
          "whyNot": {
            "en": "A refresh needs no user interaction unless a policy demands a new sign-in; that is the point of a refresh token.",
            "de": "Eine Erneuerung braucht keine Interaktion der Person, ausser eine Richtlinie verlangt eine neue Anmeldung; genau dafür gibt es Refresh Tokens."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "Nothing usable: signing out in the phone's browser revokes the refresh tokens that came from this sign-in.",
            "de": "Nichts Brauchbares: Die Abmeldung im Browser des Handys widerruft die Refresh Tokens, die aus dieser Anmeldung stammen."
          },
          "whyNot": {
            "en": "Microsoft documents that a single sign-out in the browser ends the cookie session but leaves refresh tokens issued to apps alive.",
            "de": "Microsoft dokumentiert, dass eine Abmeldung im Browser die Cookie-Sitzung beendet, an Apps ausgegebene Refresh Tokens aber gültig lässt."
          }
        }
      ],
      "explanation": {
        "en": "The tokens went to the device that polled, and the CLI keeps them there. At Entra a refresh token is bound to the user and the client, not to a device or session, and a public client redeems it with nothing but its client ID, so whoever can read the cache can act as Mia: Microsoft lists 90 days as the default lifetime for such refresh tokens, and every use returns a fresh one, so regular use keeps the access going until it is revoked. Device code therefore puts a long-lived credential on the polling device: use it only on machines you trust with that, and on shared ones sign out in the CLI or have the sessions revoked in Entra.",
        "de": "Die Tokens gingen an das Gerät, das nachgefragt hat, und das CLI bewahrt sie dort auf. Bei Entra ist ein Refresh Token an Person und Client gebunden, nicht an ein Gerät oder eine Sitzung, und ein Public Client löst es mit nichts als seiner Client-ID ein; wer den Cache lesen kann, handelt also als Mia: Microsoft nennt 90 Tage als Standardlaufzeit solcher Refresh Tokens, und jede Verwendung liefert ein neues, bei regelmässiger Nutzung bleibt der Zugriff also bis zu einem Widerruf bestehen. Device Code legt darum einen langlebigen Ausweis auf das nachfragende Gerät: nur auf Rechnern verwenden, denen man das anvertraut, und auf gemeinsam genutzten im CLI abmelden oder die Sitzungen in Entra widerrufen lassen."
      },
      "lab": [
        {
          "flow": "device-code",
          "step": 14
        }
      ],
      "source": "MS Learn: Refresh tokens in the Microsoft identity platform; RFC 6749 §6; MS Learn: OAuth 2.0 device authorization grant"
    },
    {
      "id": "DC-13",
      "objective": "L5",
      "type": "single",
      "kind": "reasoning",
      "prompt": {
        "en": "Interview question: a public client such as a CLI must use PKCE with the authorization code flow. Why does the device authorization grant get by without PKCE, although the Expenses CLI is a public client there too?",
        "de": "Interviewfrage: Ein Public Client wie ein CLI muss beim Authorization Code Flow PKCE verwenden. Warum kommt der Device Authorization Grant ohne PKCE aus, obwohl das Expenses CLI auch dort ein Public Client ist?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "The user_code works like a code challenge: Entra derives it from the device_code and checks it when Mia types it in.",
            "de": "Der user_code wirkt wie eine Code Challenge: Entra leitet ihn aus dem device_code ab und prüft ihn, wenn Mia ihn eintippt."
          },
          "whyNot": {
            "en": "The user_code is a short random code for humans, which is why the server has to rate-limit guesses; it is not derived from anything and is never redeemed.",
            "de": "Der user_code ist ein kurzer Zufallscode für Menschen, darum muss der Server Rateversuche begrenzen; er ist von nichts abgeleitet und wird nie eingelöst."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "MFA on the phone takes over the role of PKCE, because it proves that the right person approved the sign-in.",
            "de": "MFA auf dem Handy übernimmt die Rolle von PKCE, weil es beweist, dass die richtige Person die Anmeldung freigegeben hat."
          },
          "whyNot": {
            "en": "MFA proves who signs in, not who collects the tokens; device code phishing passes MFA and still hands the tokens to the attacker.",
            "de": "MFA beweist, wer sich anmeldet, nicht wer die Tokens abholt; Device-Code-Phishing besteht MFA und liefert die Tokens trotzdem dem Angreifer."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "No redeemable code passes a browser: the device_code only goes between CLI and Entra, the user_code redeems nothing.",
            "de": "Kein einlösbarer Code läuft über einen Browser: Der device_code geht nur zwischen CLI und Entra; der user_code löst nichts ein."
          },
          "correct": true
        },
        {
          "key": "D",
          "text": {
            "en": "The redirect URI registered for the CLI already pins down where codes may go, which makes PKCE redundant here.",
            "de": "Die für das CLI registrierte Redirect-URI legt schon fest, wohin Codes gehen dürfen, was PKCE hier überflüssig macht."
          },
          "whyNot": {
            "en": "The device flow uses no redirect at all; besides, an exact redirect URI complements PKCE in the code flow, it does not replace it.",
            "de": "Der Device-Ablauf verwendet gar keinen Redirect; ausserdem ergänzt eine exakte Redirect-URI im Code Flow PKCE, sie ersetzt es nicht."
          }
        }
      ],
      "explanation": {
        "en": "PKCE protects the authorization code on its way back through the browser redirect, where it can be intercepted or injected, by proving that whoever redeems it also started the flow. In the device flow the CLI receives the device_code in a direct HTTPS response and sends it only to the token endpoint, with every poll; it never passes through a browser or a person. The device_code thus plays the verifier's role itself, which is why RFC 8628 wants it to have very high entropy; what nothing binds is the person who enters the user_code to the device that started the flow.",
        "de": "PKCE schützt den Authorization Code auf seinem Rückweg über den Redirect im Browser, wo er abgefangen oder eingeschleust werden kann, indem es beweist, dass wer ihn einlöst, den Ablauf auch gestartet hat. Im Device-Ablauf erhält das CLI den device_code in einer direkten HTTPS-Antwort und schickt ihn nur an den Token-Endpunkt, bei jeder Abfrage; er läuft nie über einen Browser oder eine Person. Der device_code übernimmt so selbst die Rolle des Verifiers, darum verlangt RFC 8628 für ihn sehr hohe Entropie; was nichts bindet, ist die Person, die den user_code eingibt, an das Gerät, das den Ablauf gestartet hat."
      },
      "lab": [
        {
          "flow": "device-code",
          "step": 3
        }
      ],
      "source": "RFC 7636 §1; RFC 8628 §3.2, §3.4, §5.1, §5.2; RFC 9700 §2.1.1"
    },
    {
      "id": "DC-14",
      "objective": "L2",
      "type": "single",
      "kind": "diagnose",
      "prompt": {
        "en": "Leo registers a new app for an internal CLI and tests its device code sign-in. The poll at the token endpoint gets the answer below. What is the cause, and what is the right fix?",
        "de": "Leo registriert eine neue App für ein internes CLI und testet dessen Anmeldung per Device Code. Die Abfrage am Token-Endpunkt erhält die Antwort unten. Was ist die Ursache, und was ist die richtige Lösung?"
      },
      "code": [
        {
          "lang": "http",
          "text": "POST /8f2c6d1e-…/oauth2/v2.0/token\ngrant_type=urn:ietf:params:oauth:grant-type:device_code\n&client_id=3a9e5c1f-…\n&device_code=DAQABIQEAAAD…\n\nHTTP/1.1 400 Bad Request\n{\"error\":\"invalid_client\",\"error_description\":\"AADSTS7000218: The request body must contain the following parameter: 'client_assertion' or 'client_secret'.\"}"
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "The CLI has to authenticate itself: create a client secret for the app and ship it in the CLI's configuration.",
            "de": "Das CLI muss sich ausweisen: für die App ein Client Secret erstellen und es in der Konfiguration des CLI mitliefern."
          },
          "whyNot": {
            "en": "A secret shipped with a CLI can be read by every user who installs it, so it proves nothing about the client.",
            "de": "Ein mit dem CLI ausgeliefertes Secret kann jede Person lesen, die es installiert, also beweist es nichts über den Client."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "The poll lacks the user_code; Entra needs it next to the device_code to link the request to the sign-in.",
            "de": "Der Abfrage fehlt der user_code; Entra braucht ihn neben dem device_code, um die Anfrage mit der Anmeldung zu verbinden."
          },
          "whyNot": {
            "en": "The poll carries only the device_code; the user_code is for the person on the code page and never goes to the token endpoint.",
            "de": "Die Abfrage enthält nur den device_code; der user_code ist für die Person auf der Code-Seite und geht nie an den Token-Endpunkt."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "The device_code has expired before the poll; the CLI has to request new codes and show Mia a new user_code.",
            "de": "Der device_code ist vor der Abfrage abgelaufen; das CLI muss neue Codes verlangen und Mia einen neuen user_code zeigen."
          },
          "whyNot": {
            "en": "An expired code gives the error expired_token (AADSTS70019), not a demand for client credentials.",
            "de": "Ein abgelaufener Code ergibt den Fehler expired_token (AADSTS70019), keine Forderung nach Client-Anmeldedaten."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "Entra sees a confidential client, as \"Allow public client flows\" is off; switch it on, without a secret.",
            "de": "Entra sieht einen vertraulichen Client, weil \"Allow public client flows\" aus ist; einschalten, ohne Secret."
          },
          "correct": true
        }
      ],
      "explanation": {
        "en": "A device code request carries no redirect URI, so Entra decides the client type from the app registration's setting \"Allow public client flows\": off means confidential, and a confidential client must send a secret or an assertion, hence AADSTS7000218. A CLI on people's machines cannot keep a secret, so the correct fix is to declare it a public client. That is also why device code tokens are issued without any client authentication, and why Microsoft points out that switching an app to public has security implications.",
        "de": "Eine Device-Code-Anfrage enthält keine Redirect-URI, also leitet Entra die Art des Clients aus der Einstellung \"Allow public client flows\" der App-Registrierung ab: aus heisst vertraulich, und ein vertraulicher Client muss ein Secret oder eine Assertion mitschicken, daher AADSTS7000218. Ein CLI auf den Rechnern der Leute kann kein Geheimnis bewahren, also ist die richtige Lösung, es als Public Client zu deklarieren. Darum werden Device-Code-Tokens auch ohne jede Client-Authentisierung ausgestellt, und darum weist Microsoft darauf hin, dass die Umstellung auf public Folgen für die Sicherheit hat."
      },
      "lab": [
        {
          "flow": "device-code",
          "step": 5
        }
      ],
      "source": "MS Learn: Invalid client error AADSTS7000218; MS Learn: Microsoft Entra error codes; MS Learn: OAuth 2.0 device authorization grant"
    },
    {
      "id": "DC-15",
      "objective": "L1",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "The team behind a smart TV app for Example Corp's meeting rooms wants to avoid device code. Its idea: the TV shows a QR code with an /authorize URL (authorization code + PKCE) whose redirect URI is http://localhost:8400/callback, where the TV app listens. Mia scans it and signs in on her phone. Why does this not work, while device code would?",
        "de": "Das Team einer Smart-TV-App für die Sitzungszimmer von Example Corp will Device Code vermeiden. Seine Idee: Der TV zeigt einen QR-Code mit einer /authorize-URL (Authorization Code + PKCE), deren Redirect-URI http://localhost:8400/callback ist, wo die TV-App lauscht. Mia scannt ihn und meldet sich auf dem Handy an. Warum funktioniert das nicht, Device Code aber schon?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "The TV is a public client, and a public client cannot redeem an authorization code without a secret, which a TV cannot keep.",
            "de": "Der TV ist ein Public Client, und ein Public Client kann einen Authorization Code nicht ohne Secret einlösen, das ein TV nicht bewahren kann."
          },
          "whyNot": {
            "en": "Public clients redeem codes without any secret (RFC 6749 §2.1, with PKCE); the problem is where the code lands, not who redeems it.",
            "de": "Public Clients lösen Codes ohne jedes Secret ein (RFC 6749 §2.1, mit PKCE); das Problem ist, wo der Code landet, nicht wer ihn einlöst."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "The phone's browser follows the redirect to localhost, the phone itself; the code never reaches the TV, so it has nothing to redeem.",
            "de": "Der Browser des Handys folgt dem Redirect zu localhost, zum Handy selbst; der Code erreicht den TV nie, darum hat er nichts einzulösen."
          },
          "correct": true
        },
        {
          "key": "C",
          "text": {
            "en": "A QR code cannot carry the state and code_challenge parameters, so Entra rejects the request before Mia even sees the sign-in page.",
            "de": "Ein QR-Code kann die Parameter state und code_challenge nicht transportieren, darum lehnt Entra die Anfrage ab, bevor Mia die Anmeldeseite sieht."
          },
          "whyNot": {
            "en": "A QR code can hold any URL, including state and code_challenge; the authorization request itself would be fine.",
            "de": "Ein QR-Code kann jede URL enthalten, auch state und code_challenge; die Autorisierungsanfrage selbst wäre in Ordnung."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "The authorization code flow makes Mia type her password on the device that started the flow, here the TV with only its remote control.",
            "de": "Beim Authorization Code Flow muss Mia ihr Passwort auf dem Gerät eintippen, das den Ablauf gestartet hat, hier am TV mit der Fernbedienung."
          },
          "whyNot": {
            "en": "Mia signs in in the browser that opens the URL, here on her phone; the TV never sees her password in either flow.",
            "de": "Mia meldet sich in dem Browser an, der die URL öffnet, hier auf ihrem Handy; der TV sieht ihr Passwort in keinem der beiden Abläufe."
          }
        }
      ],
      "explanation": {
        "en": "A redirect is carried out by the browser that shows the sign-in, and here that is the phone's browser: http://localhost there means the phone, where nothing listens, so the code stays on the phone. A loopback redirect only works when the browser and the app run on the same device (RFC 8252). Device code is built for exactly this split: the TV never has to receive anything, it fetches the tokens itself by polling the token endpoint with its device_code. A QR code is fine in device code too: RFC 8628 lets the server return verification_uri_complete, which the device may show as a QR code.",
        "de": "Einen Redirect führt der Browser aus, der die Anmeldung zeigt, und das ist hier der Browser des Handys: http://localhost heisst dort das Handy, wo nichts lauscht, also bleibt der Code auf dem Handy. Ein Loopback-Redirect funktioniert nur, wenn Browser und App auf demselben Gerät laufen (RFC 8252). Device Code ist genau für diese Trennung gebaut: Der TV muss nie etwas empfangen, er holt die Tokens selbst ab, indem er mit seinem device_code am Token-Endpunkt nachfragt. Ein QR-Code passt auch zu Device Code: RFC 8628 erlaubt dem Server, verification_uri_complete zurückzugeben, die das Gerät als QR-Code zeigen darf."
      },
      "lab": [
        {
          "flow": "device-code",
          "step": 3
        }
      ],
      "source": "RFC 8252 §7.3; RFC 8628 §1, §3.3.1; RFC 6749 §2.1"
    },
    {
      "id": "DC-16",
      "objective": "L3",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "Mia runs `expenses login --use-device-code` on a server. The Expenses CLI keeps the device_code only in the memory of its process. When the code appears, she presses Ctrl+C by mistake, which ends the process. She still enters the code on her phone and completes the sign-in with MFA, then runs `expenses login --use-device-code` again. What happens?",
        "de": "Mia startet auf einem Server `expenses login --use-device-code`. Das Expenses CLI hält den device_code nur im Arbeitsspeicher seines Prozesses. Als der Code erscheint, drückt sie aus Versehen Ctrl+C, was den Prozess beendet. Sie gibt den Code trotzdem auf dem Handy ein und schliesst die Anmeldung mit MFA ab, dann startet sie `expenses login --use-device-code` erneut. Was passiert?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "The new process is signed in at once: Entra has approved the sign-in for Mia and the Expenses CLI, so its first poll returns tokens.",
            "de": "Der neue Prozess ist sofort angemeldet: Entra hat die Anmeldung für Mia und das Expenses CLI freigegeben, also liefert seine erste Abfrage Tokens."
          },
          "whyNot": {
            "en": "A new /devicecode request creates new codes; an approval belongs to the device_code it was given for, not to the user and the app.",
            "de": "Eine neue Anfrage an /devicecode erzeugt neue Codes; eine Freigabe gehört zum device_code, für den sie erteilt wurde, nicht zu Person und App."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "The new process is signed in at once: the phone received the tokens after MFA, and the CLI picks them up through Mia's Entra session.",
            "de": "Der neue Prozess ist sofort angemeldet: Das Handy hat die Tokens nach MFA erhalten, und das CLI holt sie über Mias Entra-Sitzung ab."
          },
          "whyNot": {
            "en": "The phone ends on a confirmation page and holds no token, and the CLI cannot read the phone's browser session.",
            "de": "Das Handy endet auf einer Bestätigungsseite und hält kein Token, und das CLI kann die Browser-Sitzung des Handys nicht lesen."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "Mia has to enter a new code: the new process gets a new device_code, and the approved one was known only to the ended process.",
            "de": "Mia muss einen neuen Code eingeben: Der neue Prozess erhält einen neuen device_code, und den freigegebenen kannte nur der beendete Prozess."
          },
          "correct": true
        },
        {
          "key": "D",
          "text": {
            "en": "Mia has to enter a new code, because Entra had pushed the tokens to the first process right after MFA, and they ended with it.",
            "de": "Mia muss einen neuen Code eingeben, weil Entra die Tokens gleich nach MFA an den ersten Prozess geschickt hatte und sie mit ihm endeten."
          },
          "whyNot": {
            "en": "Entra never pushes tokens; they only come as the answer to a poll, and the first process had ended before it could poll again.",
            "de": "Entra schickt nie von sich aus Tokens; sie kommen nur als Antwort auf eine Abfrage, und der erste Prozess war beendet, bevor er wieder nachfragen konnte."
          }
        }
      ],
      "explanation": {
        "en": "Entra does not approve \"Mia on the Expenses CLI\" but one particular device_code, and it hands out tokens only to a token request that carries exactly that device_code. The only holder of the approved code was the ended process, so nobody ever polls with it; it expires unredeemed after expires_in. The new process starts a new device authorization request, receives a new pair of codes and polls with its own device_code, which is still pending until Mia enters the new user_code.",
        "de": "Entra gibt nicht \"Mia im Expenses CLI\" frei, sondern einen bestimmten device_code, und Tokens gibt es nur auf eine Token-Anfrage hin, die genau diesen device_code enthält. Der einzige Besitzer des freigegebenen Codes war der beendete Prozess, also fragt niemand mehr damit nach; er läuft nach expires_in ungenutzt ab. Der neue Prozess stellt eine neue Device-Anfrage, erhält ein neues Paar Codes und fragt mit seinem eigenen device_code nach, der ausstehend bleibt, bis Mia den neuen user_code eingibt."
      },
      "lab": [
        {
          "flow": "device-code",
          "step": 3
        }
      ],
      "source": "RFC 8628 §3.2, §3.4, §3.5; MS Learn: OAuth 2.0 device authorization grant"
    },
    {
      "id": "DC-17",
      "objective": "L4",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "After a training on device code phishing, Leo switches off \"Allow public client flows\" on the Expenses CLI's app registration, since nobody at Example Corp uses its device code sign-in any more. He reports: \"We are now protected against device code phishing.\" Is he right?",
        "de": "Nach einer Schulung zu Device-Code-Phishing schaltet Leo in der App-Registrierung des Expenses CLI \"Allow public client flows\" aus, da bei Example Corp niemand mehr dessen Anmeldung per Device Code nutzt. Er meldet: \"Jetzt sind wir gegen Device-Code-Phishing geschützt.\" Hat er recht?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "No: an attacker can use another public client, such as Microsoft's Azure CLI; only blocking the flow for users covers every app.",
            "de": "Nein: Ein Angreifer kann einen anderen Public Client nehmen, etwa die Azure CLI von Microsoft; nur eine Sperre für die Benutzer deckt alle Apps ab."
          },
          "correct": true
        },
        {
          "key": "B",
          "text": {
            "en": "No: he must also switch the setting off in every other app registration of Example Corp; then no app is left for an attacker.",
            "de": "Nein: Er muss die Einstellung auch in jeder anderen App-Registrierung von Example Corp ausschalten; dann bleibt einem Angreifer keine App."
          },
          "whyNot": {
            "en": "Example Corp can only change its own registrations; Microsoft's public clients such as Azure CLI stay usable, and only a Conditional Access block for the users covers them.",
            "de": "Example Corp kann nur die eigenen Registrierungen ändern; Public Clients von Microsoft wie die Azure CLI bleiben nutzbar, und nur eine Conditional-Access-Sperre für die Benutzer deckt sie ab."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "Yes: tokens issued to other apps, such as Azure CLI, open nothing at Example Corp, so a phished code would bring the attacker nothing.",
            "de": "Ja: Tokens für andere Apps, etwa die Azure CLI, öffnen bei Example Corp gar nichts, also brächte ein erschlichener Code dem Angreifer nichts."
          },
          "whyNot": {
            "en": "A token for Azure CLI carries Mia's identity and reaches whatever she may do in Azure; the attacker does not need the Expenses API.",
            "de": "Ein Token für die Azure CLI trägt Mias Identität und erreicht, was sie in Azure tun darf; der Angreifer braucht die Expenses API nicht."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "Yes: Entra's code page only accepts codes for apps registered in the user's own tenant, and the CLI was the only such app there.",
            "de": "Ja: Die Code-Seite von Entra nimmt nur Codes für Apps an, die im eigenen Tenant der Person registriert sind, und das CLI war dort die einzige solche App."
          },
          "whyNot": {
            "en": "Multi-tenant apps and Microsoft's own apps can be used by users of any tenant; the code page names the app but does not limit it to the user's tenant.",
            "de": "Multi-Tenant-Apps und Microsofts eigene Apps können Benutzer jedes Tenants verwenden; die Code-Seite nennt die App, beschränkt sie aber nicht auf den Tenant der Person."
          }
        }
      ],
      "explanation": {
        "en": "\"Allow public client flows\" is a property of one app registration: it stops device code for the Expenses CLI, but not for the many other public clients that Mia can sign in to. The attacker does not need Example Corp's app at all: Microsoft's own public clients, such as Azure CLI with `az login --use-device-code`, work for users of any tenant, and the phished token then acts as Mia for whatever that app may call, such as Azure Resource Manager. The control therefore has to sit on the user side: a Conditional Access policy with the condition \"Authentication flows\" that blocks device code for all users and resources, with exceptions only where it is needed.",
        "de": "\"Allow public client flows\" ist eine Eigenschaft einer einzelnen App-Registrierung: Es stoppt Device Code für das Expenses CLI, aber nicht für die vielen anderen Public Clients, bei denen sich Mia anmelden kann. Der Angreifer braucht die App von Example Corp gar nicht: Microsofts eigene Public Clients, etwa die Azure CLI mit `az login --use-device-code`, funktionieren für Benutzer jedes Tenants, und das erschlichene Token handelt dann als Mia für alles, was diese App aufrufen darf, etwa Azure Resource Manager. Die Kontrolle muss darum bei den Benutzern ansetzen: eine Conditional-Access-Richtlinie mit der Bedingung \"Authentication flows\", die Device Code für alle Benutzer und Ressourcen sperrt, mit Ausnahmen nur dort, wo er nötig ist."
      },
      "lab": [
        {
          "flow": "device-code",
          "step": 1,
          "opts": {
            "scenario": "phishing"
          }
        },
        {
          "flow": "device-code",
          "step": 1
        }
      ],
      "source": "RFC 8628 §5.4; MS Learn: Authentication flows as a condition in Conditional Access; MS Learn: Block authentication flows with Conditional Access policy; MS Learn: Sign in with the Azure CLI; MS Learn: Invalid client error AADSTS7000218"
    }
  ]
};

export default QUIZ;
