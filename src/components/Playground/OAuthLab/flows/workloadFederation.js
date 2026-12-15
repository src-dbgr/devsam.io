// GitHub Actions deploys to Azure without a stored secret: GitHub vouches for the run with a
// signed OIDC token, and Entra exchanges it for its own token because a federated credential
// on the app registration says which runs to trust. Texts are { en, de }; [[id]] marks a
// glossary term (engine/glossary.js or flow.glossary below).

import { createSigningKey, signJwt, randomString } from "../engine/crypto";
import { WORLD, OPAQUE, nowSeconds, accessTokenLifetime } from "../engine/world";
import { formBody, request, response, json, short, enc } from "../engine/http";

const GITHUB_ISSUER = "https://token.actions.githubusercontent.com";
const EXCHANGE_AUDIENCE = "api://AzureADTokenExchange";
const ARM = "https://management.azure.com";

const CI = {
  owner: "example",
  repo: "expenses-api",
  ownerNumber: "81234567",
  repoNumber: "734512908",
  workflowFile: ".github/workflows/deploy.yml",
  sha: "4f1c2e9a7b3d5e8f0a6c1b2d3e4f5a6b7c8d9e0f",
  runNumber: "13579246810",
  actor: "mia-keller",
};
const REPO = `${CI.owner}/${CI.repo}`;
// Immutable subject format for repositories created (or renamed/transferred) since 15 July 2026: owner and repository
// carry their numeric IDs, so a renamed or re-created repository cannot inherit the trust.
const SUBJECT_BASE = `repo:${CI.owner}@${CI.ownerNumber}/${CI.repo}@${CI.repoNumber}`;
const LEGACY_SUBJECT = `repo:${REPO}:ref:refs/heads/main`;

const DEPLOY_APP = {
  name: "expenses-deploy",
  clientId: "d7f2a1c8-6e3b-4b9d-a051-2c8e4f7b9a16",
  spOid: "6c1e8b3f-2a9d-4e7c-b5f0-8d3a1e6c4b27",
};
const AZURE_SUBSCRIPTION = "2b7d4e91-c3a6-4f08-9e1d-5a6c8b0f3e72";
const RESOURCE_GROUP = "rg-expenses";

const RUNS = {
  main: {
    event: "push",
    ref: "refs/heads/main",
    subject: `${SUBJECT_BASE}:ref:refs/heads/main`,
    short: { en: "a push to main", de: "einen Push auf main" },
    from: { en: "branch main", de: "Branch main" },
  },
  feature: {
    event: "push",
    ref: "refs/heads/feature/x",
    subject: `${SUBJECT_BASE}:ref:refs/heads/feature/x`,
    short: { en: "a push to feature/x", de: "einen Push auf feature/x" },
    from: { en: "branch feature/x", de: "Branch feature/x" },
  },
  pr: {
    event: "pull_request",
    ref: "refs/pull/42/merge",
    subject: `${SUBJECT_BASE}:pull_request`,
    short: { en: "pull request #42", de: "Pull Request #42" },
    from: { en: "pull request #42 (from feature/x)", de: "Pull Request #42 (aus feature/x)" },
    headRef: "feature/x",
  },
};

const FEDERATED_CREDENTIAL = {
  name: "deploy-from-main",
  issuer: GITHUB_ISSUER,
  subject: RUNS.main.subject,
  audiences: [EXCHANGE_AUDIENCE],
};

const GITHUB_NOTES = {
  iss: { en: "GitHub's token service. Entra accepts this token only because the federated credential names exactly this issuer.", de: "Der Token-Dienst von GitHub. Entra akzeptiert dieses Token nur, weil der Federated Credential genau diesen Aussteller nennt." },
  sub: {
    en: "Which run this is, in one string: repository (with the numeric IDs of owner and repository) and branch, pull request or environment. Entra compares it character by character with the federated credential. Repositories created before 15 July 2026 (and not renamed or transferred since) keep the older form repo:example/expenses-api:ref:refs/heads/main unless they opt in.",
    de: "Welcher Lauf das ist, in einer Zeichenkette: Repository (mit den numerischen IDs von Besitzer und Repository) und Branch, Pull Request oder Environment. Entra vergleicht sie Zeichen für Zeichen mit dem Federated Credential. Repositories, die vor dem 15. Juli 2026 angelegt und seither nicht umbenannt oder übertragen wurden, behalten die ältere Form repo:example/expenses-api:ref:refs/heads/main, ausser sie stellen um.",
  },
  aud: { en: "Requested by the runner: the fixed value Entra expects for a token exchange. A GitHub token for any other audience is useless at Entra.", de: "Vom Runner verlangt: der feste Wert, den Entra für einen Token-Tausch erwartet. Ein GitHub-Token für einen anderen Empfänger ist bei Entra wertlos." },
  repository_owner_id: { en: "Unlike the owner's name, this number never changes and is never given to anyone else.", de: "Anders als der Name des Besitzers ändert sich diese Zahl nie und wird nie an jemand anderen vergeben." },
  repository_id: { en: "Unlike the repository's name, this number never changes and is never reused.", de: "Anders als der Name des Repositorys ändert sich diese Zahl nie und wird nie wiederverwendet." },
  ref_type: { en: "branch or tag.", de: "branch (Branch) oder tag (Tag)." },
  head_ref: { en: "For pull requests: the branch the changes come from.", de: "Bei Pull Requests: der Branch, aus dem die Änderungen kommen." },
  exp: { en: "Shortly after issue (minutes; GitHub does not document an exact lifetime): long enough to exchange it, not much longer.", de: "Kurz nach der Ausstellung (Minuten; GitHub dokumentiert keine genaue Laufzeit): lang genug für den Tausch, kaum länger." },
};

const ARM_NOTES = {
  aud: { en: "Azure Resource Manager. This token is useless at any other [[api|API]].", de: "Azure Resource Manager. Bei jeder anderen [[api|API]] ist dieses Token wertlos." },
  iss: { en: "The Example Corp [[tenant|tenant]]. Azure Resource Manager expects v1.0 tokens, so Entra issues this format (sts.windows.net) instead of v2.0.", de: "Der Example-Corp-Tenant. Azure Resource Manager erwartet v1.0-Tokens, darum stellt Entra dieses Format aus (sts.windows.net) statt v2.0." },
  idp: { en: "Who authenticated expenses-deploy: here the [[tenant|tenant]] itself. In an app-only token it equals iss.", de: "Wer expenses-deploy authentifiziert hat: hier der [[tenant|Tenant]] selbst. In einem App-Token ist das gleich wie iss." },
  appid: { en: "Client ID of expenses-deploy, the app registration the federated credential belongs to.", de: "Client-ID von expenses-deploy, der App-Registrierung, zu der der Federated Credential gehört." },
  appidacr: { en: "2: the [[workload|pipeline job]] proved itself as expenses-deploy with a signed assertion (here GitHub's token), not with a secret. Microsoft documents 2 for client certificates; federated assertions show 2 in practice too.", de: "2: Der [[workload|Pipeline-Job]] hat sich als expenses-deploy mit einer signierten Assertion ausgewiesen (hier dem Token von GitHub), nicht mit einem Geheimnis. Microsoft dokumentiert 2 für Client-Zertifikate; föderierte Assertions zeigen in der Praxis ebenfalls 2." },
  oid: { en: "The service principal of expenses-deploy. Azure role assignments are made to this ID.", de: "Der Service Principal von expenses-deploy. Azure-Rollen werden dieser ID zugewiesen." },
  sub: { en: "Same as oid in an app-only token: there is no user.", de: "In einem App-Token gleich wie oid: Es gibt keine Person." },
  ver: { en: "1.0: the format Azure Resource Manager expects.", de: "1.0: das Format, das Azure Resource Manager erwartet." },
  idtyp: { en: "app: a token for a machine, not for a person.", de: "app: ein Token für eine Maschine, nicht für eine Person." },
};

