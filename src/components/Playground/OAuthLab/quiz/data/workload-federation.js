// Quiz content (EN/DE): learning objectives, one lesson per objective and the
// question pool. Facts and sources were reviewed; keep both languages in step.
const QUIZ = {
  "id": "workload-federation",
  "prefix": "WIF",
  "objectives": [
    {
      "id": "L1",
      "text": {
        "en": "Problem and idea: no secret in CI; instead a trust rule (federated credential: issuer, subject, audience).",
        "de": "Problem und Idee: kein Secret in der CI, stattdessen eine Vertrauensregel (Federated Credential: Issuer, Subject, Audience)."
      }
    },
    {
      "id": "L2",
      "text": {
        "en": "The GitHub token: id-token: write, audience api://AzureADTokenExchange, the sub claim (repository, ref or environment).",
        "de": "Das GitHub-Token: id-token: write, Audience api://AzureADTokenExchange, der Claim sub (Repository, Ref oder Environment)."
      }
    },
    {
      "id": "L3",
      "text": {
        "en": "The exchange at Entra: client_credentials with client_assertion (GitHub token), check via GitHub's JWKS, exact match; why a feature branch or pull request fails.",
        "de": "Der Tausch bei Entra: client_credentials mit client_assertion (GitHub-Token), Prüfung über die JWKS von GitHub, exakter Vergleich; warum Feature-Branch oder Pull Request scheitern."
      }
    },
    {
      "id": "L4",
      "text": {
        "en": "Result and authorization: app-only token for ARM, rights through an Azure RBAC role assignment, least privilege.",
        "de": "Ergebnis und Autorisierung: App-Token für ARM, Rechte über eine Azure-RBAC-Rollenzuweisung, Least Privilege."
      }
    },
    {
      "id": "L5",
      "text": {
        "en": "Security design: choice of subject (environment with protection rules vs. branch), who can change the workflow, short lifetimes.",
        "de": "Sicherheitsdesign: Wahl des Subjects (Environment mit Schutzregeln vs. Branch), wer den Workflow ändern kann, kurze Laufzeiten."
      }
    }
  ],
  "lessons": {
    "L1": {
      "title": {
        "en": "A trust rule instead of a stored secret",
        "de": "Eine Vertrauensregel statt eines gespeicherten Secrets"
      },
      "core": {
        "en": "A secret or a certificate key stored in CI is a credential you possess: anyone who can read it can use it in any run on any branch, or copy it out and use it anywhere until it expires, and Entra sees nothing but a valid credential. On GitHub, anyone with write access can read all of the repository's secrets, whatever the branch. Workload identity federation replaces the stored credential with a rule on the app registration, the federated credential: the issuer, subject and audience an external token must match exactly. The actual proof is GitHub's short-lived, signed token for this one run; Entra checks it with GitHub's published keys (fetched from the issuer's JWKS at run time, nothing is uploaded) and compares it with the rule. The issuer alone is not enough, because every repository on GitHub gets tokens from the same issuer; the subject narrows trust to one repository and branch or environment.",
        "de": "Ein Secret oder ein Zertifikatsschlüssel, der in der CI gespeichert ist, ist ein Ausweis, den man besitzt: Wer ihn lesen kann, kann ihn in jedem Lauf auf jedem Branch verwenden oder hinauskopieren und überall nutzen, bis er abläuft, und Entra sieht nur einen gültigen Nachweis. Auf GitHub kann jede Person mit Schreibrechten alle Secrets des Repositorys lesen, unabhängig vom Branch. Workload Identity Federation ersetzt den gespeicherten Nachweis durch eine Regel an der App-Registrierung, den Federated Credential: Issuer, Subject und Audience, die ein fremdes Token exakt treffen muss. Der eigentliche Nachweis ist das kurzlebige, signierte Token von GitHub für genau diesen Lauf; Entra prüft es mit den veröffentlichten Schlüsseln von GitHub (zur Laufzeit aus der JWKS des Ausstellers geholt, hochgeladen wird nichts) und vergleicht es mit der Regel. Der Issuer allein genügt nicht, weil jedes Repository auf GitHub Tokens vom selben Aussteller erhält; erst das Subject beschränkt das Vertrauen auf ein Repository und einen Branch oder ein Environment."
      },
      "pitfalls": [
        {
          "en": "\"Federation still needs some secret, kept by GitHub or uploaded as GitHub's key\" – the rule contains only public facts, so nothing can leak or needs rotation, and GitHub can change its keys freely.",
          "de": "\"Federation braucht trotzdem ein Secret, von GitHub verwahrt oder als Schlüssel von GitHub hochgeladen\" – die Regel enthält nur öffentliche Angaben, also kann nichts lecken oder muss rotiert werden, und GitHub kann seine Schlüssel frei wechseln."
        },
        {
          "en": "\"With a stored key Entra could check the branch too\" – a self-signed assertion contains whatever the key holder writes; only GitHub's token is a statement about the run that Entra can match against a rule.",
          "de": "\"Mit einem gespeicherten Schlüssel könnte Entra den Branch auch prüfen\" – eine selbst signierte Assertion enthält, was der Schlüsselinhaber hineinschreibt; nur das Token von GitHub ist eine Aussage über den Lauf, die Entra mit einer Regel vergleichen kann."
        }
      ],
      "takeaway": {
        "en": "Federation replaces a secret you hold with a rule about who you are: Entra accepts GitHub's signed statement about a run only if issuer, subject and audience match exactly.",
        "de": "Federation ersetzt ein Secret, das man besitzt, durch eine Regel darüber, wer man ist: Entra akzeptiert die signierte Aussage von GitHub über einen Lauf nur, wenn Issuer, Subject und Audience exakt passen."
      },
      "deep": {
        "en": "Leo has write access to example/expenses-api but may not push to main (branch protection). (1) Before the switch, the certificate's private key of expenses-deploy is a repository secret. (2) Leo pushes feature/x with a workflow that reads the secret and signs a client assertion; Entra sees a valid signature and issues a token, and Leo could also copy the key out. (3) After the switch only the federated credential for main exists. (4) Leo's run gets a genuine GitHub token whose subject names feature/x. (5) Entra verifies GitHub's signature, finds no rule with that subject and refuses. The trust boundary has moved from \"who can read the secret\" to \"who can produce a run on main\", which branch protection controls.",
        "de": "Leo hat Schreibrechte auf example/expenses-api, darf aber nicht auf main pushen (Branch Protection). (1) Vor der Umstellung ist der private Schlüssel des Zertifikats von expenses-deploy ein Repository-Secret. (2) Leo pusht feature/x mit einem Workflow, der das Secret liest und eine Client Assertion signiert; Entra sieht eine gültige Signatur und stellt ein Token aus, und Leo könnte den Schlüssel auch hinauskopieren. (3) Nach der Umstellung gibt es nur noch den Federated Credential für main. (4) Leos Lauf erhält ein echtes GitHub-Token, dessen Subject feature/x nennt. (5) Entra prüft die Signatur von GitHub, findet keine Regel mit diesem Subject und lehnt ab. Die Vertrauensgrenze hat sich von \"wer kann das Secret lesen\" zu \"wer kann einen Lauf auf main erzeugen\" verschoben, und das regelt die Branch Protection."
      },
      "lab": [
        {
          "flow": "workload-federation",
          "step": 8
        },
        {
          "flow": "workload-federation",
          "step": 1,
          "opts": {
            "run": "feature"
          }
        }
      ],
      "source": "MS Learn: Workload identity federation; GitHub Docs: Configuring OpenID Connect in Azure; GitHub Docs: Secure use reference"
    },
    "L2": {
      "title": {
        "en": "The GitHub token: permission, audience, subject",
        "de": "Das GitHub-Token: Berechtigung, Audience, Subject"
      },
      "core": {
        "en": "A job can only request an OIDC token from GitHub if the workflow grants `id-token: write`; once a permissions block exists, every permission it does not list is off, so without that line the login step fails on the runner and Entra is never contacted. This token is not the GITHUB_TOKEN, which is an access token for GitHub's own API. The runner asks for the audience api://AzureADTokenExchange (azure/login does so); without an audience parameter GitHub still issues a token, but with its default aud, the repository owner's URL, and Entra refuses it as an audience mismatch. Entra, the receiver of this token, checks its aud against the federated credential; the scope only sets the audience of Entra's own new token, and Azure Resource Manager never sees GitHub's token. The sub claim describes the run: repository plus ref (branch), or the environment if the job uses one, or pull_request for pull request runs.",
        "de": "Ein Job kann bei GitHub nur dann ein OIDC-Token verlangen, wenn der Workflow `id-token: write` erlaubt; sobald es einen permissions-Block gibt, ist jede Berechtigung aus, die er nicht nennt, ohne diese Zeile scheitert der Login-Schritt also schon auf dem Runner, und Entra wird nie gefragt. Dieses Token ist nicht das GITHUB_TOKEN, das ein Access Token für die API von GitHub selbst ist. Der Runner verlangt die Audience api://AzureADTokenExchange (azure/login tut das); ohne audience-Parameter stellt GitHub trotzdem ein Token aus, aber mit seiner Standard-Audience, der URL des Repository-Besitzers, und Entra lehnt es wegen falscher Audience ab. Entra, der Empfänger dieses Tokens, prüft dessen aud gegen den Federated Credential; der Scope bestimmt nur die Audience des eigenen neuen Entra-Tokens, und Azure Resource Manager sieht das GitHub-Token nie. Der Claim sub beschreibt den Lauf: Repository plus Ref (Branch), oder das Environment, wenn der Job eines verwendet, oder pull_request bei Pull-Request-Läufen."
      },
      "pitfalls": [
        {
          "en": "\"A missing permission shows up as an Entra error\" – without `id-token: write` no GitHub token exists, so nothing can reach Entra; the failure is on the runner.",
          "de": "\"Eine fehlende Berechtigung zeigt sich als Fehler bei Entra\" – ohne `id-token: write` gibt es gar kein GitHub-Token, also kann nichts bei Entra ankommen; der Fehler liegt auf dem Runner."
        },
        {
          "en": "\"aud is checked later by ARM, or only has to match the requested scope\" – the audience binding is checked by Entra against the credential, so that a GitHub token minted for another service cannot be replayed at Entra.",
          "de": "\"aud prüft später ARM, oder es muss nur zum verlangten Scope passen\" – die Bindung an die Audience prüft Entra gegen den Credential, damit ein GitHub-Token, das für einen anderen Dienst ausgestellt wurde, nicht bei Entra wiederverwendet werden kann."
        }
      ],
      "takeaway": {
        "en": "GitHub issues an OIDC token only with `id-token: write`, and Entra accepts it only if its aud is api://AzureADTokenExchange and its sub describes a trusted run exactly.",
        "de": "GitHub stellt ein OIDC-Token nur mit `id-token: write` aus, und Entra akzeptiert es nur, wenn sein aud api://AzureADTokenExchange ist und sein sub einen vertrauten Lauf exakt beschreibt."
      },
      "deep": {
        "en": "Two tokens, two audiences: (1) The workflow grants `id-token: write` (next to `contents: read`). (2) The runner asks GitHub's token service for a token with audience api://AzureADTokenExchange. (3) GitHub returns a JWT with iss https://token.actions.githubusercontent.com, that aud, and a sub such as repo:example@81234567/expenses-api@734512908:ref:refs/heads/main. (4) The runner presents it to Entra with scope https://management.azure.com/.default. (5) Entra checks iss, sub and aud of the GitHub token against the credential and issues its own token, whose aud is https://management.azure.com. (6) A team's own script that omits the audience gets aud https://github.com/example in step 3, and Entra refuses in step 5 although the token is genuine.",
        "de": "Zwei Tokens, zwei Audiences: (1) Der Workflow erlaubt `id-token: write` (neben `contents: read`). (2) Der Runner verlangt beim Token-Dienst von GitHub ein Token mit Audience api://AzureADTokenExchange. (3) GitHub gibt ein JWT zurück mit iss https://token.actions.githubusercontent.com, dieser aud und einem sub wie repo:example@81234567/expenses-api@734512908:ref:refs/heads/main. (4) Der Runner legt es Entra mit dem Scope https://management.azure.com/.default vor. (5) Entra prüft iss, sub und aud des GitHub-Tokens gegen den Credential und stellt ein eigenes Token aus, dessen aud https://management.azure.com ist. (6) Das eigene Skript eines Teams, das die Audience weglässt, erhält in Schritt 3 aud https://github.com/example, und Entra lehnt in Schritt 5 ab, obwohl das Token echt ist."
      },
      "lab": [
        {
          "flow": "workload-federation",
          "step": 1
        }
      ],
      "source": "GitHub Docs: About security hardening with OpenID Connect; GitHub Docs: OIDC token claims; MS Learn: Workload identity federation"
    },
    "L3": {
      "title": {
        "en": "The exchange at Entra: client credentials, exact match",
        "de": "Der Tausch bei Entra: Client Credentials, exakter Vergleich"
      },
      "core": {
        "en": "On the wire the \"exchange\" is an ordinary client credentials request: grant_type=client_credentials and a resource/.default scope say what is requested (an app-only token), while client_assertion_type …jwt-bearer and client_assertion say how the client authenticates, here with GitHub's token instead of a secret or a self-signed assertion. It is therefore neither an RFC 8693 token exchange (no subject_token), nor the JWT bearer authorization grant (no grant_type jwt-bearer with an assertion parameter), nor on-behalf-of (no user anywhere). The runner brings GitHub's token; Entra fetches only GitHub's public keys, checks signature and lifetime, then compares iss, sub and aud with the federated credentials on the app. A federated credential as used in the lab is compared character by character and case-sensitively: no wildcards, no prefixes, no normalisation, not even between two notations of the same repository. A genuine token that describes another run (a feature branch, a pull request) matches no rule, so Entra refuses and no token reaches Azure.",
        "de": "Auf der Leitung ist der \"Tausch\" eine gewöhnliche Client-Credentials-Anfrage: grant_type=client_credentials und ein Scope Ressource/.default sagen, was verlangt wird (ein App-Token), client_assertion_type …jwt-bearer und client_assertion sagen, wie sich der Client ausweist, hier mit dem GitHub-Token statt mit einem Secret oder einer selbst signierten Assertion. Es ist also weder ein Token Exchange nach RFC 8693 (kein subject_token) noch der JWT-Bearer-Grant (kein grant_type jwt-bearer mit Parameter assertion) noch On-Behalf-Of (nirgends eine Person). Das GitHub-Token bringt der Runner; Entra holt nur die öffentlichen Schlüssel von GitHub, prüft Signatur und Laufzeit und vergleicht dann iss, sub und aud mit den Federated Credentials der App. Ein Federated Credential, wie ihn das Lab verwendet, wird Zeichen für Zeichen und mit Gross- und Kleinschreibung verglichen: keine Platzhalter, keine Präfixe, keine Normalisierung, nicht einmal zwischen zwei Schreibweisen desselben Repositorys. Ein echtes Token, das einen anderen Lauf beschreibt (einen Feature-Branch, einen Pull Request), passt zu keiner Regel, also lehnt Entra ab, und kein Token erreicht Azure."
      },
      "pitfalls": [
        {
          "en": "\"A pull request into main counts as main\" – for a pull_request run GitHub puts …:pull_request into sub, not the target branch, so a credential for main does not match.",
          "de": "\"Ein Pull Request nach main zählt als main\" – bei einem pull_request-Lauf schreibt GitHub …:pull_request in sub, nicht den Ziel-Branch, also passt ein Credential für main nicht."
        },
        {
          "en": "\"main-hotfix, Main or the name-based form of the same repository is close enough\" – the comparison is exact; a different string is a different subject.",
          "de": "\"main-hotfix, Main oder die namensbasierte Form desselben Repositorys sind nah genug\" – verglichen wird exakt; eine andere Zeichenkette ist ein anderes Subject."
        }
      ],
      "takeaway": {
        "en": "Federation at Entra is client credentials with GitHub's token as the client assertion, and it succeeds only if iss, sub and aud match a federated credential exactly.",
        "de": "Federation bei Entra ist Client Credentials mit dem GitHub-Token als Client Assertion, und sie gelingt nur, wenn iss, sub und aud exakt zu einem Federated Credential passen."
      },
      "deep": {
        "en": "Leo opens pull request #42 from feature/x into main; the workflow runs on pull_request. (1) The job has `id-token: write`, so GitHub issues a valid token, with a sub ending in :pull_request. (2) The runner sends POST /token with grant_type=client_credentials and that token as client_assertion. (3) Entra fetches GitHub's JWKS and the signature checks out. (4) Entra compares the subject with the only credential, which names refs/heads/main: no match, refusal (AADSTS700213 in the lab). (5) No Entra token exists, so ARM is never involved. That is the intended result: unmerged code cannot deploy; allowing it would take a separate credential with the pull_request subject, which widens trust.",
        "de": "Leo eröffnet Pull Request #42 von feature/x nach main; der Workflow läuft bei pull_request. (1) Der Job hat `id-token: write`, also stellt GitHub ein gültiges Token aus, mit einem sub, das auf :pull_request endet. (2) Der Runner schickt POST /token mit grant_type=client_credentials und diesem Token als client_assertion. (3) Entra holt die JWKS von GitHub, und die Signatur stimmt. (4) Entra vergleicht das Subject mit dem einzigen Credential, der refs/heads/main nennt: kein Treffer, Ablehnung (im Lab AADSTS700213). (5) Es gibt kein Entra-Token, also ist ARM gar nie beteiligt. Genau das ist gewollt: Nicht gemergter Code kann nicht deployen; das zu erlauben, bräuchte einen eigenen Credential mit dem Subject pull_request, der das Vertrauen erweitert."
      },
      "lab": [
        {
          "flow": "workload-federation",
          "step": 2
        },
        {
          "flow": "workload-federation",
          "step": 3,
          "opts": {
            "run": "pr"
          }
        }
      ],
      "source": "RFC 7523 §2.1, §2.2; RFC 8693 §2.1; MS Learn: Client credentials flow; MS Learn: Workload identity federation; GitHub Docs: OIDC reference"
    },
    "L4": {
      "title": {
        "en": "Entra's token says who; Azure RBAC says what",
        "de": "Das Entra-Token sagt wer, Azure RBAC sagt was"
      },
      "core": {
        "en": "Entra answers with its own app-only access token for exactly one resource, here Azure Resource Manager (aud https://management.azure.com); GitHub's claims such as repository and branch are not carried over, and Azure roles are never inside the token. ARM validates the token, takes the service principal's object ID (oid) and looks up the Azure RBAC role assignments at the target scope; Entra API permissions (scp or roles for APIs) are a separate system and play no part. Federated credentials only decide which runs may sign in as the app; they grant no Azure rights, and the scope names a resource, never a resource group. A 403 AuthorizationFailed means ARM accepted the token and knows the caller; the fix is a role assignment at the narrowest scope that does the job (least privilege), and fresh assignments can take a few minutes to apply. Each further resource, such as Key Vault, needs its own Entra token, and each new token needs a GitHub token that is still valid, because GitHub's token is deliberately short-lived.",
        "de": "Entra antwortet mit einem eigenen App-only-Access-Token für genau eine Ressource, hier Azure Resource Manager (aud https://management.azure.com); Claims von GitHub wie Repository und Branch werden nicht übernommen, und Azure-Rollen stehen nie im Token. ARM prüft das Token, nimmt die Objekt-ID des Service Principals (oid) und schaut die Azure-RBAC-Rollenzuweisungen auf dem Ziel-Scope nach; API-Berechtigungen in Entra (scp oder roles für APIs) sind ein anderes System und spielen keine Rolle. Federated Credentials entscheiden nur, welche Läufe sich als die App anmelden dürfen; Azure-Rechte geben sie keine, und der Scope nennt eine Ressource, nie eine Ressourcengruppe. Ein 403 AuthorizationFailed heisst, dass ARM das Token akzeptiert hat und den Aufrufer kennt; die Lösung ist eine Rollenzuweisung auf dem engsten Scope, der genügt (Least Privilege), und neue Zuweisungen können einige Minuten brauchen, bis sie wirken. Jede weitere Ressource, etwa Key Vault, braucht ein eigenes Entra-Token, und jedes neue Token braucht ein noch gültiges GitHub-Token, weil das GitHub-Token absichtlich kurzlebig ist."
      },
      "pitfalls": [
        {
          "en": "\"Add a federated credential or a resource-group scope to reach another resource group\" – identity already works; rights come only from an RBAC role assignment on that scope.",
          "de": "\"Einen Federated Credential oder einen Scope für die Ressourcengruppe ergänzen, um eine weitere Ressourcengruppe zu erreichen\" – die Identität funktioniert schon; Rechte kommen nur aus einer RBAC-Rollenzuweisung auf diesem Scope."
        },
        {
          "en": "\"The ARM token is still valid, so it can serve Key Vault, or the first GitHub token can be presented again later\" – one token, one audience, and an expired GitHub token is refused like any expired JWT.",
          "de": "\"Das ARM-Token gilt noch, also taugt es auch für Key Vault, oder das erste GitHub-Token lässt sich später nochmals vorlegen\" – ein Token, eine Audience, und ein abgelaufenes GitHub-Token wird abgelehnt wie jedes abgelaufene JWT."
        }
      ],
      "takeaway": {
        "en": "Federation answers who the pipeline is; Azure RBAC answers what it may do, so grant the role on the narrowest scope that works.",
        "de": "Federation beantwortet, wer die Pipeline ist; Azure RBAC beantwortet, was sie darf, also die Rolle auf dem engsten Scope zuweisen, der genügt."
      },
      "deep": {
        "en": "A long deploy job: (1) 10:02 the runner gets a GitHub token valid until 10:07 and exchanges it for an ARM token valid until about 11:02. (2) The PUT into rg-expenses succeeds: ARM finds Contributor for the service principal's oid on that resource group. (3) The PUT into rg-expenses-prod gets 403 AuthorizationFailed, naming the client ID and the object ID: identity is fine, the role is missing; fix it with a role on rg-expenses-prod itself, not Contributor on the subscription. (4) At 10:31 a step asks Entra for a Key Vault token with the GitHub token from 10:02 and gets \"Client assertion is not within its valid time range\", because exp was 10:07 by Entra's clock. (5) The fix is to request a fresh GitHub token right before that exchange, or to do all exchanges early in the job.",
        "de": "Ein langer Deploy-Job: (1) Um 10:02 erhält der Runner ein GitHub-Token, gültig bis 10:07, und tauscht es gegen ein ARM-Token, gültig bis etwa 11:02. (2) Der PUT in rg-expenses gelingt: ARM findet für die oid des Service Principals Contributor auf dieser Ressourcengruppe. (3) Der PUT in rg-expenses-prod erhält 403 AuthorizationFailed mit Client-ID und Objekt-ID: Die Identität stimmt, die Rolle fehlt; Lösung ist eine Rolle auf rg-expenses-prod selbst, nicht Contributor auf dem Abonnement. (4) Um 10:31 verlangt ein Schritt bei Entra ein Token für Key Vault mit dem GitHub-Token von 10:02 und erhält \"Client assertion is not within its valid time range\", weil exp nach Entras Uhr 10:07 war. (5) Die Lösung: kurz vor diesem Tausch ein frisches GitHub-Token verlangen oder alle Tausche früh im Job erledigen."
      },
      "lab": [
        {
          "flow": "workload-federation",
          "step": 3
        }
      ],
      "source": "MS Learn: Azure RBAC overview; MS Learn: Troubleshoot Azure RBAC; MS Learn: Access token claims reference; MS Learn: Client credentials flow; RFC 7519 §4.1.4"
    },
    "L5": {
      "title": {
        "en": "Security design: whoever can produce the subject can deploy",
        "de": "Sicherheitsdesign: Wer das Subject erzeugen kann, kann deployen"
      },
      "core": {
        "en": "With federation the question is no longer who holds a secret but who can make a run with the trusted subject happen. A branch subject (…:ref:refs/heads/main) trusts everyone who can get code onto main, including changes to the workflow file itself, so branch protection (required reviews, no direct or force pushes) becomes part of the security design. An environment subject (…:environment:production) puts a human gate in front of the token itself when the environment requires reviewers; but this subject contains no branch, so the environment's \"Deployment branches and tags\" setting has to carry the branch restriction. Adding `environment:` to a job changes its subject, so the federated credential must be changed with it, or Entra refuses. Shorter token lifetimes limit how long a stolen token is useful, not who can obtain one; moving client-id and tenant-id into secrets changes nothing, because they are public identifiers.",
        "de": "Mit Federation ist die Frage nicht mehr, wer ein Secret hat, sondern wer einen Lauf mit dem vertrauten Subject auslösen kann. Ein Branch-Subject (…:ref:refs/heads/main) vertraut jedem, der Code auf main bringen kann, auch Änderungen an der Workflow-Datei selbst; Branch Protection (verlangte Reviews, keine direkten Pushes, kein Force Push) wird so Teil des Sicherheitsdesigns. Ein Environment-Subject (…:environment:production) setzt eine menschliche Freigabe vor das Token selbst, wenn das Environment Reviewer verlangt; dieses Subject enthält aber keinen Branch, also muss die Einstellung \"Deployment branches and tags\" des Environments die Branch-Beschränkung übernehmen. Wer einem Job `environment:` hinzufügt, ändert sein Subject; der Federated Credential muss also mitgeändert werden, sonst lehnt Entra ab. Kürzere Token-Laufzeiten begrenzen, wie lange ein gestohlenes Token nützt, nicht wer eines bekommt; client-id und tenant-id in Secrets zu verschieben, ändert nichts, weil es öffentliche Kennungen sind."
      },
      "pitfalls": [
        {
          "en": "\"With an environment the subject still ends with the branch, or environments only run on the default branch\" – the subject is repo:…:environment:NAME, and with \"No restriction\" a job from any branch may use the environment once a reviewer approves.",
          "de": "\"Mit Environment endet das Subject weiterhin mit dem Branch, oder Environments laufen nur auf dem Standard-Branch\" – das Subject ist repo:…:environment:NAME, und mit \"No restriction\" darf ein Job aus jedem Branch das Environment nutzen, sobald ein Reviewer freigibt."
        },
        {
          "en": "\"A credential for pull_request makes the pipeline safer because changes are tested before merging\" – it widens trust to unmerged code.",
          "de": "\"Ein Credential für pull_request macht die Pipeline sicherer, weil Änderungen vor dem Merge getestet werden\" – er erweitert das Vertrauen auf nicht gemergten Code."
        }
      ],
      "takeaway": {
        "en": "Pick the subject that encodes your release gate, ideally a protected environment with required reviewers and a branch restriction, because whoever can produce that subject can deploy.",
        "de": "Das Subject wählen, das die eigene Freigabeschranke abbildet, am besten ein geschütztes Environment mit verlangten Reviewern und Branch-Beschränkung, denn wer dieses Subject erzeugen kann, kann deployen."
      },
      "deep": {
        "en": "(1) Start: the credential trusts …:ref:refs/heads/main; anyone who can push to main can deploy, so branch protection on main is the real gate. (2) The team adds `environment: production` (one required reviewer) to the deploy job and changes nothing else; after approval the run fails at Entra, because its subject is now …:environment:production. (3) They switch the credential to the environment subject; deploys work again, and only approved jobs get a token. (4) The environment's \"Deployment branches and tags\" is still \"No restriction\": Leo pushes feature/x with a job that uses production, the job waits for the reviewer, and once approved Entra accepts, since the subject names no branch. (5) Final design: environment with required reviewer, \"Selected branches and tags\" set to main (or \"Protected branches only\"), plus branch protection on main.",
        "de": "(1) Ausgangslage: Der Credential vertraut …:ref:refs/heads/main; jeder, der auf main pushen kann, kann deployen, also ist die Branch Protection auf main die eigentliche Schranke. (2) Das Team ergänzt den Deploy-Job um `environment: production` (ein verlangter Reviewer) und ändert sonst nichts; nach der Freigabe scheitert der Lauf bei Entra, weil sein Subject jetzt …:environment:production lautet. (3) Es stellt den Credential auf das Environment-Subject um; Deployments gehen wieder, und nur freigegebene Jobs erhalten ein Token. (4) \"Deployment branches and tags\" des Environments steht noch auf \"No restriction\": Leo pusht feature/x mit einem Job, der production verwendet, der Job wartet auf den Reviewer, und nach der Freigabe akzeptiert Entra, weil das Subject keinen Branch nennt. (5) Endgültiges Design: Environment mit verlangtem Reviewer, \"Selected branches and tags\" auf main (oder \"Protected branches only\") und dazu Branch Protection auf main."
      },
      "lab": [
        {
          "flow": "workload-federation",
          "step": 8
        }
      ],
      "source": "GitHub Docs: OIDC reference; GitHub Docs: Managing environments for deployment; GitHub Docs: About security hardening with OpenID Connect; MS Learn: Workload identity federation"
    }
  },
  "questions": [
    {
      "id": "WIF-01",
      "objective": "L1",
      "type": "single",
      "kind": "reasoning",
      "prompt": {
        "en": "The app registration expenses-deploy has no client secret and no certificate. What, then, lets Entra accept a token request from the deploy pipeline as coming from expenses-deploy?",
        "de": "Die App-Registrierung expenses-deploy hat weder Client Secret noch Zertifikat. Was erlaubt es Entra dann, eine Token-Anfrage der Deploy-Pipeline als Anfrage von expenses-deploy anzuerkennen?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "GitHub's public signing key, uploaded to the app registration in place of a certificate file.",
            "de": "Der öffentliche Signaturschlüssel von GitHub, anstelle einer Zertifikatsdatei in die App-Registrierung hochgeladen."
          },
          "whyNot": {
            "en": "Nothing is uploaded: Entra fetches GitHub's keys from the issuer's JWKS at run time, so GitHub can rotate them freely.",
            "de": "Hochgeladen wird nichts: Entra holt die Schlüssel von GitHub zur Laufzeit aus der JWKS des Ausstellers, so kann GitHub sie frei wechseln."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "A federated credential: issuer, subject and audience that a token must match exactly.",
            "de": "Ein Federated Credential: Issuer, Subject und Audience, die ein Token exakt treffen muss."
          },
          "correct": true
        },
        {
          "key": "C",
          "text": {
            "en": "A client secret that GitHub keeps in its own vault and injects into each job at run time.",
            "de": "Ein Client Secret, das GitHub in seinem eigenen Tresor aufbewahrt und jedem Job zur Laufzeit mitgibt."
          },
          "whyNot": {
            "en": "That would just be a stored secret again, the very thing federation removes.",
            "de": "Das wäre wieder ein gespeichertes Secret, genau das, was Federation abschafft."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "A trust in GitHub as an issuer: Entra accepts any token that GitHub signed for this app.",
            "de": "Ein Vertrauen in GitHub als Aussteller: Entra akzeptiert jedes Token, das GitHub für diese App signiert hat."
          },
          "whyNot": {
            "en": "Trusting the issuer alone would let every repository on GitHub sign in as expenses-deploy; the subject restricts it to one repository and branch.",
            "de": "Allein dem Aussteller zu vertrauen, liesse jedes Repository auf GitHub als expenses-deploy hinein; erst das Subject beschränkt es auf ein Repository und einen Branch."
          }
        }
      ],
      "explanation": {
        "en": "The federated credential is a rule, not a secret: it names the issuer, subject and audience a token must carry to count as the app's credential. The actual proof is GitHub's short-lived, signed token for this one run, which Entra verifies with GitHub's published keys and then compares with the rule. Because the rule contains only public facts, there is nothing that can leak, expire or need rotation.",
        "de": "Der Federated Credential ist eine Regel, kein Geheimnis: Er nennt Issuer, Subject und Audience, die ein Token tragen muss, damit es als Ausweis der App gilt. Der eigentliche Nachweis ist das kurzlebige, signierte Token von GitHub für genau diesen Lauf; Entra prüft es mit den veröffentlichten Schlüsseln von GitHub und vergleicht es dann mit der Regel. Weil die Regel nur öffentliche Angaben enthält, gibt es nichts, das lecken, ablaufen oder rotiert werden müsste."
      },
      "lab": [
        {
          "flow": "workload-federation",
          "step": 8
        }
      ],
      "source": "MS Learn: Workload identity federation; GitHub Docs: Configuring OpenID Connect in Azure"
    },
    {
      "id": "WIF-02",
      "objective": "L2",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "A developer copies the azure/login step (client-id, tenant-id, subscription-id) into a new workflow. The workflow's permissions block lists only `contents: read`. The deploy job fails. Where does it fail, and why?",
        "de": "Ein Entwickler kopiert den Schritt azure/login (client-id, tenant-id, subscription-id) in einen neuen Workflow. Der permissions-Block des Workflows enthält nur `contents: read`. Der Deploy-Job schlägt fehl. Wo und warum?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "At Entra: it answers AADSTS700213 because the subject of GitHub's token does not match.",
            "de": "Bei Entra: Es antwortet mit AADSTS700213, weil das Subject des GitHub-Tokens nicht passt."
          },
          "whyNot": {
            "en": "A subject mismatch requires a GitHub token to reach Entra; here none was ever issued.",
            "de": "Ein falsches Subject setzt voraus, dass ein GitHub-Token bei Entra ankommt; hier wurde nie eines ausgestellt."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "At Azure Resource Manager: the Entra token arrives without the Contributor role in it.",
            "de": "Bei Azure Resource Manager: Das Entra-Token kommt ohne die Rolle Contributor an."
          },
          "whyNot": {
            "en": "No Entra token was issued; besides, Azure roles are never inside the token but looked up by ARM.",
            "de": "Es wurde kein Entra-Token ausgestellt; ausserdem stehen Azure-Rollen nie im Token, ARM schaut sie nach."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "On the runner: without `id-token: write` the job cannot request a GitHub token at all.",
            "de": "Auf dem Runner: Ohne `id-token: write` kann der Job gar kein GitHub-Token verlangen."
          },
          "correct": true
        },
        {
          "key": "D",
          "text": {
            "en": "At Entra: azure/login sends the job's GITHUB_TOKEN instead, and Entra rejects its issuer.",
            "de": "Bei Entra: azure/login schickt stattdessen das GITHUB_TOKEN des Jobs, und Entra lehnt dessen Aussteller ab."
          },
          "whyNot": {
            "en": "The GITHUB_TOKEN is an access token for GitHub's own API, not an OIDC token, and azure/login does not substitute it.",
            "de": "Das GITHUB_TOKEN ist ein Access Token für die API von GitHub selbst, kein OIDC-Token, und azure/login verwendet es nicht als Ersatz."
          }
        }
      ],
      "explanation": {
        "en": "The job only receives the address and request token for GitHub's OIDC token service if the workflow grants `id-token: write`. Once a permissions block exists, every permission it does not list is off, so here the job has nothing to present to Entra and the login step fails on the runner. Entra is never contacted.",
        "de": "Adresse und Anfrage-Token für den OIDC-Token-Dienst von GitHub bekommt der Job nur, wenn der Workflow `id-token: write` erlaubt. Sobald es einen permissions-Block gibt, ist jede Berechtigung aus, die er nicht nennt; der Job hat also nichts, was er Entra vorlegen könnte, und der Login-Schritt scheitert schon auf dem Runner. Entra wird gar nie gefragt."
      },
      "lab": [
        {
          "flow": "workload-federation",
          "step": 1
        }
      ],
      "source": "GitHub Docs: About security hardening with OpenID Connect"
    },
    {
      "id": "WIF-03",
      "objective": "L2",
      "type": "single",
      "kind": "read",
      "prompt": {
        "en": "A team replaces azure/login with its own script. The script calls GitHub's token service without an audience parameter. The decoded GitHub token looks like this (excerpt). The federated credential on expenses-deploy is unchanged. What happens at the exchange?",
        "de": "Ein Team ersetzt azure/login durch ein eigenes Skript. Das Skript ruft den Token-Dienst von GitHub ohne audience-Parameter auf. Das dekodierte GitHub-Token sieht so aus (Auszug). Der Federated Credential von expenses-deploy ist unverändert. Was passiert beim Tausch?"
      },
      "code": [
        {
          "lang": "json",
          "text": "{\n  \"iss\": \"https://token.actions.githubusercontent.com\",\n  \"sub\": \"repo:example@81234567/expenses-api@734512908:ref:refs/heads/main\",\n  \"aud\": \"https://github.com/example\",\n  \"ref\": \"refs/heads/main\",\n  \"repository\": \"example/expenses-api\"\n}"
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Entra refuses: the token is genuine, but its aud is not api://AzureADTokenExchange as the credential requires.",
            "de": "Entra lehnt ab: Das Token ist echt, aber sein aud ist nicht api://AzureADTokenExchange, wie es der Credential verlangt."
          },
          "correct": true
        },
        {
          "key": "B",
          "text": {
            "en": "Entra accepts: issuer and subject match, and aud is only checked later by Azure Resource Manager.",
            "de": "Entra akzeptiert: Issuer und Subject passen, und aud prüft erst später Azure Resource Manager."
          },
          "whyNot": {
            "en": "ARM never sees GitHub's token; Entra is the receiver of this token and must check its audience itself.",
            "de": "ARM sieht das GitHub-Token nie; Empfänger dieses Tokens ist Entra, und Entra muss seine Audience selbst prüfen."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "Entra accepts: aud only has to name the resource requested in scope, and that check happens on its own new token.",
            "de": "Entra akzeptiert: aud muss nur die im Scope verlangte Ressource nennen, und das prüft es an seinem eigenen neuen Token."
          },
          "whyNot": {
            "en": "The scope decides the audience of Entra's new token; the audience of the incoming GitHub token is checked against the credential.",
            "de": "Der Scope bestimmt die Audience des neuen Entra-Tokens; die Audience des eingehenden GitHub-Tokens wird gegen den Credential geprüft."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "Nothing reaches Entra: GitHub refuses to issue a token when the request names no audience.",
            "de": "Bei Entra kommt nichts an: GitHub verweigert ein Token, wenn die Anfrage keine Audience nennt."
          },
          "whyNot": {
            "en": "GitHub does issue a token without the parameter; it just uses the default audience.",
            "de": "GitHub stellt auch ohne den Parameter ein Token aus, nur mit der Standard-Audience."
          }
        }
      ],
      "explanation": {
        "en": "Without an audience parameter GitHub uses its default, the URL of the repository owner, as shown in aud. Entra compares issuer, subject and audience with the federated credential, and an audience mismatch is a refusal (Entra reports it as an audience error, AADSTS700212). The audience binding makes sure a GitHub token minted for some other cloud or service cannot be replayed at Entra, and vice versa.",
        "de": "Ohne audience-Parameter setzt GitHub seinen Standardwert ein, die URL des Repository-Besitzers, wie in aud zu sehen. Entra vergleicht Issuer, Subject und Audience mit dem Federated Credential, und eine falsche Audience führt zur Ablehnung (Entra meldet sie als Audience-Fehler, AADSTS700212). Die Bindung an die Audience sorgt dafür, dass ein GitHub-Token, das für eine andere Cloud oder einen anderen Dienst ausgestellt wurde, nicht bei Entra wiederverwendet werden kann, und umgekehrt."
      },
      "lab": [
        {
          "flow": "workload-federation",
          "step": 2
        }
      ],
      "source": "GitHub Docs: OIDC token claims; MS Learn: Workload identity federation"
    },
    {
      "id": "WIF-04",
      "objective": "L3",
      "type": "single",
      "kind": "read",
      "prompt": {
        "en": "This is the runner's request to Entra (line breaks added). Which description of it is accurate?",
        "de": "Das ist die Anfrage des Runners an Entra (Zeilenumbrüche eingefügt). Welche Beschreibung trifft zu?"
      },
      "code": [
        {
          "lang": "http",
          "text": "POST /8f2c6d1e-…/oauth2/v2.0/token\nHost: login.microsoftonline.com\nContent-Type: application/x-www-form-urlencoded\n\nclient_id=d7f2a1c8-6e3b-4b9d-a051-2c8e4f7b9a16\n&grant_type=client_credentials\n&scope=https%3A%2F%2Fmanagement.azure.com%2F.default\n&client_assertion_type=urn%3Aietf%3Aparams%3Aoauth%3Aclient-assertion-type%3Ajwt-bearer\n&client_assertion=eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9…"
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "A token exchange per RFC 8693: GitHub's token is the subject_token that gets swapped for an Entra token.",
            "de": "Ein Token Exchange nach RFC 8693: Das GitHub-Token ist das subject_token, das gegen ein Entra-Token getauscht wird."
          },
          "whyNot": {
            "en": "RFC 8693 would use grant_type=urn:ietf:params:oauth:grant-type:token-exchange and a subject_token parameter, neither of which appears.",
            "de": "RFC 8693 verwendete grant_type=urn:ietf:params:oauth:grant-type:token-exchange und einen Parameter subject_token; beides fehlt."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "The JWT bearer authorization grant (RFC 7523 §2.1): GitHub's token is itself the grant being redeemed.",
            "de": "Der JWT-Bearer-Grant (RFC 7523 §2.1): Das GitHub-Token ist selbst der Grant, der eingelöst wird."
          },
          "whyNot": {
            "en": "The authorization grant form would send grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer with an assertion parameter.",
            "de": "Die Grant-Variante schickte grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer mit einem Parameter assertion."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "An on-behalf-of request: the pipeline asks for a token in the name of the actor who pushed the commit.",
            "de": "Eine On-Behalf-Of-Anfrage: Die Pipeline verlangt ein Token im Namen der Person, die den Commit gepusht hat."
          },
          "whyNot": {
            "en": "There is no user token and no user in the result: the Entra token is app-only, and the actor claim plays no part.",
            "de": "Es gibt kein Benutzer-Token und keine Person im Ergebnis: Das Entra-Token ist ein App-Token, und der Claim actor spielt keine Rolle."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "A client credentials grant with GitHub's token in the client_assertion parameter (RFC 7523 §2.2), not a secret.",
            "de": "Ein Client Credentials Grant, mit dem GitHub-Token im Parameter client_assertion (RFC 7523 §2.2), kein Secret."
          },
          "correct": true
        }
      ],
      "explanation": {
        "en": "grant_type says what is requested: an app-only token for expenses-deploy itself. client_assertion_type and client_assertion say how the client proves who it is: with a signed JWT, here issued by GitHub instead of being signed with the app's own certificate. The \"exchange\" in the name is a figure of speech; on the wire it is ordinary client credentials with a JWT client assertion.",
        "de": "grant_type sagt, was verlangt wird: ein App-Token für expenses-deploy selbst. client_assertion_type und client_assertion sagen, wie sich der Client ausweist: mit einem signierten JWT, hier von GitHub ausgestellt statt mit dem eigenen Zertifikat der App signiert. Der \"Tausch\" im Namen ist bildlich gemeint; auf der Leitung ist es ein gewöhnlicher Client Credentials Grant mit einer JWT-Client-Assertion."
      },
      "lab": [
        {
          "flow": "workload-federation",
          "step": 4
        }
      ],
      "source": "RFC 7523 §2.1, §2.2; RFC 8693 §2.1; MS Learn: Client credentials flow"
    },
    {
      "id": "WIF-05",
      "objective": "L3",
      "type": "order",
      "kind": "sequence",
      "prompt": {
        "en": "Put the steps of a successful deploy run in the right order.",
        "de": "Bringe die Schritte eines erfolgreichen Deploy-Laufs in die richtige Reihenfolge."
      },
      "items": [
        {
          "en": "The runner asks GitHub's token service for a token with audience api://AzureADTokenExchange.",
          "de": "Der Runner verlangt beim Token-Dienst von GitHub ein Token mit Audience api://AzureADTokenExchange."
        },
        {
          "en": "GitHub returns a signed JWT that describes this run (repository, branch).",
          "de": "GitHub gibt ein signiertes JWT zurück, das diesen Lauf beschreibt (Repository, Branch)."
        },
        {
          "en": "The runner sends POST /token with grant_type=client_credentials and GitHub's token as client_assertion.",
          "de": "Der Runner schickt POST /token mit grant_type=client_credentials und dem GitHub-Token als client_assertion."
        },
        {
          "en": "Entra checks the token with GitHub's JWKS and matches iss, sub and aud against the federated credential.",
          "de": "Entra prüft das Token mit der JWKS von GitHub und vergleicht iss, sub und aud mit dem Federated Credential."
        },
        {
          "en": "Entra issues its own app-only access token for Azure Resource Manager.",
          "de": "Entra stellt ein eigenes App-Token für Azure Resource Manager aus."
        },
        {
          "en": "Azure Resource Manager validates Entra's token and looks up the role assignment of the service principal.",
          "de": "Azure Resource Manager prüft das Entra-Token und schaut die Rollenzuweisung des Service Principals nach."
        }
      ],
      "explanation": {
        "en": "The proof flows in one direction: the runner gets it from GitHub, pushes it to Entra, and Entra replaces it with its own token, which is the only one Azure ever sees. Entra can only check the GitHub token once the runner presents it, and ARM can only authorize once it holds Entra's token. Each receiver validates exactly one token: Entra validates GitHub's, ARM validates Entra's.",
        "de": "Der Nachweis fliesst in eine Richtung: Der Runner holt ihn bei GitHub, legt ihn Entra vor, und Entra ersetzt ihn durch ein eigenes Token, das als einziges je bei Azure ankommt. Entra kann das GitHub-Token erst prüfen, wenn der Runner es vorlegt, und ARM kann erst autorisieren, wenn es das Entra-Token hat. Jeder Empfänger prüft genau ein Token: Entra das von GitHub, ARM das von Entra."
      },
      "whyNot": [
        {
          "en": "Putting the Entra check before step 3 assumes Entra pulls the run's token from GitHub; in fact Entra fetches only GitHub's public keys, the token itself comes from the runner.",
          "de": "Die Prüfung durch Entra vor Schritt 3 setzt voraus, dass Entra das Token des Laufs bei GitHub abholt; tatsächlich holt Entra nur die öffentlichen Schlüssel von GitHub, das Token selbst bringt der Runner."
        },
        {
          "en": "Putting the role lookup before step 5 confuses Entra API permissions with Azure RBAC: Entra issues the token without looking at Azure roles, ARM decides afterwards.",
          "de": "Die Rollenprüfung vor Schritt 5 verwechselt API-Berechtigungen in Entra mit Azure RBAC: Entra stellt das Token aus, ohne Azure-Rollen anzusehen, ARM entscheidet danach."
        },
        {
          "en": "Having ARM validate GitHub's token is wrong because Azure does not accept GitHub tokens; that is why the exchange exists.",
          "de": "Dass ARM das GitHub-Token prüft, ist falsch, weil Azure keine GitHub-Tokens akzeptiert; genau darum gibt es den Tausch."
        }
      ],
      "lab": [
        {
          "flow": "workload-federation",
          "step": 2
        }
      ],
      "source": "MS Learn: Workload identity federation; GitHub Docs: About security hardening with OpenID Connect"
    },
    {
      "id": "WIF-06",
      "objective": "L3",
      "type": "single",
      "kind": "read",
      "prompt": {
        "en": "This is the federated credential on expenses-deploy. Each GitHub token below has the correct issuer. Which one does Entra accept?",
        "de": "Das ist der Federated Credential von expenses-deploy. Jedes GitHub-Token unten hat den richtigen Issuer. Welches akzeptiert Entra?"
      },
      "code": [
        {
          "lang": "text",
          "text": "Federated credential \"deploy-from-main\" on expenses-deploy\nissuer    https://token.actions.githubusercontent.com\nsubject   repo:example@81234567/expenses-api@734512908:ref:refs/heads/main\naudience  api://AzureADTokenExchange"
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "sub `repo:example/expenses-api:ref:refs/heads/main`, aud `api://AzureADTokenExchange`",
            "de": "sub `repo:example/expenses-api:ref:refs/heads/main`, aud `api://AzureADTokenExchange`"
          },
          "whyNot": {
            "en": "This is the older name-based subject format; it describes the same repository but is not the same string, so it does not match a credential written in the ID-based form.",
            "de": "Das ist das ältere, namensbasierte Subject-Format; es beschreibt dasselbe Repository, ist aber nicht dieselbe Zeichenkette und passt darum nicht zu einem Credential in der ID-basierten Form."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "sub `repo:example@81234567/expenses-api@734512908:ref:refs/heads/main-hotfix`, aud `api://AzureADTokenExchange`",
            "de": "sub `repo:example@81234567/expenses-api@734512908:ref:refs/heads/main-hotfix`, aud `api://AzureADTokenExchange`"
          },
          "whyNot": {
            "en": "main is a prefix of main-hotfix, but prefixes do not count; a different branch is a different subject.",
            "de": "main ist ein Präfix von main-hotfix, aber Präfixe zählen nicht; ein anderer Branch ist ein anderes Subject."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "sub `repo:example@81234567/expenses-api@734512908:ref:refs/heads/main`, aud `api://AzureADTokenExchange`",
            "de": "sub `repo:example@81234567/expenses-api@734512908:ref:refs/heads/main`, aud `api://AzureADTokenExchange`"
          },
          "correct": true
        },
        {
          "key": "D",
          "text": {
            "en": "sub `repo:example@81234567/expenses-api@734512908:ref:refs/heads/Main`, aud `api://AzureADTokenExchange`",
            "de": "sub `repo:example@81234567/expenses-api@734512908:ref:refs/heads/Main`, aud `api://AzureADTokenExchange`"
          },
          "whyNot": {
            "en": "The comparison is case-sensitive, and in Git Main and main are different branches anyway.",
            "de": "Der Vergleich beachtet Gross- und Kleinschreibung, und in Git sind Main und main ohnehin verschiedene Branches."
          }
        }
      ],
      "explanation": {
        "en": "A standard federated credential is compared character by character and case-sensitively: no wildcards, no prefixes, no normalisation. Only C is identical to the configured subject and audience. Everything else, even a token that describes \"the same\" repository in another notation, is refused.",
        "de": "Ein gewöhnlicher Federated Credential wird Zeichen für Zeichen verglichen, mit Gross- und Kleinschreibung: keine Platzhalter, keine Präfixe, keine Normalisierung. Nur C ist identisch mit dem eingetragenen Subject und der Audience. Alles andere wird abgelehnt, selbst ein Token, das \"dasselbe\" Repository in anderer Schreibweise beschreibt."
      },
      "lab": [
        {
          "flow": "workload-federation",
          "step": 3
        }
      ],
      "source": "MS Learn: Workload identity federation; GitHub Docs: OIDC reference"
    },
    {
      "id": "WIF-07",
      "objective": "L3",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "Leo opens pull request #42 from feature/x into main, in the same repository. The workflow runs on pull_request and reaches azure/login. The only federated credential trusts the branch main. What happens?",
        "de": "Leo eröffnet Pull Request #42 von feature/x nach main, im selben Repository. Der Workflow läuft bei pull_request und erreicht azure/login. Der einzige Federated Credential vertraut dem Branch main. Was passiert?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "GitHub issues no OIDC token for pull_request runs at all, so the step fails before Entra is asked.",
            "de": "GitHub stellt für pull_request-Läufe überhaupt kein OIDC-Token aus, also scheitert der Schritt, bevor Entra gefragt wird."
          },
          "whyNot": {
            "en": "For pull requests from the same repository, a job with id-token: write does get a token; it just describes a different run.",
            "de": "Bei Pull Requests aus demselben Repository bekommt ein Job mit id-token: write durchaus ein Token; es beschreibt nur einen anderen Lauf."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "Entra accepts: the pull request targets main, and the only credential trusts exactly the branch main.",
            "de": "Entra akzeptiert: Der Pull Request zielt auf main, und der einzige Credential vertraut genau dem Branch main."
          },
          "whyNot": {
            "en": "The target branch is not part of the subject; the token says pull_request, and the comparison is exact.",
            "de": "Der Ziel-Branch steht nicht im Subject; das Token sagt pull_request, und verglichen wird exakt."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "Entra issues a token, but Azure Resource Manager then refuses the deployment because the run is not from main.",
            "de": "Entra stellt ein Token aus, aber Azure Resource Manager lehnt das Deployment dann ab, weil der Lauf nicht von main kommt."
          },
          "whyNot": {
            "en": "ARM never sees GitHub's claims; the decision about which runs are trusted is made at Entra, and here no Entra token is issued.",
            "de": "ARM sieht die Claims von GitHub nie; welchen Läufen vertraut wird, entscheidet Entra, und hier wird gar kein Entra-Token ausgestellt."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "GitHub issues a valid token with a subject ending in :pull_request; no credential matches, so Entra refuses.",
            "de": "GitHub stellt ein gültiges Token aus, dessen Subject auf :pull_request endet; kein Credential passt, also lehnt Entra ab."
          },
          "correct": true
        }
      ],
      "explanation": {
        "en": "For a pull_request run GitHub puts …:pull_request into sub, not the target branch. Entra finds no federated credential with that subject and refuses (AADSTS700213 in the lab), although GitHub's token is perfectly valid. That is the intended result: code that nobody has merged yet cannot deploy; allowing it would take a separate credential with the pull_request subject.",
        "de": "Bei einem pull_request-Lauf schreibt GitHub …:pull_request in sub, nicht den Ziel-Branch. Entra findet keinen Federated Credential mit diesem Subject und lehnt ab (im Lab AADSTS700213), obwohl das GitHub-Token völlig gültig ist. Genau das ist gewollt: Code, den noch niemand gemergt hat, kann nicht deployen; das zu erlauben, bräuchte einen eigenen Credential mit dem Subject pull_request."
      },
      "lab": [
        {
          "flow": "workload-federation",
          "step": 3,
          "opts": {
            "run": "pr"
          }
        }
      ],
      "source": "GitHub Docs: OIDC reference; MS Learn: Workload identity federation"
    },
    {
      "id": "WIF-08",
      "objective": "L4",
      "type": "single",
      "kind": "read",
      "prompt": {
        "en": "Azure Resource Manager receives this token (decoded, excerpt) with a PUT for a deployment into the resource group rg-expenses. How does it decide that the call is allowed?",
        "de": "Azure Resource Manager erhält dieses Token (dekodiert, Auszug) mit einem PUT für ein Deployment in die Ressourcengruppe rg-expenses. Wie entscheidet es, dass der Aufruf erlaubt ist?"
      },
      "code": [
        {
          "lang": "json",
          "text": "{\n  \"aud\": \"https://management.azure.com\",\n  \"iss\": \"https://sts.windows.net/8f2c6d1e-4b7a-4e0f-9c3d-2a5b7e1f6c90/\",\n  \"appid\": \"d7f2a1c8-6e3b-4b9d-a051-2c8e4f7b9a16\",\n  \"idtyp\": \"app\",\n  \"oid\": \"6c1e8b3f-2a9d-4e7c-b5f0-8d3a1e6c4b27\",\n  \"sub\": \"6c1e8b3f-2a9d-4e7c-b5f0-8d3a1e6c4b27\",\n  \"ver\": \"1.0\"\n}"
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "It looks up the RBAC role assignments of the service principal in oid: Contributor on rg-expenses allows it.",
            "de": "Es schaut die RBAC-Rollenzuweisungen des Service Principals in oid nach: Contributor auf rg-expenses erlaubt es."
          },
          "correct": true
        },
        {
          "key": "B",
          "text": {
            "en": "It falls back to the API permissions that an admin granted to expenses-deploy, since the token has no roles claim.",
            "de": "Es greift auf die API-Berechtigungen zurück, die ein Admin expenses-deploy erteilt hat, weil das Token keinen Claim roles hat."
          },
          "whyNot": {
            "en": "Entra API permissions (scp/roles for APIs) are a different system; Azure resource access is granted only through RBAC role assignments.",
            "de": "API-Berechtigungen in Entra (scp/roles für APIs) sind ein anderes System; Zugriff auf Azure-Ressourcen gibt es nur über RBAC-Rollenzuweisungen."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "It allows any valid app token (idtyp app) whose tenant owns the subscription named in the URL.",
            "de": "Es erlaubt jedes gültige App-Token (idtyp app), dessen Tenant das Abonnement in der URL besitzt."
          },
          "whyNot": {
            "en": "A valid token proves identity, not permission; an app without a role assignment gets 403 (AuthorizationFailed).",
            "de": "Ein gültiges Token beweist die Identität, nicht die Berechtigung; eine App ohne Rollenzuweisung erhält 403 (AuthorizationFailed)."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "It checks the repository and branch from GitHub's token, which Entra copied into hidden claims.",
            "de": "Es prüft Repository und Branch aus dem GitHub-Token, die Entra in versteckte Claims übernommen hat."
          },
          "whyNot": {
            "en": "Entra does not carry GitHub's claims into its token; ARM knows nothing about the repository or branch.",
            "de": "Entra übernimmt die Claims von GitHub nicht in sein Token; ARM weiss nichts über Repository oder Branch."
          }
        }
      ],
      "explanation": {
        "en": "The token only says who the caller is: the service principal of expenses-deploy (oid), from the Example Corp tenant, for ARM. What that caller may do comes from Azure RBAC: ARM looks up the role assignments for this oid at the target scope. Assigning Contributor on rg-expenses only, rather than on the subscription, is least privilege: a stolen token can deploy there and nowhere else.",
        "de": "Das Token sagt nur, wer aufruft: der Service Principal von expenses-deploy (oid), aus dem Tenant von Example Corp, für ARM. Was dieser Aufrufer darf, kommt aus Azure RBAC: ARM schaut die Rollenzuweisungen für diese oid auf dem Ziel-Scope nach. Contributor nur auf rg-expenses statt auf dem ganzen Abonnement zuzuweisen, ist Least Privilege: Ein gestohlenes Token kann dort deployen und nirgends sonst."
      },
      "lab": [
        {
          "flow": "workload-federation",
          "step": 9
        }
      ],
      "source": "MS Learn: Azure RBAC overview; MS Learn: Access token claims reference"
    },
    {
      "id": "WIF-09",
      "objective": "L5",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "To require an approval before each deploy, the team adds `environment: production` (protection rule: one required reviewer) to the deploy job. Nothing else changes. The next run on main is approved by the reviewer and then fails at Entra. Why?",
        "de": "Damit vor jedem Deployment eine Freigabe nötig ist, ergänzt das Team den Deploy-Job um `environment: production` (Schutzregel: ein verlangter Reviewer). Sonst ändert sich nichts. Der nächste Lauf auf main wird vom Reviewer freigegeben und scheitert dann bei Entra. Warum?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Environments need a client secret stored in the environment itself, and expenses-deploy has none.",
            "de": "Environments brauchen ein im Environment selbst gespeichertes Client Secret, und expenses-deploy hat keines."
          },
          "whyNot": {
            "en": "Environments work with OIDC without any secret; they only change the subject and add protection rules.",
            "de": "Environments funktionieren mit OIDC ganz ohne Secret; sie ändern nur das Subject und bringen Schutzregeln."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "The job's subject is now …:environment:production, not …:ref:refs/heads/main, so nothing matches.",
            "de": "Das Subject des Jobs lautet jetzt …:environment:production statt …:ref:refs/heads/main, also passt nichts mehr."
          },
          "correct": true
        },
        {
          "key": "C",
          "text": {
            "en": "The reviewer's approval adds a second signature to GitHub's token, which Entra cannot verify at all.",
            "de": "Die Freigabe des Reviewers fügt dem GitHub-Token eine zweite Signatur hinzu, die Entra gar nicht prüfen kann."
          },
          "whyNot": {
            "en": "The approval is enforced by GitHub before the job starts; the token is signed once by GitHub, as before.",
            "de": "Die Freigabe setzt GitHub durch, bevor der Job startet; das Token wird wie zuvor einmal von GitHub signiert."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "GitHub now sets aud to the environment name, so the audience no longer matches the credential.",
            "de": "GitHub setzt aud jetzt auf den Namen des Environments, also passt die Audience nicht mehr zum Credential."
          },
          "whyNot": {
            "en": "The audience is still whatever the runner requests, api://AzureADTokenExchange; only sub changes.",
            "de": "Die Audience ist weiterhin, was der Runner verlangt, api://AzureADTokenExchange; nur sub ändert sich."
          }
        }
      ],
      "explanation": {
        "en": "When a job uses an environment, GitHub puts the environment into sub instead of the branch. The fix is a federated credential with the environment subject, which is also the stronger design: only jobs that passed the environment's protection rules (required reviewers, allowed branches) can get an Azure token. With a branch subject, anyone who can push to main can deploy, including changes to the workflow file itself.",
        "de": "Verwendet ein Job ein Environment, schreibt GitHub das Environment statt des Branches in sub. Die Lösung ist ein Federated Credential mit dem Environment-Subject, und das ist zugleich das stärkere Design: Nur Jobs, die die Schutzregeln des Environments bestanden haben (verlangte Reviewer, erlaubte Branches), bekommen ein Azure-Token. Mit einem Branch-Subject kann jeder deployen, der auf main pushen darf, auch Änderungen an der Workflow-Datei selbst."
      },
      "lab": [
        {
          "flow": "workload-federation",
          "step": 8
        }
      ],
      "source": "GitHub Docs: OIDC reference; MS Learn: Workload identity federation"
    },
    {
      "id": "WIF-10",
      "objective": "L5",
      "type": "multi",
      "kind": "contrast",
      "prompt": {
        "en": "With a credential for the branch main, whoever can push to main can deploy to Azure. Which measures actually narrow who can obtain an Azure token? Choose all that apply.",
        "de": "Mit einem Credential für den Branch main kann jeder nach Azure deployen, der auf main pushen darf. Welche Massnahmen schränken tatsächlich ein, wer ein Azure-Token bekommt? Wähle alle zutreffenden."
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Branch protection on main: required reviews, no direct pushes, no force pushes.",
            "de": "Branch Protection auf main: verlangte Reviews, keine direkten Pushes, kein Force Push."
          },
          "correct": true
        },
        {
          "key": "B",
          "text": {
            "en": "Move client-id and tenant-id from deploy.yml into encrypted GitHub secrets.",
            "de": "client-id und tenant-id aus deploy.yml in verschlüsselte GitHub-Secrets verschieben."
          },
          "whyNot": {
            "en": "These are public identifiers, not credentials; anyone who can push still runs the same workflow with the same values.",
            "de": "Das sind öffentliche Kennungen, keine Ausweise; wer pushen darf, startet weiterhin denselben Workflow mit denselben Werten."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "Bind the credential to a protected environment with required reviewers instead of the branch.",
            "de": "Den Credential an ein geschütztes Environment mit verlangten Reviewern binden statt an den Branch."
          },
          "correct": true
        },
        {
          "key": "D",
          "text": {
            "en": "Add a credential for pull_request so that every change is deployed and tested before merging.",
            "de": "Einen Credential für pull_request ergänzen, damit jede Änderung vor dem Merge deployt und getestet wird."
          },
          "whyNot": {
            "en": "That widens the trust: code from unmerged pull requests could then deploy.",
            "de": "Das erweitert das Vertrauen: Dann könnte auch Code aus nicht gemergten Pull Requests deployen."
          }
        },
        {
          "key": "E",
          "text": {
            "en": "Shorten the lifetime of the Entra access token that the run receives.",
            "de": "Die Laufzeit des Entra-Access-Tokens verkürzen, das der Lauf erhält."
          },
          "whyNot": {
            "en": "A shorter lifetime limits how long a stolen token is useful, not who can obtain one in the first place.",
            "de": "Eine kürzere Laufzeit begrenzt, wie lange ein gestohlenes Token nützt, nicht wer überhaupt eines bekommt."
          }
        }
      ],
      "explanation": {
        "en": "With federation, the trust boundary moves from \"who has the secret\" to \"who can make a matching run happen\". Branch protection controls who can get code onto main; an environment with required reviewers adds a human gate in front of the token itself. Both reduce the set of runs that can produce the trusted subject.",
        "de": "Mit Federation verschiebt sich die Vertrauensgrenze von \"wer hat das Secret\" zu \"wer kann einen passenden Lauf auslösen\". Branch Protection regelt, wer Code auf main bringt; ein Environment mit verlangten Reviewern setzt zusätzlich eine menschliche Freigabe vor das Token selbst. Beides verkleinert die Menge der Läufe, die das vertraute Subject erzeugen können."
      },
      "lab": [
        {
          "flow": "workload-federation",
          "step": 12
        }
      ],
      "source": "GitHub Docs: About security hardening with OpenID Connect; GitHub Docs: Managing environments for deployment"
    },
    {
      "id": "WIF-11",
      "objective": "L1",
      "type": "single",
      "kind": "contrast",
      "prompt": {
        "en": "Before the switch, expenses-deploy used a certificate: its private key was a repository secret, and the workflow signed its own client assertion with it. Now there is only the federated credential for main. Leo has write access but cannot push to main (branch protection). He pushes feature/x with a workflow that tries to get an Azure token. What has the switch changed for him?",
        "de": "Vor der Umstellung verwendete expenses-deploy ein Zertifikat: Der private Schlüssel war ein Repository-Secret, und der Workflow signierte damit seine eigene Client Assertion. Jetzt gibt es nur noch den Federated Credential für main. Leo hat Schreibrechte, darf aber nicht auf main pushen (Branch Protection). Er pusht feature/x mit einem Workflow, der ein Azure-Token holen will. Was hat die Umstellung für ihn geändert?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Before, his run could read the key and sign a valid assertion; now his run gets a feature/x subject, which Entra refuses.",
            "de": "Vorher konnte sein Lauf den Schlüssel lesen und gültig signieren; jetzt trägt sein Lauf ein Subject für feature/x, das Entra ablehnt."
          },
          "correct": true
        },
        {
          "key": "B",
          "text": {
            "en": "Nothing: in both setups Entra checks the branch, because every client assertion carries the ref of the run that signed it.",
            "de": "Nichts: In beiden Varianten prüft Entra den Branch, weil jede Client Assertion die Ref des Laufs trägt, der sie signiert hat."
          },
          "whyNot": {
            "en": "A self-signed assertion contains whatever the key holder writes into it; Entra could only check the certificate's signature, not the branch.",
            "de": "Eine selbst signierte Assertion enthält, was der Schlüsselinhaber hineinschreibt; Entra konnte nur die Signatur des Zertifikats prüfen, nicht den Branch."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "Nothing: he was already blocked before, because GitHub releases repository secrets only to runs on protected branches.",
            "de": "Nichts: Er war schon vorher blockiert, weil GitHub Repository-Secrets nur an Läufe auf geschützten Branches herausgibt."
          },
          "whyNot": {
            "en": "GitHub states that any user with write access has read access to all of the repository's secrets, whatever the branch.",
            "de": "Laut GitHub hat jede Person mit Schreibrechten Lesezugriff auf alle Secrets des Repositorys, unabhängig vom Branch."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "Now he gets in after all: GitHub signs his token with the same key as for main, and Entra only checks that signature.",
            "de": "Jetzt kommt er erst recht hinein: GitHub signiert sein Token mit demselben Schlüssel wie für main, und Entra prüft nur diese Signatur."
          },
          "whyNot": {
            "en": "The signature is indeed valid, but Entra also compares sub exactly, and feature/x is not main.",
            "de": "Die Signatur ist zwar gültig, aber Entra vergleicht auch sub exakt, und feature/x ist nicht main."
          }
        }
      ],
      "explanation": {
        "en": "A stored key is a credential you possess: anyone who can read it can sign assertions, in any run on any branch, or copy it out and use it anywhere until the certificate expires, and Entra sees nothing but a valid signature. With federation the credential is a statement GitHub makes about one run, and the rule at Entra decides which runs count; Leo's run is genuine but describes feature/x. So the trust boundary moves from \"who can read the secret\" to \"who can produce a run on main\", which branch protection controls.",
        "de": "Ein gespeicherter Schlüssel ist ein Ausweis, den man besitzt: Wer ihn lesen kann, kann damit Assertions signieren, in jedem Lauf auf jedem Branch, oder ihn hinauskopieren und überall verwenden, bis das Zertifikat abläuft, und Entra sieht nur eine gültige Signatur. Mit Federation ist der Ausweis eine Aussage von GitHub über einen bestimmten Lauf, und die Regel bei Entra entscheidet, welche Läufe zählen; Leos Lauf ist echt, beschreibt aber feature/x. Die Vertrauensgrenze verschiebt sich also von \"wer kann das Secret lesen\" zu \"wer kann einen Lauf auf main erzeugen\", und das regelt die Branch Protection."
      },
      "lab": [
        {
          "flow": "workload-federation",
          "step": 1,
          "opts": {
            "run": "feature"
          }
        }
      ],
      "source": "GitHub Docs: Secure use reference; GitHub Docs: About security hardening with OpenID Connect; MS Learn: Workload identity federation"
    },
    {
      "id": "WIF-12",
      "objective": "L4",
      "type": "single",
      "kind": "diagnose",
      "prompt": {
        "en": "The deploy job now also deploys into the resource group rg-expenses-prod. azure/login succeeds, then Azure Resource Manager answers as below. The only role assignment of expenses-deploy is Contributor on rg-expenses, unchanged for months. What is the right fix?",
        "de": "Der Deploy-Job deployt jetzt auch in die Ressourcengruppe rg-expenses-prod. azure/login gelingt, dann antwortet Azure Resource Manager wie unten. Die einzige Rollenzuweisung von expenses-deploy ist Contributor auf rg-expenses, seit Monaten unverändert. Was ist die richtige Lösung?"
      },
      "code": [
        {
          "lang": "text",
          "text": "Status: 403 Forbidden\nCode: AuthorizationFailed\nMessage: The client 'd7f2a1c8-6e3b-4b9d-a051-2c8e4f7b9a16' with object id\n'6c1e8b3f-2a9d-4e7c-b5f0-8d3a1e6c4b27' does not have authorization to perform\naction 'Microsoft.Resources/deployments/write' over scope\n'/subscriptions/2b7d4e91-…/resourceGroups/rg-expenses-prod/providers/\nMicrosoft.Resources/deployments/expenses-api-13579246810' or the scope is invalid.\nIf access was recently granted, please refresh your credentials."
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Add a federated credential for rg-expenses-prod, so that Entra issues a token that is also valid for that group.",
            "de": "Einen Federated Credential für rg-expenses-prod ergänzen, damit Entra ein Token ausstellt, das auch für diese Gruppe gilt."
          },
          "whyNot": {
            "en": "Federated credentials only decide which runs may sign in as expenses-deploy; that already worked, and they grant no Azure rights.",
            "de": "Federated Credentials entscheiden nur, welche Läufe sich als expenses-deploy anmelden dürfen; das hat schon geklappt, und Azure-Rechte geben sie keine."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "Give the service principal 6c1e… a role on rg-expenses-prod itself, rather than on the whole subscription.",
            "de": "Dem Service Principal 6c1e… eine Rolle auf rg-expenses-prod selbst zuweisen, statt auf dem ganzen Abonnement."
          },
          "correct": true
        },
        {
          "key": "C",
          "text": {
            "en": "Request the token with scope https://management.azure.com/rg-expenses-prod/.default instead of the general one.",
            "de": "Das Token mit dem Scope https://management.azure.com/rg-expenses-prod/.default verlangen statt mit dem allgemeinen."
          },
          "whyNot": {
            "en": "The scope names the resource (ARM), not a resource group; Azure permissions never travel in the token.",
            "de": "Der Scope nennt die Ressource (ARM), keine Ressourcengruppe; Azure-Berechtigungen reisen nie im Token mit."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "Sign in again, as the message suggests: the current token was issued before the new target group was known.",
            "de": "Sich neu anmelden, wie die Meldung vorschlägt: Das aktuelle Token wurde ausgestellt, bevor die neue Zielgruppe bekannt war."
          },
          "whyNot": {
            "en": "The hint only helps after a role was just assigned (changes can take up to 10 minutes); here no assignment exists, and a new token would carry no Azure roles either.",
            "de": "Der Hinweis hilft nur, wenn eben erst eine Rolle zugewiesen wurde (Änderungen können bis zu 10 Minuten dauern); hier gibt es keine Zuweisung, und ein neues Token enthielte ebenfalls keine Azure-Rollen."
          }
        }
      ],
      "explanation": {
        "en": "403 AuthorizationFailed, not 401, means ARM accepted the token: the message even names the caller, the client ID of expenses-deploy and the object ID of its service principal. Identity is solved; what fails is the Azure RBAC lookup at the scope rg-expenses-prod, where this principal has no role. The fix belongs in Azure RBAC, at the narrowest scope that does the job: a role on rg-expenses-prod, rather than Contributor on the subscription.",
        "de": "403 AuthorizationFailed, nicht 401, heisst: ARM hat das Token akzeptiert; die Meldung nennt sogar den Aufrufer, die Client-ID von expenses-deploy und die Objekt-ID seines Service Principals. Die Identität ist geklärt; was scheitert, ist die Prüfung in Azure RBAC auf dem Scope rg-expenses-prod, wo dieser Principal keine Rolle hat. Die Lösung gehört in Azure RBAC, auf den engsten Scope, der genügt: eine Rolle auf rg-expenses-prod statt Contributor auf dem Abonnement."
      },
      "lab": [
        {
          "flow": "workload-federation",
          "step": 9
        }
      ],
      "source": "MS Learn: Troubleshoot Azure RBAC; MS Learn: Azure RBAC overview"
    },
    {
      "id": "WIF-13",
      "objective": "L5",
      "type": "single",
      "kind": "scenario",
      "prompt": {
        "en": "The federated credential of expenses-deploy now trusts the subject `…:environment:production`. The environment production requires one reviewer; its setting \"Deployment branches and tags\" is \"No restriction\". Leo pushes feature/x with a workflow whose deploy job uses `environment: production`. What happens?",
        "de": "Der Federated Credential von expenses-deploy vertraut jetzt dem Subject `…:environment:production`. Das Environment production verlangt einen Reviewer; seine Einstellung \"Deployment branches and tags\" steht auf \"No restriction\". Leo pusht feature/x mit einem Workflow, dessen Deploy-Job `environment: production` verwendet. Was passiert?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Entra refuses: with an environment the subject still ends with the branch, …:environment:production:ref:refs/heads/feature/x.",
            "de": "Entra lehnt ab: Mit Environment endet das Subject weiterhin mit dem Branch, …:environment:production:ref:refs/heads/feature/x."
          },
          "whyNot": {
            "en": "GitHub documents the environment subject as repo:ORG/REPO:environment:NAME; the branch appears only when the job references no environment.",
            "de": "GitHub dokumentiert das Environment-Subject als repo:ORG/REPO:environment:NAME; der Branch erscheint nur, wenn der Job kein Environment verwendet."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "GitHub skips the job: a job that uses an environment only ever runs on the default branch, so no token is issued.",
            "de": "GitHub überspringt den Job: Ein Job mit Environment läuft immer nur auf dem Standard-Branch, also wird kein Token ausgestellt."
          },
          "whyNot": {
            "en": "\"No restriction\" means exactly that any branch may deploy to the environment.",
            "de": "\"No restriction\" heisst genau, dass jeder Branch in das Environment deployen darf."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "The job waits for the reviewer; once approved, Entra accepts, because the subject names the environment but not the branch.",
            "de": "Der Job wartet auf den Reviewer; nach der Freigabe akzeptiert Entra, weil das Subject das Environment nennt, aber nicht den Branch."
          },
          "correct": true
        },
        {
          "key": "D",
          "text": {
            "en": "The job runs at once and Entra accepts, because required reviewers only apply to jobs that run on the branch main.",
            "de": "Der Job läuft sofort, und Entra akzeptiert, weil verlangte Reviewer nur für Jobs gelten, die auf dem Branch main laufen."
          },
          "whyNot": {
            "en": "Required reviewers must approve every job that references the environment, from any branch.",
            "de": "Verlangte Reviewer müssen jeden Job freigeben, der das Environment verwendet, aus jedem Branch."
          }
        }
      ],
      "explanation": {
        "en": "When a job references an environment, GitHub's subject is repo:…:environment:production, with no ref in it, so Entra cannot tell main from feature/x. The environment's own rules become the whole gate: here only the reviewer stands between Leo's unreviewed code and an Azure token. When you move a credential from a branch subject to an environment subject, move the branch restriction into the environment too (\"Selected branches and tags\": main, or \"Protected branches only\").",
        "de": "Verwendet ein Job ein Environment, lautet das Subject von GitHub repo:…:environment:production, ohne Ref; Entra kann main und feature/x also nicht unterscheiden. Die Regeln des Environments werden zur einzigen Schranke: Hier steht nur der Reviewer zwischen Leos ungeprüftem Code und einem Azure-Token. Wer einen Credential vom Branch-Subject auf ein Environment-Subject umstellt, verlegt auch die Branch-Beschränkung ins Environment (\"Selected branches and tags\": main, oder \"Protected branches only\")."
      },
      "lab": [
        {
          "flow": "workload-federation",
          "step": 8
        }
      ],
      "source": "GitHub Docs: OIDC reference; GitHub Docs: Deployments and environments"
    },
    {
      "id": "WIF-14",
      "objective": "L4",
      "type": "single",
      "kind": "diagnose",
      "prompt": {
        "en": "A long deploy job got its token for Azure Resource Manager at 10:02. At 10:31 a later step asks Entra for a token for Key Vault and presents the same GitHub token again as client_assertion. What is the cause of the failure (log excerpt)?",
        "de": "Ein langer Deploy-Job hat um 10:02 sein Token für Azure Resource Manager erhalten. Um 10:31 verlangt ein späterer Schritt bei Entra ein Token für Key Vault und legt dasselbe GitHub-Token nochmals als client_assertion vor. Was ist die Ursache des Fehlers (Auszug aus dem Log)?"
      },
      "code": [
        {
          "lang": "text",
          "text": "10:02:07  GitHub token        iat 10:02:07   exp 10:07:07\n10:02:09  POST /token  scope=https://management.azure.com/.default\n          200 OK, access token for ARM, valid until about 11:02\n10:31:40  POST /token  scope=https://vault.azure.net/.default\n          (same client_assertion as at 10:02:09)\n          \"error_description\": \"…Client assertion is not within its valid time range.\n           Current time: 2026-12-17T10:31:40Z,\n           expiry time of assertion 2026-12-17T10:07:07Z…\""
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "The step should have used the ARM token, which is valid until 11:02; asking Entra for a second token was unnecessary.",
            "de": "Der Schritt hätte das ARM-Token verwenden sollen, das bis 11:02 gilt; ein zweites Token bei Entra zu verlangen, war unnötig."
          },
          "whyNot": {
            "en": "Key Vault checks aud and refuses a token issued for ARM, however long it is still valid.",
            "de": "Key Vault prüft aud und weist ein für ARM ausgestelltes Token ab, egal wie lange es noch gilt."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "The federated credential only lists ARM; https://vault.azure.net must be added to it as a further audience.",
            "de": "Der Federated Credential nennt nur ARM; https://vault.azure.net muss als weitere Audience darin ergänzt werden."
          },
          "whyNot": {
            "en": "The credential's audience is checked against the incoming GitHub token and stays api://AzureADTokenExchange; the resource is chosen by scope.",
            "de": "Die Audience des Credentials wird gegen das eingehende GitHub-Token geprüft und bleibt api://AzureADTokenExchange; die Ressource wählt der Scope."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "The GitHub token expired at 10:07, so Entra rejects it as assertion, and the ARM token cannot stand in for Key Vault.",
            "de": "Das GitHub-Token ist um 10:07 abgelaufen, also lehnt Entra es als Assertion ab, und das ARM-Token kann Key Vault nicht ersetzen."
          },
          "correct": true
        },
        {
          "key": "D",
          "text": {
            "en": "The runner's clock runs ahead of Entra's; once the runner's time is synchronised, the same assertion is valid again.",
            "de": "Die Uhr des Runners geht gegenüber Entra vor; sobald die Zeit des Runners synchronisiert ist, gilt dieselbe Assertion wieder."
          },
          "whyNot": {
            "en": "Entra compares exp with its own clock, and exp is fixed inside GitHub's signed token; the runner's clock plays no part.",
            "de": "Entra vergleicht exp mit seiner eigenen Uhr, und exp steht fest im signierten Token von GitHub; die Uhr des Runners spielt keine Rolle."
          }
        }
      ],
      "explanation": {
        "en": "An Entra access token is for exactly one resource: the ARM token's aud is https://management.azure.com, so Key Vault needs a token of its own, and every new token needs a fresh proof. GitHub's token is deliberately short-lived; after exp, Entra rejects it like any expired JWT. The fix is to present a GitHub token that is still valid, requested shortly before the second exchange, or to do all exchanges early in the job.",
        "de": "Ein Access Token von Entra gilt für genau eine Ressource: Das aud des ARM-Tokens ist https://management.azure.com, also braucht Key Vault ein eigenes Token, und jedes neue Token braucht einen frischen Nachweis. Das GitHub-Token ist absichtlich kurzlebig; nach exp lehnt Entra es ab wie jedes abgelaufene JWT. Die Lösung: ein noch gültiges GitHub-Token vorlegen, kurz vor dem zweiten Tausch verlangt, oder alle Tausche früh im Job erledigen."
      },
      "lab": [
        {
          "flow": "workload-federation",
          "step": 3
        }
      ],
      "source": "RFC 7519 §4.1.3, §4.1.4; MS Learn: Client credentials flow; MS Learn: Microsoft Entra error codes"
    },
    {
      "id": "WIF-15",
      "objective": "L1",
      "type": "single",
      "kind": "contrast",
      "prompt": {
        "en": "A debug step in the deploy job on main prints GitHub's OIDC token for that run (aud api://AzureADTokenExchange) into a public build log. Years ago, a client secret of expenses-deploy leaked the same way. How do the two leaks compare?",
        "de": "Ein Debug-Schritt im Deploy-Job auf main schreibt das OIDC-Token von GitHub für diesen Lauf (aud api://AzureADTokenExchange) in ein öffentliches Build-Log. Vor Jahren ist ein Client Secret von expenses-deploy auf dieselbe Weise geleakt. Wie verhalten sich die beiden Lecks zueinander?"
      },
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Equally serious: the GitHub token stays valid as a credential of expenses-deploy until someone deletes the federated credential.",
            "de": "Gleich schlimm: Das GitHub-Token bleibt als Ausweis von expenses-deploy gültig, bis jemand den Federated Credential wieder löscht."
          },
          "whyNot": {
            "en": "The federated credential is a rule, not a secret; each GitHub token expires within minutes on its own, whatever the rule says.",
            "de": "Der Federated Credential ist eine Regel, kein Geheimnis; jedes GitHub-Token läuft von selbst nach wenigen Minuten ab, unabhängig von der Regel."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "Worse: with the GitHub token an attacker can request fresh GitHub tokens for main for as long as the repository keeps existing.",
            "de": "Schlimmer: Mit dem GitHub-Token kann ein Angreifer neue GitHub-Tokens für main verlangen, so lange das Repository weiter besteht."
          },
          "whyNot": {
            "en": "GitHub issues new tokens only to a running job that is allowed to request them; a copied token cannot mint new ones.",
            "de": "GitHub stellt neue Tokens nur einem laufenden Job aus, der sie verlangen darf; ein kopiertes Token kann keine neuen erzeugen."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "Harmless: GitHub's token is bound to the runner, so Entra accepts it only when it is sent from the machine of that very job.",
            "de": "Harmlos: Das Token von GitHub ist an den Runner gebunden, also akzeptiert Entra es nur, wenn es von der Maschine genau dieses Jobs kommt."
          },
          "whyNot": {
            "en": "GitHub's token is a bearer assertion: Entra checks signature, lifetime, issuer, subject and audience, not which machine sends it.",
            "de": "Das Token von GitHub ist eine Bearer-Assertion: Entra prüft Signatur, Laufzeit, Issuer, Subject und Audience, nicht welche Maschine es schickt."
          }
        },
        {
          "key": "D",
          "text": {
            "en": "The GitHub token works only until its exp, minutes after issue, and leaves nothing to rotate; the secret worked until rotated.",
            "de": "Das GitHub-Token wirkt nur bis exp, Minuten nach Ausstellung, und es bleibt nichts zu rotieren; das Secret wirkte bis zur Rotation."
          },
          "correct": true
        }
      ],
      "explanation": {
        "en": "A stored secret is valid until it expires or someone rotates it, and whoever copies it can use it from anywhere for that whole time. GitHub's token is a signed statement about one run that expires minutes after it is issued; Entra checks its lifetime, so after that the copy is worthless, and because the federated credential holds no secret, there is nothing to rotate. The window still matters: within those minutes a finder could exchange the token for an Azure token, which lives on until its own exp, so tokens do not belong in logs either.",
        "de": "Ein gespeichertes Secret gilt, bis es abläuft oder jemand es rotiert, und wer es kopiert, kann es die ganze Zeit von überall aus verwenden. Das Token von GitHub ist eine signierte Aussage über einen Lauf, die wenige Minuten nach der Ausstellung abläuft; Entra prüft die Laufzeit, danach ist die Kopie also wertlos, und weil der Federated Credential kein Geheimnis enthält, gibt es nichts zu rotieren. Das Zeitfenster zählt trotzdem: In diesen Minuten könnte ein Finder das Token gegen ein Azure-Token tauschen, das bis zu seinem eigenen exp weiterlebt; auch Tokens gehören also nicht in Logs."
      },
      "lab": [
        {
          "flow": "workload-federation",
          "step": 3
        }
      ],
      "source": "MS Learn: Workload identity federation; GitHub Docs: OpenID Connect; GitHub Docs: OIDC token claims; RFC 7519 §4.1.4"
    },
    {
      "id": "WIF-16",
      "objective": "L2",
      "type": "single",
      "kind": "read",
      "prompt": {
        "en": "example/expenses-api was created after 15 July 2026. Leo finds the federated credential below \"too cryptic\" and, following an older tutorial, changes its subject to `repo:example/expenses-api:ref:refs/heads/main`. Nothing else changes. What happens at the next deploy from main, and what did the numbers protect against?",
        "de": "example/expenses-api wurde nach dem 15. Juli 2026 angelegt. Leo findet den Federated Credential unten \"zu kryptisch\" und ändert sein Subject nach einer älteren Anleitung zu `repo:example/expenses-api:ref:refs/heads/main`. Sonst ändert sich nichts. Was passiert beim nächsten Deploy aus main, und wovor haben die Zahlen geschützt?"
      },
      "code": [
        {
          "lang": "text",
          "text": "Federated credential deploy-from-main (before Leo's change)\n  issuer    https://token.actions.githubusercontent.com\n  subject   repo:example@81234567/expenses-api@734512908:ref:refs/heads/main\n  audience  api://AzureADTokenExchange"
        }
      ],
      "options": [
        {
          "key": "A",
          "text": {
            "en": "Entra accepts: it compares only the names and the ref in sub and skips the numbers, which GitHub adds for its own audit logs.",
            "de": "Entra akzeptiert: Es vergleicht in sub nur die Namen und die Ref und überspringt die Zahlen, die GitHub für seine eigenen Audit-Logs anfügt."
          },
          "whyNot": {
            "en": "Entra does not interpret sub; a federated credential with a subject compares the whole string.",
            "de": "Entra deutet sub nicht; ein Federated Credential mit Subject vergleicht die ganze Zeichenkette."
          }
        },
        {
          "key": "B",
          "text": {
            "en": "Entra accepts: GitHub keeps the name-only form in sub and puts the numbers into separate claims, so the new subject matches.",
            "de": "Entra akzeptiert: GitHub behält in sub die Form nur mit Namen und legt die Zahlen in eigene Claims, also passt das neue Subject."
          },
          "whyNot": {
            "en": "GitHub does also send repository_id and repository_owner_id as separate claims, but for this repository sub itself contains the IDs.",
            "de": "GitHub schickt zwar auch repository_id und repository_owner_id als eigene Claims, aber bei diesem Repository enthält sub selbst die IDs."
          }
        },
        {
          "key": "C",
          "text": {
            "en": "Entra refuses: sub of this repository contains the numeric IDs and must match exactly; the IDs keep out a re-created namesake.",
            "de": "Entra lehnt ab: Das sub dieses Repositorys enthält die numerischen IDs und muss exakt passen; die IDs halten einen neu angelegten Namensvetter fern."
          },
          "correct": true
        },
        {
          "key": "D",
          "text": {
            "en": "Entra refuses, but for another reason: the numbers identify the run, so the subject must be updated with each run's new numbers.",
            "de": "Entra lehnt ab, aber aus einem anderen Grund: Die Zahlen bezeichnen den Lauf, also muss das Subject bei jedem Lauf mit neuen Zahlen nachgeführt werden."
          },
          "whyNot": {
            "en": "The IDs belong to the owner and the repository and stay the same for every run; what changes per run, such as run_id or sha, is in other claims.",
            "de": "Die IDs gehören zu Besitzer und Repository und bleiben bei jedem Lauf gleich; was sich pro Lauf ändert, etwa run_id oder sha, steht in anderen Claims."
          }
        }
      ],
      "explanation": {
        "en": "For repositories created after 15 July 2026, GitHub's default sub carries the owner and repository names plus their numeric IDs, and Entra compares a federated credential's subject with it exactly and case-sensitively, so Leo's name-only subject matches no token and the deploy fails at Entra. The IDs exist because names can be reused: if the repository were deleted and someone later created a new example/expenses-api, a name-only subject would trust that newcomer's runs too, whereas owner and repository IDs are assigned once and never reused. Older repositories keep the name-only format until they opt in, which is why older tutorials show it.",
        "de": "Bei Repositorys, die nach dem 15. Juli 2026 angelegt wurden, enthält das Standard-sub von GitHub die Namen von Besitzer und Repository samt ihren numerischen IDs, und Entra vergleicht das Subject eines Federated Credentials exakt und unter Beachtung der Gross- und Kleinschreibung damit; Leos Subject nur mit Namen passt also zu keinem Token, und das Deploy scheitert bei Entra. Die IDs gibt es, weil Namen wiederverwendet werden können: Würde das Repository gelöscht und legte später jemand ein neues example/expenses-api an, vertraute ein Subject nur mit Namen auch den Läufen dieses Neulings, während die IDs von Besitzer und Repository einmal vergeben und nie wiederverwendet werden. Ältere Repositorys behalten das Format nur mit Namen, bis sie umstellen; darum zeigen ältere Anleitungen es."
      },
      "lab": [
        {
          "flow": "workload-federation",
          "step": 3
        }
      ],
      "source": "GitHub Docs: OIDC token claims; GitHub Changelog 2026-04-23: Immutable subject claims for GitHub Actions OIDC tokens; MS Learn: Migrate GitHub Actions federated credentials to immutable subjects; MS Learn: Workload identity federation"
    }
  ]
};

export default QUIZ;