const HEADER = { typ: "JWT", alg: "RS256" };

const flow = {
  id: "workload-federation",
  title: "Workload Identity Federation",
  subtitle: { en: "GitHub Actions to Azure without a secret", de: "GitHub Actions nach Azure ohne Secret" },
  tagline: {
    en: "A deployment pipeline proves where it runs with a token from GitHub, and Entra trades it for its own token. No secret is stored anywhere.",
    de: "Eine Deployment-Pipeline beweist mit einem Token von GitHub, woher sie kommt, und Entra tauscht es gegen ein eigenes Token. Nirgends ist ein Secret gespeichert.",
  },
  status: { en: "Recommended", de: "Empfohlen" },

  options: [
    {
      id: "run",
      label: { en: "The workflow runs for", de: "Der Workflow läuft für" },
      choices: [
        { value: "main", label: { en: "A push to main", de: "Einen Push auf main" } },
        { value: "feature", label: { en: "A push to feature/x", de: "Einen Push auf feature/x" } },
        { value: "pr", label: { en: "A pull request", de: "Einen Pull Request" } },
      ],
      default: "main",
      help: {
        en: "The [[federated-credential|federated credential]] trusts only runs on the branch main. The other two runs show what happens when GitHub's token describes a different run.",
        de: "Der [[federated-credential|Federated Credential]] vertraut nur Läufen auf dem Branch main. Die beiden anderen Läufe zeigen, was passiert, wenn das Token von GitHub einen anderen Lauf beschreibt.",
      },
    },
  ],

  parties: () => ["runner", "gh", "entra", "arm"],

  layout: {
    runner: { x: 150, y: 300 },
    gh: { x: 470, y: 95 },
    entra: { x: 830, y: 175 },
    arm: { x: 790, y: 455 },
  },

  intro: {
    names: {
      en: "An industry term (Microsoft, Google, [[aws|AWS]]). On the wire it is a Client Credentials Grant with a [[jwt|JWT]] client assertion from an external issuer ([[rfc|RFC]] 7523). Microsoft: federated identity credential; GitHub: OpenID Connect for Actions.",
      de: "Ein Branchenbegriff (Microsoft, Google, [[aws|AWS]]). Auf der Leitung ist es ein Client Credentials Grant mit einer [[jwt|JWT]]-Client-Assertion eines externen Ausstellers ([[rfc|RFC]] 7523). Microsoft: Federated Identity Credential; GitHub: OpenID Connect für Actions.",
    },
    what: {
      en: "[[client-credentials|Client credentials]] without a credential to keep. The [[runner|CI runner]] asks GitHub for a short-lived, signed token that says which repository and branch it runs for. It sends that token to Entra as its [[client-assertion|client assertion]]. Entra checks it against a [[federated-credential|federated credential]] on the [[app-registration|app registration]] and issues an access token for Azure.",
      de: "[[client-credentials|Client Credentials]] ohne Geheimnis, das man aufbewahren muss. Der [[runner|CI-Runner]] holt bei GitHub ein kurzlebiges, signiertes Token, das sagt, für welches Repository und welchen Branch er läuft. Dieses Token schickt er Entra als [[client-assertion|Client Assertion]]. Entra prüft es gegen einen [[federated-credential|Federated Credential]] in der [[app-registration|App-Registrierung]] und stellt ein Access Token für Azure aus.",
    },
    when: {
      en: "[[workload|Workloads]] that already get an identity from somewhere else: GitHub Actions, GitLab, Azure DevOps, Kubernetes service accounts, other clouds. Anywhere you would otherwise store a client secret or certificate in [[ci|CI]].",
      de: "[[workload|Workloads]], die schon anderswo eine Identität bekommen: GitHub Actions, GitLab, Azure DevOps, Kubernetes Service Accounts, andere Clouds. Überall dort, wo man sonst ein Client Secret oder Zertifikat in der [[ci|CI]] speichern würde.",
    },
    today: {
      en: "The standard way to deploy from [[github-actions|GitHub Actions]] to Azure (azure/login with client-id, no secret). [[aws|AWS]] and Google Cloud offer the same pattern for GitHub tokens.",
      de: "Der Standardweg, um aus [[github-actions|GitHub Actions]] nach Azure zu deployen (azure/login mit client-id, ohne Secret). [[aws|AWS]] und Google Cloud bieten dasselbe Muster für GitHub-Tokens.",
    },
    crypto: {
      en: "Two issuers, two [[key-pair|key pairs]]: GitHub signs its token with [[rs256|RS256]] and publishes its public keys as a [[jwks|JWKS]]; Entra signs its access token with its own keys. Both key pairs on this page were generated in your browser.",
      de: "Zwei Aussteller, zwei [[key-pair|Schlüsselpaare]]: GitHub signiert sein Token mit [[rs256|RS256]] und veröffentlicht die öffentlichen Schlüssel als [[jwks|JWKS]]; Entra signiert sein Access Token mit eigenen Schlüsseln. Beide Schlüsselpaare auf dieser Seite wurden in deinem Browser erzeugt.",
    },
    libraries: {
      en: "GitHub Actions: azure/login. Azure [[cli|CLI]]: az login --service-principal --federated-token. [[sdk|SDKs]]: WorkloadIdentityCredential or ClientAssertionCredential in Azure.Identity (.NET, Java, Python, JavaScript).",
      de: "GitHub Actions: azure/login. Azure [[cli|CLI]]: az login --service-principal --federated-token. [[sdk|SDKs]]: WorkloadIdentityCredential oder ClientAssertionCredential in Azure.Identity (.NET, Java, Python, JavaScript).",
    },
  },

  setup: [
    [
      DEPLOY_APP.name,
      {
        en: `[[app-registration|App registration]] with no secret and no certificate. Its [[service-principal|service principal]] has the Azure role Contributor on the resource group ${RESOURCE_GROUP} ([[azure-rbac|Azure RBAC]]).`,
        de: `[[app-registration|App-Registrierung]] ohne Secret und ohne Zertifikat. Ihr [[service-principal|Service Principal]] hat die Azure-Rolle Contributor auf der Ressourcengruppe ${RESOURCE_GROUP} ([[azure-rbac|Azure RBAC]]).`,
      },
    ],
    [
      { en: "Federated credential", de: "Federated Credential" },
      {
        en: `[[federated-credential|Federated credential]] with issuer ${GITHUB_ISSUER}, subject ${RUNS.main.subject} and audience ${EXCHANGE_AUDIENCE}. Matched exactly, no wildcards. Repositories created before 15 July 2026 (not renamed or transferred since) keep the subject ${LEGACY_SUBJECT} unless they opt in.`,
        de: `[[federated-credential|Federated Credential]] mit Issuer ${GITHUB_ISSUER}, Subject ${RUNS.main.subject} und Audience ${EXCHANGE_AUDIENCE}. Wird exakt verglichen, ohne Platzhalter. Repositories, die vor dem 15. Juli 2026 angelegt und seither nicht umbenannt oder übertragen wurden, behalten das Subject ${LEGACY_SUBJECT}, ausser sie stellen um.`,
      },
    ],
    [
      { en: "Limits", de: "Grenzen" },
      {
        en: "At most 20 federated credentials per app: one for each branch, [[gh-environment|environment]] or pull request rule you want to trust. Flexible federated credentials with wildcard matching (claimsMatchingExpression) were still a preview in December 2026.",
        de: "Höchstens 20 Federated Credentials pro App: einer für jeden Branch, jedes [[gh-environment|Environment]] oder jede Pull-Request-Regel, der man vertrauen will. Flexible Federated Credentials mit Platzhaltern (claimsMatchingExpression) waren im Dezember 2026 noch eine Preview.",
      },
    ],
    [
      { en: "Workflow deploy.yml", de: "Workflow deploy.yml" },
      {
        en: "permissions: id-token: write (may request a token from GitHub) and contents: read (may check out the code). Without id-token: write the [[runner|runner]] gets no token at all.",
        de: "permissions: id-token: write (darf ein Token bei GitHub verlangen) und contents: read (darf den Code auschecken). Ohne id-token: write bekommt der [[runner|Runner]] gar kein Token.",
      },
    ],
  ],

  phases: [
    {
      id: "proof",
      title: { en: "Get proof from GitHub", de: "Nachweis von GitHub holen" },
      checkpoint: {
        have: { en: "The run holds a token signed by GitHub that says which repository and branch it runs for.", de: "Der Lauf hält ein von GitHub signiertes Token, das sagt, für welches Repository und welchen Branch er läuft." },
        secured: [{ en: "Only a run that GitHub actually started gets such a token, and it expires within minutes.", de: "Nur ein Lauf, den GitHub wirklich gestartet hat, bekommt ein solches Token, und es läuft nach Minuten ab." }],
        missing: { en: "Entra does not know about it yet, and Azure does not accept GitHub tokens.", de: "Entra weiss noch nichts davon, und Azure akzeptiert keine GitHub-Tokens." },
      },
    },
    {
      id: "exchange",
      title: { en: "Exchange at Entra", de: "Tausch bei Entra" },
      checkpoint: {
        have: { en: "Entra has accepted GitHub's proof and issued its own token for Azure Resource Manager.", de: "Entra hat den Nachweis von GitHub anerkannt und ein eigenes Token für Azure Resource Manager ausgestellt." },
        secured: [
          { en: "No secret is stored anywhere: not in GitHub, not in the app registration.", de: "Nirgends ist ein Secret gespeichert: weder bei GitHub noch in der App-Registrierung." },
          { en: "The GitHub token is genuine: Entra checked it with GitHub's published key.", de: "Das GitHub-Token ist echt: Entra hat es mit dem veröffentlichten Schlüssel von GitHub geprüft." },
          { en: "Only runs from exactly this repository and branch get a token.", de: "Nur Läufe aus genau diesem Repository und Branch bekommen ein Token." },
        ],
        missing: { en: "The deployment itself.", de: "Das Deployment selbst." },
      },
    },
    {
      // Same stage as "exchange", used when no federated credential matches, so the
      // checkpoint describes the refusal instead of an issued token.
      id: "refused",
      title: { en: "Exchange at Entra", de: "Tausch bei Entra" },
      checkpoint: {
        have: { en: "No token for Azure. Entra refused the exchange.", de: "Kein Token für Azure. Entra hat den Tausch abgelehnt." },
        secured: [
          { en: "No secret is stored anywhere: not in GitHub, not in the app registration.", de: "Nirgends ist ein Secret gespeichert: weder bei GitHub noch in der App-Registrierung." },
          { en: "The GitHub token is genuine: Entra checked it with GitHub's published key.", de: "Das GitHub-Token ist echt: Entra hat es mit dem veröffentlichten Schlüssel von GitHub geprüft." },
          { en: "A run from another branch or a pull request gets no token, even with a genuine GitHub token.", de: "Ein Lauf aus einem anderen Branch oder einem Pull Request bekommt kein Token, auch mit einem echten GitHub-Token nicht." },
        ],
        missing: "",
      },
    },
    {
      id: "deploy",
      title: { en: "Deploy", de: "Deployen" },
      checkpoint: {
        have: { en: "The deployment runs with the Azure rights of expenses-deploy.", de: "Das Deployment läuft mit den Azure-Rechten von expenses-deploy." },
        secured: [{ en: "Azure Resource Manager checked the Entra token and allows only what the role assignment allows.", de: "Azure Resource Manager hat das Entra-Token geprüft und erlaubt nur, was die Rollenzuweisung erlaubt." }],
        missing: "",
      },
    },
  ],

  checklist: [
    { id: "nosecret", label: { en: "No stored secret that can expire or leak", de: "Kein gespeichertes Secret, das ablaufen oder lecken kann" } },
    { id: "proof", label: { en: "The run has short-lived proof of where it comes from", de: "Der Lauf hat einen kurzlebigen Nachweis, woher er kommt" } },
    { id: "genuine", label: { en: "Entra knows the proof really comes from GitHub", de: "Entra weiss, dass der Nachweis wirklich von GitHub stammt" } },
    { id: "exact", label: { en: "Only this repository and branch get in", de: "Nur dieses Repository und dieser Branch kommen hinein" } },
    { id: "rbac", label: { en: "Azure allows only what the role assignment allows", de: "Azure erlaubt nur, was die Rollenzuweisung erlaubt" } },
  ],

  summary: {
    achieved: {
      en: "The workflow deployed to Azure without any stored secret. GitHub vouched for the run, Entra trusted exactly this repository and branch, and both tokens lived only briefly.",
      de: "Der Workflow hat nach Azure deployt, ohne ein gespeichertes Secret. GitHub hat für den Lauf gebürgt, Entra hat genau diesem Repository und Branch vertraut, und beide Tokens lebten nur kurz.",
    },
    protects: [
      { en: "Leaked or expired client secrets (there are none)", de: "Geleakte oder abgelaufene Client Secrets (es gibt keine)" },
      { en: "Runs from other repositories, branches or pull requests (exact match of the subject)", de: "Läufe aus anderen Repositories, Branches oder Pull Requests (exakter Vergleich des Subjects)" },
      { en: "Forged GitHub tokens ([[signature]] checked against GitHub's [[jwks|JWKS]])", de: "Gefälschte GitHub-Tokens ([[signature|Signatur]] gegen die [[jwks|JWKS]] von GitHub geprüft)" },
      { en: "Stolen tokens that stay usable for long (minutes for GitHub's, about an hour for Entra's)", de: "Gestohlene Tokens, die lange brauchbar bleiben (Minuten bei GitHub, etwa eine Stunde bei Entra)" },
    ],
    doesNot: {
      en: "Whoever can push to main can deploy, including changes to the workflow itself. Protect the branch ([[branch-protection|branch protection]]) or bind the credential to a protected [[gh-environment|environment]].",
      de: "Wer auf main pushen darf, darf deployen, auch Änderungen am Workflow selbst. Den Branch schützen ([[branch-protection|Branch Protection]]) oder den Credential an ein geschütztes [[gh-environment|Environment]] binden.",
    },
  },

  glossary: {
    "github-actions": {
      term: "GitHub Actions",
      text: { en: "GitHub's [[ci|CI]] service. A workflow file in the repository says what to run on which event (a push, a pull request).", de: "Der [[ci|CI]]-Dienst von GitHub. Eine Workflow-Datei im Repository sagt, was bei welchem Ereignis (Push, Pull Request) laufen soll." },
    },
    runner: {
      term: { en: "Runner (CI runner)", de: "Runner (CI-Runner)" },
      text: { en: "The machine that runs one job of a workflow. GitHub starts a fresh one for every job and discards it afterwards.", de: "Die Maschine, die einen Job eines Workflows ausführt. GitHub startet für jeden Job eine frische und verwirft sie danach." },
    },
    "gh-environment": {
      term: { en: "Environment (GitHub)", de: "Environment (GitHub)" },
      text: {
        en: "A named deployment target in GitHub, such as production, with its own protection rules (required reviewers, allowed branches). A job that uses an environment gets the subject …:environment:<name> instead of the branch.",
        de: "Ein benanntes Deployment-Ziel in GitHub, etwa production, mit eigenen Schutzregeln (verlangte Reviewer, erlaubte Branches). Ein Job, der ein Environment verwendet, bekommt das Subject …:environment:<Name> statt des Branches.",
      },
    },
    federation: {
      term: { en: "Federation", de: "Federation (Föderation)" },
      text: { en: "One identity provider trusts tokens from another. Here Entra trusts GitHub's tokens, but only for one repository and branch.", de: "Ein Identity Provider vertraut den Tokens eines anderen. Hier vertraut Entra den Tokens von GitHub, aber nur für ein Repository und einen Branch." },
      why: { en: "The app needs no secret of its own: the other provider's proof is enough.", de: "Die App braucht kein eigenes Geheimnis: Der Nachweis des anderen Providers genügt." },
    },
    "federated-credential": {
      term: { en: "Federated credential", de: "Federated Credential" },
      text: { en: "A rule on an app registration with three values: issuer, subject and audience. A token that matches all three exactly counts as the app's credential, instead of a secret or certificate.", de: "Eine Regel in einer App-Registrierung mit drei Werten: Issuer, Subject und Audience. Ein Token, das alle drei exakt trifft, gilt als Ausweis der App, anstelle eines Secrets oder Zertifikats." },
      why: { en: "There is nothing secret to store: the rule only says whom to trust.", de: "Es gibt nichts Geheimes zu speichern: Die Regel sagt nur, wem vertraut wird." },
    },
    "client-credentials": {
      term: { en: "Client credentials grant", de: "Client Credentials Grant" },
      text: { en: "The OAuth flow without a user: an app proves who it is and gets a token for itself (grant_type=client_credentials).", de: "Der OAuth-Ablauf ohne Person: Eine App weist sich aus und bekommt ein Token für sich selbst (grant_type=client_credentials)." },
    },
    "default-scope": {
      term: ".default",
      text: { en: "A [[scope|scope]] that means \"all permissions this app was granted in advance for this resource\". Apps without a user always ask for <resource>/.default.", de: "Ein [[scope|Scope]], der bedeutet: \"alle Berechtigungen, die dieser App für diese Ressource im Voraus gegeben wurden\". Apps ohne Person verlangen immer <Ressource>/.default." },
    },
    "app-only-token": {
      term: { en: "App-only token", de: "App-Token (app-only)" },
      text: { en: "An access token for an app, with no person in it. What it may do comes from what was granted to the app.", de: "Ein Access Token für eine App, ohne Person darin. Was sie darf, ergibt sich aus dem, was der App gegeben wurde." },
    },
    "azure-rbac": {
      term: "Azure RBAC",
      full: "Azure role-based access control",
      text: { en: "Azure's role assignments, such as Contributor on a resource group. Azure Resource Manager looks them up for the token's oid; the token itself carries no Azure roles.", de: "Die Rollenzuweisungen von Azure, etwa Contributor auf einer Ressourcengruppe. Azure Resource Manager schlägt sie für die oid des Tokens nach; das Token selbst enthält keine Azure-Rollen." },
    },
    "branch-protection": {
      term: { en: "Branch protection", de: "Branch Protection" },
      text: { en: "GitHub rules that guard a branch: required reviews, required checks, no force pushes.", de: "GitHub-Regeln, die einen Branch schützen: verlangte Reviews, verlangte Checks, kein Force Push." },
      why: { en: "With federation, whoever can push to the trusted branch can deploy.", de: "Mit Federation darf deployen, wer auf den vertrauten Branch pushen darf." },
    },
  },

  async build(ctx, o) {
    const run = RUNS[o.run] || RUNS.main;
    const matches = run.subject === FEDERATED_CREDENTIAL.subject;
    const now = nowSeconds();
    const entra = ctx.keys.entra;
    // GitHub is a second, independent issuer with its own key pair.
    const github = await createSigningKey();
    const requestToken = randomString(48);
    const tokenUrl = `/${WORLD.tenantId}/oauth2/v2.0/token`;
    const exchange = matches ? "exchange" : "refused";

    const ghPayload = {
      jti: crypto.randomUUID(),
      sub: run.subject,
      aud: EXCHANGE_AUDIENCE,
      ref: run.ref,
      sha: CI.sha,
      repository: REPO,
      repository_owner: CI.owner,
      repository_owner_id: CI.ownerNumber,
      repository_id: CI.repoNumber,
      run_id: CI.runNumber,
      actor: CI.actor,
      workflow: "deploy",
      event_name: run.event,
      ref_type: run.event === "pull_request" ? undefined : "branch",
      head_ref: run.headRef,
      job_workflow_ref: `${REPO}/${CI.workflowFile}@${run.ref}`,
      runner_environment: "github-hosted",
      iss: GITHUB_ISSUER,
      nbf: now,
      iat: now,
      exp: now + 300,
    };
    Object.keys(ghPayload).forEach((k) => ghPayload[k] === undefined && delete ghPayload[k]);
    const ghToken = await signJwt(HEADER, ghPayload, github);

    const lifetime = accessTokenLifetime();
    const armToken = await signJwt(
      HEADER,
      {
        aud: ARM,
        iss: WORLD.issuerV1,
        iat: now,
        nbf: now,
        exp: now + lifetime,
        aio: OPAQUE.aio,
        appid: DEPLOY_APP.clientId,
        appidacr: "2",
        idp: WORLD.issuerV1,
        idtyp: "app",
        oid: DEPLOY_APP.spOid,
        rh: OPAQUE.rh,
        sub: DEPLOY_APP.spOid,
        tid: WORLD.tenantId,
        uti: OPAQUE.uti,
        ver: "1.0",
      },
      entra
    );

    const ghTokenView = (extra = {}) => ({
      label: { en: "GitHub token", de: "GitHub-Token" },
      kind: "jwt",
      value: ghToken,
      audience: { en: "for Entra's token exchange", de: "für den Token-Tausch bei Entra" },
      notes: GITHUB_NOTES,
      key: github,
      issuer: "GitHub",
      ...extra,
    });
    const armTokenView = (extra = {}) => ({
      label: { en: "Entra access token", de: "Entra Access Token" },
      kind: "jwt",
      value: armToken,
      audience: { en: "for Azure Resource Manager", de: "für Azure Resource Manager" },
      notes: ARM_NOTES,
      issuer: "Entra ID",
      ...extra,
    });

    const steps = [];
    const add = (s) => steps.push(s);

    add({
      phase: "proof",
      from: "runner",
      to: "runner",
      kind: "internal",
      label: { en: "job starts, may request a token", de: "Job startet, darf ein Token verlangen" },
      holds: { runner: [{ en: "request [[url|URL]]", de: "Anfrage-URL" }, { en: "request token", de: "Anfrage-Token" }] },
      title: { en: `GitHub starts the deploy job for ${run.short.en} on a fresh runner.`, de: `GitHub startet den Deploy-Job für ${run.short.de} auf einem frischen Runner.` },
      detail: {
        en: "The [[workload|workload]] here is a [[github-actions|GitHub Actions]] job. Because the workflow grants id-token: write, GitHub hands the job two values: the address of its token service and a request token that only this job can use. There is no Azure secret in the repository or its settings.",
        de: "Der [[workload|Workload]] ist hier ein Job in [[github-actions|GitHub Actions]]. Weil der Workflow id-token: write erlaubt, gibt GitHub dem Job zwei Werte mit: die Adresse seines Token-Dienstes und ein Anfrage-Token, das nur dieser Job benutzen kann. Im Repository und seinen Einstellungen liegt kein Azure-Secret.",
      },
      wire: [
        "# .github/workflows/deploy.yml",
        "on: [push, pull_request]",
        "permissions:",
        "  id-token: write   # may request an OIDC token",
        "  contents: read    # may check out the code",
        "jobs:",
        "  deploy:",
        "    runs-on: ubuntu-latest",
        "    steps:",
        "      - uses: actions/checkout@v4",
        "      - uses: azure/login@v2",
        "        with:",
        `          client-id: ${DEPLOY_APP.clientId}`,
        `          tenant-id: ${WORLD.tenantId}`,
        `          subscription-id: ${AZURE_SUBSCRIPTION}`,
      ].join("\n"),
      wireNote: { en: "Only IDs, nothing secret. They may sit in the repository in plain text.", de: "Nur IDs, nichts Geheimes. Sie dürfen im Klartext im Repository stehen." },
      fields: [
        { name: "on: [push, pull_request]", text: { en: "The workflow runs on every push and every pull request. Which of these runs may deploy is decided later, at Entra.", de: "Der Workflow läuft bei jedem Push und jedem Pull Request. Welcher dieser Läufe deployen darf, entscheidet sich später bei Entra." } },
        { name: "id-token: write", text: { en: "Allows the job to request a signed token from GitHub. Without it, the job gets none.", de: "Erlaubt dem Job, bei GitHub ein signiertes Token zu verlangen. Ohne das bekommt er keines." } },
        { name: "contents: read", text: { en: "Allows the job to read the repository's code, nothing more.", de: "Erlaubt dem Job, den Code des Repositorys zu lesen, mehr nicht." } },
        { name: "azure/login", text: { en: "The action that runs the exchange shown in the next steps.", de: "Die Action, die den Tausch aus den nächsten Schritten ausführt." } },
        { name: "client-id, tenant-id, subscription-id", text: { en: "Which [[app-registration|app registration]] to sign in as ([[client-id|client ID]]), in which [[tenant]], and which Azure subscription to deploy to. All public IDs.", de: "Als welche [[app-registration|App-Registrierung]] angemeldet wird ([[client-id|Client-ID]]), in welchem [[tenant|Tenant]] und in welches Azure-Abonnement deployt wird. Alles öffentliche IDs." } },
      ],
      achieved: { en: "The run can ask GitHub for proof of who it is. It holds no secret for Azure.", de: "Der Lauf kann GitHub um einen Nachweis bitten, wer er ist. Er hält kein Secret für Azure." },
      terms: ["workload", "github-actions", "runner", "ci"],
    });
    add({
      phase: "proof",
      from: "runner",
      to: "gh",
      kind: "request",
      channel: "back",
      label: { en: "GET token, audience Entra", de: "GET Token, Empfänger Entra" },
      carries: { en: "request token, audience", de: "Anfrage-Token, Audience" },
      title: { en: "The runner asks GitHub's token service for a token addressed to Entra.", de: "Der Runner verlangt beim Token-Dienst von GitHub ein Token, das an Entra adressiert ist." },
      detail: {
        en: "azure/login calls the address it was given, proves with the request token that it is this job, and names the [[audience]] the token should be for: api://AzureADTokenExchange, the fixed value Entra expects. GitHub acts as an [[external-issuer|external issuer]] here.",
        de: "azure/login ruft die mitgegebene Adresse auf, beweist mit dem Anfrage-Token, dass es dieser Job ist, und nennt den [[audience|Empfänger]], für den das Token sein soll: api://AzureADTokenExchange, der feste Wert, den Entra erwartet. GitHub ist hier ein [[external-issuer|externer Aussteller]].",
      },
      wire: request({
        url: `/…/idtoken?api-version=2.0&audience=${enc(EXCHANGE_AUDIENCE)}`,
        host: "pipelines.actions.githubusercontent.com",
        headers: { Authorization: `Bearer ${short(requestToken, 20)}`, Accept: "application/json" },
      }),
      wireNote: { en: "Simplified: the runner reads the full address from ACTIONS_ID_TOKEN_REQUEST_URL and appends &audience=…. %3A and %2F are [[url|URL]] encoding for : and /.", de: "Vereinfacht: Der Runner liest die volle Adresse aus ACTIONS_ID_TOKEN_REQUEST_URL und hängt &audience=… an. %3A und %2F sind die [[url|URL]]-Codierung für : und /." } ,
      fields: [
        { name: "/…/idtoken", text: { en: "GitHub's token service for this one job. The address comes from the environment variable ACTIONS_ID_TOKEN_REQUEST_URL.", de: "Der Token-Dienst von GitHub für genau diesen Job. Die Adresse kommt aus der Umgebungsvariable ACTIONS_ID_TOKEN_REQUEST_URL." } },
        { name: "audience=api://AzureADTokenExchange", text: { en: "Who the token is for. GitHub writes it into aud. Entra accepts only tokens with exactly this audience for an exchange.", de: "Für wen das Token ist. GitHub schreibt den Wert in aud. Entra akzeptiert für einen Tausch nur Tokens mit genau diesem Empfänger." } },
        { name: "Authorization: Bearer …", text: { en: "The request token from ACTIONS_ID_TOKEN_REQUEST_TOKEN. It proves to GitHub that the request comes from this job; it is useless outside it.", de: "Das Anfrage-Token aus ACTIONS_ID_TOKEN_REQUEST_TOKEN. Es beweist GitHub, dass die Anfrage von diesem Job kommt; ausserhalb ist es wertlos." } },
      ],
      reaction: { en: "GitHub checks the request token, looks up which job it belongs to and collects the facts about that run.", de: "GitHub prüft das Anfrage-Token, schaut nach, zu welchem Job es gehört, und sammelt die Fakten zu diesem Lauf." },
      achieved: { en: "GitHub knows which run is asking and whom the token should be for.", de: "GitHub weiss, welcher Lauf fragt und für wen das Token sein soll." },
      terms: ["external-issuer", "audience"],
    });
    add({
      phase: "proof",
      from: "gh",
      to: "runner",
      kind: "response",
      channel: "back",
      label: { en: "200: GitHub token", de: "200: GitHub-Token" },
      holds: { runner: [{ en: "GitHub token", de: "GitHub-Token" }] },
      carries: { en: "signed JWT", de: "signiertes JWT" },
      title: { en: "GitHub returns a signed token that describes this run.", de: "GitHub gibt ein signiertes Token zurück, das diesen Lauf beschreibt." },
      detail: {
        en: `The token says: repository ${REPO}, ${run.from.en}, workflow deploy, this commit and this run. The [[claim|claim]] sub packs the deciding facts into one string. It is a [[jwt|JWT]] [[signature|signed]] with GitHub's own key, not Entra's, and it expires within minutes.`,
        de: `Das Token sagt: Repository ${REPO}, ${run.from.de}, Workflow deploy, dieser Commit und dieser Lauf. Der [[claim|Claim]] sub fasst die entscheidenden Fakten in einer Zeichenkette zusammen. Es ist ein [[jwt|JWT]], [[signature|signiert]] mit dem eigenen Schlüssel von GitHub, nicht mit dem von Entra, und es läuft nach wenigen Minuten ab.`,
      },
      wire: response({ status: "200 OK", headers: { "Content-Type": "application/json" }, body: json({ value: short(ghToken, 40) }) }),
      wireNote: { en: "Token shortened here; open it in full below.", de: "Token hier gekürzt; unten in voller Länge." },
      achieved: { en: "The run holds proof from GitHub of who it is: repository and branch.", de: "Der Lauf hält einen Nachweis von GitHub, wer er ist: Repository und Branch." },
      terms: ["federation", "jwt", "signature"],
      secures: ["proof"],
      tokens: [ghTokenView({ highlight: ["iss", "sub", "aud", "exp"] })],
    });
    add({
      phase: exchange,
      from: "runner",
      to: "entra",
      kind: "request",
      channel: "back",
      label: { en: "POST /token: client_credentials", de: "POST /token: client_credentials" },
      holds: { entra: [{ en: "GitHub token", de: "GitHub-Token" }] },
      carries: { en: "client_assertion = GitHub token", de: "client_assertion = GitHub-Token" },
      title: { en: "The runner asks Entra for a token and presents GitHub's token instead of a secret.", de: "Der Runner verlangt bei Entra ein Token und zeigt das Token von GitHub statt eines Secrets." },
      detail: {
        en: "This is the [[client-credentials|client credentials grant]], sent to Entra's [[token-endpoint|token endpoint]]. The only difference to the classic case: the [[client-assertion|client assertion]] is not signed with a certificate of expenses-deploy but by GitHub. The [[scope]] names Azure Resource Manager.",
        de: "Das ist der [[client-credentials|Client Credentials Grant]], geschickt an den [[token-endpoint|Token-Endpunkt]] von Entra. Der einzige Unterschied zum klassischen Fall: Die [[client-assertion|Client Assertion]] ist nicht mit einem Zertifikat von expenses-deploy signiert, sondern von GitHub. Der [[scope|Scope]] nennt Azure Resource Manager.",
      },
      wire: request({
        method: "POST",
        url: tokenUrl,
        host: "login.microsoftonline.com",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formBody({
          client_id: DEPLOY_APP.clientId,
          grant_type: "client_credentials",
          scope: enc(`${ARM}/.default`),
          client_assertion_type: enc("urn:ietf:params:oauth:client-assertion-type:jwt-bearer"),
          client_assertion: short(ghToken, 40),
        }),
      }),
      wireNote: { en: "Line breaks added for readability. Note what is missing: client_secret.", de: "Zeilenumbrüche zur Lesbarkeit eingefügt. Was fehlt: client_secret." },
      fields: [
        { name: "client_id", text: { en: `The [[client-id|client ID]] of ${DEPLOY_APP.name}: which app wants a token.`, de: `Die [[client-id|Client-ID]] von ${DEPLOY_APP.name}: welche App ein Token will.` } },
        { name: "grant_type=client_credentials", text: { en: "\"I am an app and want a token for myself\", without a person.", de: "\"Ich bin eine App und will ein Token für mich selbst\", ohne Person." } },
        { name: "scope=https://management.azure.com/.default", text: { en: "A token for Azure Resource Manager, with all permissions granted to expenses-deploy in advance ([[default-scope|.default]]). Exactly one resource per request.", de: "Ein Token für Azure Resource Manager, mit allen Berechtigungen, die expenses-deploy im Voraus gegeben wurden ([[default-scope|.default]]). Genau eine Ressource pro Anfrage." } },
        { name: "client_assertion_type", text: { en: "Says that the [[workload|pipeline job]] proves itself as expenses-deploy with a signed [[jwt|JWT]] (jwt-bearer), not with a secret.", de: "Sagt, dass sich der [[workload|Pipeline-Job]] als expenses-deploy mit einem signierten [[jwt|JWT]] ausweist (jwt-bearer), nicht mit einem Secret." } },
        { name: "client_assertion", text: { en: "The proof itself: GitHub's token, unchanged. Entra checks it against the [[federated-credential|federated credential]].", de: "Der Nachweis selbst: das Token von GitHub, unverändert. Entra prüft es gegen den [[federated-credential|Federated Credential]]." } },
      ],
      achieved: { en: "Entra has a request for expenses-deploy, backed by GitHub's proof instead of a secret.", de: "Entra hat eine Anfrage für expenses-deploy, gestützt auf den Nachweis von GitHub statt auf ein Secret." },
      terms: ["client-credentials", "client-assertion", "default-scope", "token-endpoint"],
      secures: ["nosecret"],
    });
    add({
      phase: exchange,
      from: "entra",
      to: "gh",
      kind: "request",
      channel: "back",
      label: "GET /.well-known/jwks",
      title: { en: "Entra fetches GitHub's public keys.", de: "Entra holt die öffentlichen Schlüssel von GitHub." },
      detail: {
        en: "Entra reads GitHub's discovery document at the issuer address, follows the link to the [[jwks|JWKS]] and keeps the keys for a while. It trusts this issuer only because the federated credential names it.",
        de: "Entra liest das Discovery-Dokument von GitHub unter der Adresse des Ausstellers, folgt dem Link zur [[jwks|JWKS]] und behält die Schlüssel eine Weile. Es vertraut diesem Aussteller nur, weil der Federated Credential ihn nennt.",
      },
      wire: request({ url: "/.well-known/jwks", host: "token.actions.githubusercontent.com" }),
      achieved: { en: "Entra asks the token's issuer for the keys to check it.", de: "Entra fragt den Aussteller des Tokens nach den Schlüsseln, um es zu prüfen." },
      terms: ["jwks"],
    });
    add({
      phase: exchange,
      from: "gh",
      to: "entra",
      kind: "response",
      channel: "back",
      label: { en: "200: GitHub's JWKS", de: "200: JWKS von GitHub" },
      holds: { entra: [{ en: "GitHub public keys", de: "öffentliche Schlüssel GitHub" }] },
      carries: { en: "public keys", de: "öffentliche Schlüssel" },
      title: { en: "GitHub returns its public signing keys.", de: "GitHub gibt seine öffentlichen Signaturschlüssel zurück." },
      detail: {
        en: "These are GitHub's keys: a second issuer with its own [[key-pair|key pair]]. Entra's own keys play no part in checking this token.",
        de: "Das sind die Schlüssel von GitHub: ein zweiter Aussteller mit eigenem [[key-pair|Schlüsselpaar]]. Die eigenen Schlüssel von Entra spielen bei der Prüfung dieses Tokens keine Rolle.",
      },
      widget: "jwks",
      key: github,
      wire: response({ status: "200 OK", headers: { "Content-Type": "application/json" }, body: json({ keys: [{ ...github.jwk, n: short(github.jwk.n, 40) }] }) }),
      wireNote: { en: "The modulus n is shortened. This key was generated in your browser and signed the GitHub token on this page.", de: "Der Modulus n ist gekürzt. Dieser Schlüssel wurde in deinem Browser erzeugt und hat das GitHub-Token auf dieser Seite signiert." },
      fields: [
        { name: "kid", text: { en: "Name of the key. The GitHub token's header names the same kid, so Entra knows which key to use.", de: "Name des Schlüssels. Der Header des GitHub-Tokens nennt dieselbe kid, so weiss Entra, welchen Schlüssel es nehmen muss." } },
        { name: "n, e", text: { en: "The public key itself ([[rsa|RSA]] modulus and exponent). It can check signatures, but not create them.", de: "Der öffentliche Schlüssel selbst ([[rsa|RSA]]-Modulus und Exponent). Er kann Signaturen prüfen, aber keine erzeugen." } },
      ],
      achieved: { en: "Entra can check GitHub's signature.", de: "Entra kann die Signatur von GitHub prüfen." },
      terms: ["key-pair"],
    });
    add({
      phase: exchange,
      from: "entra",
      to: "entra",
      kind: "internal",
      label: { en: "check GitHub's signature", de: "Signatur von GitHub prüfen" },
      title: { en: "Entra checks the signature with GitHub's key, and the token's lifetime.", de: "Entra prüft die Signatur mit dem Schlüssel von GitHub, dazu die Gültigkeit des Tokens." },
      detail: {
        en: "The kid in the token header names the key in GitHub's [[jwks|JWKS]]. Then exp and nbf: a GitHub token older than a few minutes is refused. This is [[validation|token validation]], done by Entra for a token it did not issue.",
        de: "Die kid im Token-Header nennt den Schlüssel in der [[jwks|JWKS]] von GitHub. Dann exp und nbf: Ein GitHub-Token, das älter als ein paar Minuten ist, wird abgelehnt. Das ist [[validation|Token-Validierung]], hier durch Entra für ein Token, das es nicht selbst ausgestellt hat.",
      },
      widget: "verify",
      verifyToken: ghToken,
      key: github,
      issuer: "GitHub",
      achieved: { en: "The token really comes from GitHub, is unchanged and fresh.", de: "Das Token stammt wirklich von GitHub, ist unverändert und frisch." },
      terms: ["validation"],
      secures: ["genuine"],
    });

    const compare = [
      `Federated credential "${FEDERATED_CREDENTIAL.name}" on ${DEPLOY_APP.name}`,
      "",
      `issuer    ${FEDERATED_CREDENTIAL.issuer}`,
      `token iss ${GITHUB_ISSUER}  ✓`,
      "",
      `audience  ${EXCHANGE_AUDIENCE}`,
      `token aud ${EXCHANGE_AUDIENCE}  ✓`,
      "",
      `subject   ${FEDERATED_CREDENTIAL.subject}`,
      `token sub ${run.subject}  ${matches ? "✓" : "✗"}`,
    ].join("\n");

    add({
      phase: exchange,
      from: "entra",
      to: "entra",
      kind: "internal",
      label: matches ? { en: "iss, sub, aud match", de: "iss, sub, aud passen" } : { en: "sub does not match: stop", de: "sub passt nicht: Stopp" },
      title: matches
        ? { en: "Entra finds a federated credential on expenses-deploy whose issuer, subject and audience match exactly.", de: "Entra findet in expenses-deploy einen Federated Credential, dessen Issuer, Subject und Audience exakt passen." }
        : { en: `Entra finds no federated credential for this subject: the run is for ${run.short.en}, the credential trusts only main.`, de: `Entra findet keinen Federated Credential für dieses Subject: Der Lauf ist für ${run.short.de}, der Credential vertraut nur main.` },
      detail: {
        en: "The comparison is exact, character by character: no wildcards, no prefixes. Each branch, [[gh-environment|environment]] or pull request rule needs its own [[federated-credential|federated credential]], at most 20 per app. A job that uses an environment gets the subject …:environment:<name> instead of the branch. Flexible federated credentials with wildcards were still a preview in December 2026.",
        de: "Der Vergleich ist exakt, Zeichen für Zeichen: keine Platzhalter, keine Präfixe. Jeder Branch, jedes [[gh-environment|Environment]] und jede Pull-Request-Regel braucht einen eigenen [[federated-credential|Federated Credential]], höchstens 20 pro App. Ein Job, der ein Environment verwendet, bekommt das Subject …:environment:<Name> statt des Branches. Flexible Federated Credentials mit Platzhaltern waren im Dezember 2026 noch eine Preview.",
      },
      wire: compare,
      wireNote: { en: "✓ = identical, ✗ = different.", de: "✓ = identisch, ✗ = verschieden." },
      reaction: matches
        ? { en: "Entra will issue a token for expenses-deploy.", de: "Entra wird ein Token für expenses-deploy ausstellen." }
        : { en: "Entra will refuse the request.", de: "Entra wird die Anfrage ablehnen." },
      tokens: [ghTokenView({ highlight: ["iss", "sub", "aud"] })],
      achieved: matches
        ? { en: "Entra accepts GitHub's proof as the credential of expenses-deploy.", de: "Entra anerkennt den Nachweis von GitHub als Ausweis von expenses-deploy." }
        : { en: "GitHub's token is genuine, but it vouches for a run Entra was not told to trust.", de: "Das Token von GitHub ist echt, aber es bürgt für einen Lauf, dem Entra nicht vertrauen soll." },
      terms: ["federated-credential", "gh-environment"],
      secures: matches ? ["exact"] : undefined,
      outcome: matches ? undefined : "error",
    });

    if (!matches) {
      add({
        phase: exchange,
        from: "entra",
        to: "runner",
        kind: "response",
        channel: "back",
        label: { en: "400 AADSTS700213", de: "400 AADSTS700213" },
        title: {
          en: "Entra refuses with [[aadsts|AADSTS700213]] (no matching federated credential). The run gets no Azure token and the deploy step fails.",
          de: "Entra lehnt mit [[aadsts|AADSTS700213]] ab (kein passender Federated Credential). Der Lauf bekommt kein Azure-Token, und der Deploy-Schritt schlägt fehl.",
        },
        detail: run.event === "pull_request"
          ? {
              en: "Entra answers [[aadsts|AADSTS700213]]: no federated credential matches this token. A pull request run has the subject …:pull_request, not a branch. That is good: code from a pull request that nobody has merged yet cannot deploy. To allow it on purpose you would add a separate credential with that subject.",
              de: "Entra antwortet mit [[aadsts|AADSTS700213]]: Kein Federated Credential passt zu diesem Token. Ein Lauf für einen Pull Request hat das Subject …:pull_request, keinen Branch. Das ist gut so: Code aus einem Pull Request, den noch niemand gemergt hat, kann nicht deployen. Will man das bewusst erlauben, braucht es einen eigenen Credential mit diesem Subject.",
            }
          : {
              en: "Entra answers [[aadsts|AADSTS700213]]: no federated credential matches this token. A push to feature/x produces a different subject. That is the point: only the branch you trust can deploy. Trusting another branch takes another federated credential.",
              de: "Entra antwortet mit [[aadsts|AADSTS700213]]: Kein Federated Credential passt zu diesem Token. Ein Push auf feature/x ergibt ein anderes Subject. Genau darum geht es: Nur der Branch, dem man vertraut, kann deployen. Einem weiteren Branch zu vertrauen braucht einen weiteren Federated Credential.",
            },
        wire: response({
          status: "400 Bad Request",
          headers: { "Content-Type": "application/json" },
          body: json({
            error: "invalid_request",
            error_description: `AADSTS700213: No matching federated identity record found for presented assertion subject '${run.subject}'. Assertion Issuer: '${GITHUB_ISSUER}'. Assertion Subject: '${run.subject}'. Assertion Audience: '${EXCHANGE_AUDIENCE}'.`,
          }),
        }),
        fields: [
          { name: "400 Bad Request", text: { en: "[[http|HTTP]] status: the request was refused, here because the proof does not fit any rule.", de: "[[http|HTTP]]-Status: Die Anfrage wurde abgelehnt, hier weil der Nachweis zu keiner Regel passt." } },
          { name: "AADSTS700213", text: { en: "Entra's code for \"no federated credential matches the subject\". Entra names the field that does not match: 700211 issuer, 700212 audience, 700213 subject; older messages used AADSTS70021 for all three. Matching is exact and case-sensitive. The message lists issuer, subject and audience of the token, so you can compare them with the credential.", de: "Der Code von Entra für \"kein Federated Credential passt zum Subject\". Entra nennt das Feld, das nicht passt: 700211 Issuer, 700212 Audience, 700213 Subject; ältere Meldungen verwendeten AADSTS70021 für alle drei. Verglichen wird exakt, mit Gross- und Kleinschreibung. Die Meldung nennt Issuer, Subject und Audience des Tokens, damit man sie mit dem Credential vergleichen kann." } },
        ],
        achieved: { en: `A run for ${run.short.en} cannot deploy, although its GitHub token is perfectly valid.`, de: `Ein Lauf für ${run.short.de} kann nicht deployen, obwohl sein GitHub-Token völlig gültig ist.` },
        terms: ["aadsts"],
        outcome: "error",
        end: true,
      });
      return steps;
    }

    add({
      phase: exchange,
      from: "entra",
      to: "runner",
      kind: "response",
      channel: "back",
      label: { en: "200: access token for ARM", de: "200: Access Token für ARM" },
      holds: { runner: [{ en: "Entra token", de: "Entra-Token" }] },
      carries: "access_token",
      title: { en: "Entra issues its own app-only access token for Azure Resource Manager.", de: "Entra stellt ein eigenes App-Token für Azure Resource Manager aus." },
      detail: {
        en: "The same kind of token as in client credentials: an [[app-only-token|app-only token]] with no person, no refresh token, no ID token. It is signed by Entra with Entra's key, for [[arm|Azure Resource Manager (ARM)]]. GitHub's token has done its job. Both tokens are shown below, each checkable only with its own issuer's key.",
        de: "Dieselbe Art Token wie bei Client Credentials: ein [[app-only-token|App-Token]] ohne Person, ohne Refresh Token, ohne ID-Token. Es ist von Entra mit dem Schlüssel von Entra signiert, für [[arm|Azure Resource Manager (ARM)]]. Das Token von GitHub hat seine Aufgabe erfüllt. Unten sind beide Tokens zu sehen, jedes nur mit dem Schlüssel seines eigenen Ausstellers prüfbar.",
      },
      wire: response({
        status: "200 OK",
        headers: { "Content-Type": "application/json" },
        body: json({ token_type: "Bearer", expires_in: lifetime, ext_expires_in: lifetime, access_token: short(armToken, 40) }),
      }),
      wireNote: { en: "Token shortened here; open both tokens in full below.", de: "Token hier gekürzt; unten beide Tokens in voller Länge." },
      fields: [
        { name: "token_type: Bearer", text: { en: "Whoever holds this token can use it ([[bearer|bearer token]]).", de: "Wer dieses Token hat, kann es benutzen ([[bearer|Bearer Token]])." } },
        { name: "expires_in", text: { en: "Seconds until the token expires, here between one hour and 90 minutes. There is no refresh token: the next run simply exchanges a new GitHub token.", de: "Sekunden bis zum Ablauf, hier zwischen einer Stunde und 90 Minuten. Es gibt kein Refresh Token: Der nächste Lauf tauscht einfach ein neues GitHub-Token." } },
        { name: "access_token", text: { en: "The Entra token for Azure Resource Manager.", de: "Das Entra-Token für Azure Resource Manager." } },
      ],
      achieved: { en: "Entra recognised GitHub's proof and issued its own token for Azure.", de: "Entra hat den Nachweis von GitHub anerkannt und ein eigenes Token für Azure ausgestellt." },
      terms: ["app-only-token", "arm", "service-principal"],
      tokens: [
        ghTokenView({ highlight: ["iss", "sub", "aud", "exp"] }),
        armTokenView({ highlight: ["iss", "aud", "appid", "oid", "exp"] }),
      ],
    });
    add({
      phase: "deploy",
      from: "runner",
      to: "arm",
      kind: "request",
      channel: "back",
      label: { en: "PUT deployment + Bearer", de: "PUT Deployment + Bearer" },
      holds: { arm: [{ en: "Entra token", de: "Entra-Token" }] },
      carries: "access_token",
      title: { en: "The runner starts the deployment at Azure Resource Manager with the Entra token.", de: "Der Runner startet das Deployment bei Azure Resource Manager mit dem Entra-Token." },
      detail: {
        en: "Only the Entra token goes to Azure. Azure does not accept GitHub tokens; that is why the exchange was needed.",
        de: "Nur das Entra-Token geht an Azure. Azure akzeptiert keine GitHub-Tokens; darum war der Tausch nötig.",
      },
      wire: request({
        method: "PUT",
        url: `/subscriptions/${AZURE_SUBSCRIPTION}/resourceGroups/${RESOURCE_GROUP}/providers/Microsoft.Resources/deployments/expenses-api-${CI.runNumber}?api-version=2024-03-01`,
        host: "management.azure.com",
        headers: { Authorization: `Bearer ${short(armToken, 40)}`, "Content-Type": "application/json" },
        body: json({ properties: { mode: "Incremental", templateLink: { uri: "https://deploy.example.com/expenses-api/main.json" } } }),
      }),
      fields: [
        { name: "/subscriptions/…/resourceGroups/rg-expenses", text: { en: "Where to deploy: the Azure subscription and, inside it, the resource group rg-expenses.", de: "Wohin deployt wird: das Azure-Abonnement und darin die Ressourcengruppe rg-expenses." } },
        { name: "Authorization: Bearer …", text: { en: "The Entra token from the exchange ([[bearer|bearer token]]).", de: "Das Entra-Token aus dem Tausch ([[bearer|Bearer Token]])." } },
        { name: "templateLink", text: { en: "What to deploy: a template that describes the resources.", de: "Was deployt wird: eine Vorlage, die die Ressourcen beschreibt." } },
      ],
      achieved: { en: "Azure has a deployment request and a token. It trusts neither yet.", de: "Azure hat eine Deployment-Anfrage und ein Token. Es traut noch keinem von beiden." },
      terms: ["bearer"],
    });
    add({
      phase: "deploy",
      from: "arm",
      to: "arm",
      kind: "internal",
      label: { en: "check token and role", de: "Token und Rolle prüfen" },
      holds: { arm: [{ en: "caller: expenses-deploy", de: "Aufrufer: expenses-deploy" }] },
      title: { en: "Azure Resource Manager checks the Entra token and looks up the role assignment.", de: "Azure Resource Manager prüft das Entra-Token und schaut die Rollenzuweisung nach." },
      detail: {
        en: `First the token: [[signature]] with Entra's key (kept from Entra's [[jwks|JWKS]], shown here), [[issuer]], [[audience]] and lifetime. Then the permission: the token carries no Azure roles. Azure looks up what the service principal (oid) is assigned ([[azure-rbac|Azure RBAC]]). expenses-deploy is Contributor on ${RESOURCE_GROUP}, so it may deploy there and nowhere else.`,
        de: `Zuerst das Token: [[signature|Signatur]] mit dem Schlüssel von Entra (aus der [[jwks|JWKS]] von Entra zwischengespeichert, hier gezeigt), [[issuer|Aussteller]], [[audience|Empfänger]] und Gültigkeit. Dann die Berechtigung: Das Token enthält keine Azure-Rollen. Azure schaut nach, was dem Service Principal (oid) zugewiesen ist ([[azure-rbac|Azure RBAC]]). expenses-deploy ist Contributor auf ${RESOURCE_GROUP}, darf also dort deployen und nirgends sonst.`,
      },
      widget: "verify",
      verifyToken: armToken,
      issuer: "Entra ID",
      wire: json({ keys: [{ ...entra.jwk, n: short(entra.jwk.n, 40) }] }),
      wireNote: {
        en: "Entra's public key, kept by Azure Resource Manager. A different key pair from GitHub's: each issuer signs only its own tokens.",
        de: "Der öffentliche Schlüssel von Entra, von Azure Resource Manager zwischengespeichert. Ein anderes Schlüsselpaar als das von GitHub: Jeder Aussteller signiert nur seine eigenen Tokens.",
      },
      achieved: { en: "Azure knows the caller is expenses-deploy and what it may do.", de: "Azure weiss, dass der Aufrufer expenses-deploy ist und was er darf." },
      terms: ["azure-rbac", "signature"],
      secures: ["rbac"],
    });
    add({
      phase: "deploy",
      from: "arm",
      to: "runner",
      kind: "response",
      channel: "back",
      label: "201 Created",
      title: { en: "Azure accepts the deployment.", de: "Azure nimmt das Deployment an." },
      detail: {
        en: "The run finishes. Its tokens expire on their own, GitHub's within minutes and Entra's within about an hour. Nothing remains that could leak later. The weak spot is now the branch: whoever can push to main can deploy, so protect it ([[branch-protection|branch protection]]).",
        de: "Der Lauf ist fertig. Seine Tokens laufen von selbst ab, das von GitHub nach Minuten, das von Entra nach etwa einer Stunde. Es bleibt nichts zurück, das später lecken könnte. Die Schwachstelle ist jetzt der Branch: Wer auf main pushen darf, darf deployen, also muss er geschützt werden ([[branch-protection|Branch Protection]]).",
      },
      wire: response({
        status: "201 Created",
        headers: { "Content-Type": "application/json" },
        body: json({ name: `expenses-api-${CI.runNumber}`, properties: { provisioningState: "Accepted" } }),
      }),
      fields: [
        { name: "201 Created", text: { en: "[[http|HTTP]] status: the deployment was created.", de: "[[http|HTTP]]-Status: Das Deployment wurde angelegt." } },
        { name: "provisioningState: Accepted", text: { en: "Azure has accepted the deployment and now builds the resources in the background.", de: "Azure hat das Deployment angenommen und baut die Ressourcen jetzt im Hintergrund." } },
      ],
      achieved: { en: "Deployed with Azure rights, without a single stored secret.", de: "Mit Azure-Rechten deployt, ohne ein einziges gespeichertes Secret." },
      terms: ["branch-protection"],
      outcome: "success",
      end: true,
    });
    return steps;
  },
};

export default flow;
