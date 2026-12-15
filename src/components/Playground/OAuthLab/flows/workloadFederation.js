import { createSigningKey, signJwt, randomString } from "../engine/crypto";
import { WORLD, OPAQUE, nowSeconds, accessTokenLifetime } from "../engine/world";
import { formBody, request, response, json, short, enc } from "../engine/http";

// GitHub Actions deploys to Azure without a stored secret: GitHub vouches for the run with a
// signed OIDC token, and Entra exchanges it for its own token because a federated credential
// on the app registration says which runs to trust.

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
// Immutable subject format for repositories created since July 2026: owner and repository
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
  main: { event: "push", ref: "refs/heads/main", subject: `${SUBJECT_BASE}:ref:refs/heads/main`, short: "main" },
  feature: { event: "push", ref: "refs/heads/feature/x", subject: `${SUBJECT_BASE}:ref:refs/heads/feature/x`, short: "feature/x" },
  pr: { event: "pull_request", ref: "refs/pull/42/merge", subject: `${SUBJECT_BASE}:pull_request`, short: "pull request #42", headRef: "feature/x" },
};

const FEDERATED_CREDENTIAL = {
  name: "deploy-from-main",
  issuer: GITHUB_ISSUER,
  subject: RUNS.main.subject,
  audiences: [EXCHANGE_AUDIENCE],
};

const GITHUB_NOTES = {
  iss: "GitHub's OIDC issuer. Entra only accepts this token because the federated credential names exactly this issuer.",
  sub: "Which run this is, in one string: repository (with its numeric owner and repository IDs) and branch, pull request or environment. Entra compares it character by character with the federated credential. Repositories created before July 2026 use the older form repo:example/expenses-api:ref:refs/heads/main.",
  aud: "Requested by the runner: the fixed audience Entra expects for token exchange. A GitHub token for any other audience is useless at Entra.",
  repository_owner_id: "Numeric ID of the owner. Unlike the name, it never changes and is never reused.",
  repository_id: "Numeric ID of the repository. Unlike the name, it never changes and is never reused.",
  ref_type: "branch or tag.",
  head_ref: "For pull requests: the branch the changes come from.",
  jti: "Unique ID of this token.",
  exp: "About five minutes after issue: just long enough to exchange it.",
};

const ARM_NOTES = {
  aud: "Azure Resource Manager. This token is useless at any other API.",
  iss: "The Example Corp tenant. Azure Resource Manager accepts v1.0 tokens, so Entra issues this format (sts.windows.net) instead of v2.0.",
  idp: "Who authenticated the app: here the tenant itself. For an app-only token it equals iss.",
  appid: "Client ID of expenses-deploy, the app the federated credential belongs to.",
  appidacr: "2: the app proved itself with a signed assertion (here GitHub's token), not with a secret.",
  oid: "The service principal of expenses-deploy. Azure role assignments are made to this ID.",
  sub: "Same as oid for an app-only token: there is no user.",
  ver: "1.0: the format Azure Resource Manager expects.",
};

const HEADER = { typ: "JWT", alg: "RS256" };

const flow = {
  id: "workload-federation",
  title: "Workload Identity Federation",
  subtitle: "GitHub Actions to Azure without a secret",
  tagline: "A deployment pipeline proves where it runs with a token from GitHub, and Entra trades it for its own token. No secret is stored anywhere.",
  status: "Recommended",

  options: [
    {
      id: "run",
      label: "The workflow runs for",
      choices: [
        { value: "main", label: "A push to main" },
        { value: "feature", label: "A push to feature/x" },
        { value: "pr", label: "A pull request" },
      ],
      default: "main",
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
    what: "Client credentials without a credential to keep. The CI runner asks GitHub for a short-lived, signed token that says which repository and branch it runs for. It sends that token to Entra as its client assertion. Entra checks it against a federated credential on the app registration and issues an access token for Azure.",
    when: "Pipelines and workloads that already get an identity from somewhere else: GitHub Actions, GitLab, Azure DevOps, Kubernetes service accounts, other clouds. Anywhere you would otherwise store a client secret or certificate in CI.",
    today: "The standard way to deploy from GitHub Actions to Azure (azure/login with client-id, no secret). AWS and Google Cloud offer the same pattern for GitHub tokens.",
    crypto: "Two issuers, two key pairs: GitHub signs its OIDC token with RS256 and publishes the keys at its JWKS URL; Entra signs its access token with its own keys. Both keys on this page were generated in your browser.",
    libraries: "GitHub Actions: azure/login. Azure CLI: az login --service-principal --federated-token. SDKs: WorkloadIdentityCredential or ClientAssertionCredential in Azure.Identity (.NET, Java, Python, JavaScript).",
  },

  setup: [
    [`App registration ${DEPLOY_APP.name}`, "Has no secret and no certificate. Its service principal holds the Azure role Contributor on the resource group rg-expenses."],
    ["Federated credential", `Issuer ${GITHUB_ISSUER}, subject ${RUNS.main.subject}, audience ${EXCHANGE_AUDIENCE}. Matched exactly, no wildcards. Repositories created before July 2026 use the subject ${LEGACY_SUBJECT}.`],
    ["Limits", "At most 20 federated credentials per app, one per branch, environment or pull request rule you want to trust. Flexible federated credentials with wildcard matching (claimsMatchingExpression) exist only as a preview."],
    ["Workflow deploy.yml", "permissions: id-token: write (may request an OIDC token) and contents: read (may check out the code). Without id-token: write the runner gets no token at all."],
  ],

  phases: [
    {
      id: "proof",
      title: "Get proof from GitHub",
      checkpoint: {
        have: "The run holds a token signed by GitHub that says which repository and branch it runs for.",
        secured: ["Only a run that GitHub actually started gets such a token, and it expires within minutes."],
        missing: "Entra does not know about it yet, and Azure does not accept GitHub tokens.",
      },
    },
    {
      id: "exchange",
      title: "Exchange at Entra",
      checkpoint: {
        have: "Entra has accepted GitHub's proof and issued its own token for Azure Resource Manager.",
        secured: [
          "No secret is stored anywhere: not in GitHub, not in the app registration.",
          "The GitHub token is genuine: Entra checked it with GitHub's published key.",
          "Only runs from exactly this repository and branch get a token.",
        ],
        missing: "The deployment itself.",
      },
    },
    {
      // Same stage as "exchange", used when no federated credential matches, so the
      // checkpoint describes the refusal instead of an issued token.
      id: "refused",
      title: "Exchange at Entra",
      checkpoint: {
        have: "No token for Azure. Entra refused the exchange.",
        secured: [
          "No secret is stored anywhere: not in GitHub, not in the app registration.",
          "The GitHub token is genuine: Entra checked it with GitHub's published key.",
          "A run from another branch or a pull request gets no token, even with a genuine GitHub token.",
        ],
        missing: "",
      },
    },
    {
      id: "deploy",
      title: "Deploy",
      checkpoint: {
        have: "The deployment runs with the Azure rights of expenses-deploy.",
        secured: ["Azure Resource Manager checked the Entra token and allows only what the role assignment allows."],
        missing: "",
      },
    },
  ],

  checklist: [
    { id: "nosecret", label: "No stored secret that can expire or leak" },
    { id: "proof", label: "The run has short-lived proof of where it comes from" },
    { id: "genuine", label: "Entra knows the proof really comes from GitHub" },
    { id: "exact", label: "Only this repository and branch get in" },
    { id: "rbac", label: "Azure allows only what the role assignment allows" },
  ],

  summary: {
    achieved: "The workflow deployed to Azure without any stored secret. GitHub vouched for the run, Entra trusted exactly this repository and branch, and both tokens lived only briefly.",
    protects: [
      "Leaked or expired client secrets (there are none)",
      "Runs from other repositories, branches or pull requests (exact subject match)",
      "Forged GitHub tokens (signature against GitHub's JWKS)",
      "Long-lived stolen tokens (minutes for GitHub's, about an hour for Entra's)",
    ],
    doesNot: "Whoever can push to main can deploy, including changes to the workflow itself. Protect the branch (reviews, required checks) or bind the credential to a protected environment.",
  },

  glossary: {
    "workload-identity": ["Workload identity", "An identity for software rather than a person: a pipeline, a container, a scheduled job."],
    federation: ["Federation", "One identity provider trusts tokens from another. Here Entra trusts GitHub's tokens for one specific repository and branch."],
    "external-idp": ["External identity provider", "An issuer outside your tenant, here GitHub's OIDC provider. It has its own keys and its own claims."],
    "federated-credential": ["Federated credential", "A rule on an app registration: issuer, subject and audience. A token that matches all three exactly counts as the app's credential, instead of a secret or certificate."],
    "client-assertion": ["Client assertion", "A signed JWT the client sends instead of a secret to prove who it is. Here the assertion is GitHub's token itself."],
    "app-only-token": ["App-only token", "An access token for an app, with no user in it. Its permissions come from what was granted to the app."],
    "azure-rbac": ["Azure RBAC", "Azure's role assignments (such as Contributor on a resource group). Azure Resource Manager looks them up for the token's oid; the token itself carries no Azure roles."],
    "branch-protection": ["Branch protection", "GitHub rules that guard a branch: required reviews, required checks, no force pushes. With federation, whoever can push to the trusted branch can deploy."],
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
      label: "GitHub OIDC token",
      kind: "jwt",
      value: ghToken,
      audience: "for Entra's token exchange",
      notes: GITHUB_NOTES,
      key: github,
      issuer: "GitHub",
      ...extra,
    });
    const armTokenView = (extra = {}) => ({
      label: "Entra access token",
      kind: "jwt",
      value: armToken,
      audience: "for Azure Resource Manager",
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
      label: "job starts, may request a token",
      holds: { runner: ["request URL", "request token"] },
      title: `GitHub starts the deploy job for ${run.short} on a fresh runner.`,
      detail: "Because the workflow grants id-token: write, GitHub hands the job two environment variables: the URL of its OIDC token service and a request token that only this job can use. There is no Azure secret in the repository or its settings.",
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
      wireNote: "Only IDs, nothing secret. They may sit in the repository in plain text.",
      achieved: "The run can ask GitHub for proof of who it is. It holds no secret for Azure.",
      terms: ["workload-identity"],
    });
    add({
      phase: "proof",
      from: "runner",
      to: "gh",
      kind: "request",
      channel: "back",
      label: "GET token, audience Entra",
      carries: "request token, audience",
      title: "The runner asks GitHub's OIDC provider for a token addressed to Entra.",
      detail: "azure/login calls the URL from ACTIONS_ID_TOKEN_REQUEST_URL, authenticates with ACTIONS_ID_TOKEN_REQUEST_TOKEN and asks for the audience api://AzureADTokenExchange, the fixed value Entra expects for token exchange.",
      wire: request({
        url: `/…/idtoken?api-version=2.0&audience=${enc(EXCHANGE_AUDIENCE)}`,
        host: "pipelines.actions.githubusercontent.com",
        headers: { Authorization: `Bearer ${short(requestToken, 20)}`, Accept: "application/json" },
      }),
      wireNote: "Simplified: the runner reads the full URL from ACTIONS_ID_TOKEN_REQUEST_URL and appends &audience=….",
      reaction: "GitHub checks the request token, looks up which job it belongs to and collects the facts about that run.",
      achieved: "GitHub knows which run is asking and for whom the token should be.",
      terms: ["federation"],
    });
    add({
      phase: "proof",
      from: "gh",
      to: "runner",
      kind: "response",
      channel: "back",
      label: "200: GitHub OIDC token",
      holds: { runner: ["GitHub token"] },
      carries: "signed JWT",
      title: "GitHub returns a signed token that describes this run.",
      detail: `The token says: repository ${REPO}, ${run.event === "pull_request" ? "pull request from feature/x" : `branch ${run.short}`}, workflow deploy, this commit and this run. sub packs the deciding facts into one string. It is signed with GitHub's key, not Entra's, and expires after about five minutes.`,
      wire: response({ status: "200 OK", headers: { "Content-Type": "application/json" }, body: json({ value: short(ghToken, 40) }) }),
      wireNote: "Token shortened here; open it in full below.",
      achieved: "The run holds proof from GitHub of who it is: repository and branch.",
      terms: ["external-idp"],
      secures: ["proof"],
      tokens: [ghTokenView({ highlight: ["iss", "sub", "aud", "exp"] })],
    });
    add({
      phase: exchange,
      from: "runner",
      to: "entra",
      kind: "request",
      channel: "back",
      label: "POST /token: client_credentials",
      holds: { entra: ["GitHub token"] },
      carries: "client_assertion = GitHub token",
      title: "The runner asks Entra for a token and presents GitHub's token instead of a secret.",
      detail: "This is the client credentials grant from the previous flow. The only difference: the client_assertion is not signed by the app's own certificate but by GitHub. The scope names Azure Resource Manager, with .default for the permissions granted in advance.",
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
      wireNote: "Line breaks added for readability. Note what is missing: client_secret.",
      achieved: "Entra has a request for expenses-deploy, backed by GitHub's proof instead of a secret.",
      terms: ["client-assertion"],
      secures: ["nosecret"],
    });
    add({
      phase: exchange,
      from: "entra",
      to: "gh",
      kind: "request",
      channel: "back",
      label: "GET /.well-known/jwks",
      title: "Entra fetches GitHub's public keys.",
      detail: "Entra reads GitHub's discovery document at the issuer URL, follows jwks_uri and caches the keys. It trusts this issuer only because the federated credential names it.",
      wire: request({ url: "/.well-known/jwks", host: "token.actions.githubusercontent.com" }),
      achieved: "Entra asks the issuer of the token for the keys to check it.",
      terms: ["jwks"],
    });
    add({
      phase: exchange,
      from: "gh",
      to: "entra",
      kind: "response",
      channel: "back",
      label: "200: GitHub's JWKS",
      holds: { entra: ["GitHub public keys"] },
      carries: "public keys",
      title: "GitHub returns its public signing keys.",
      detail: "These are GitHub's keys, a second issuer with its own key pair. Entra's own keys play no part in checking this token.",
      widget: "jwks",
      key: github,
      wire: response({ status: "200 OK", headers: { "Content-Type": "application/json" }, body: json({ keys: [{ ...github.jwk, n: short(github.jwk.n, 40) }] }) }),
      wireNote: "The modulus n is shortened. This key was generated in your browser and signed the GitHub token on this page.",
      achieved: "Entra can verify GitHub's signature.",
    });
    add({
      phase: exchange,
      from: "entra",
      to: "entra",
      kind: "internal",
      label: "verify GitHub's signature",
      title: "Entra checks the signature with GitHub's key and the token's lifetime.",
      detail: "The kid in the token header names the key in GitHub's JWKS. Then exp and nbf: a GitHub token older than a few minutes is refused.",
      widget: "verify",
      verifyToken: ghToken,
      key: github,
      issuer: "GitHub",
      achieved: "The token really comes from GitHub and is unchanged and fresh.",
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
      label: matches ? "iss, sub, aud match" : "sub does not match: stop",
      title: matches
        ? "Entra finds a federated credential on expenses-deploy whose issuer, subject and audience match exactly."
        : `Entra finds no federated credential for this subject: the run is for ${run.short}, the credential trusts only main.`,
      detail: "The comparison is exact, character by character: no wildcards, no prefixes. Each branch, environment or pull request rule needs its own credential, at most 20 per app. Flexible federated credentials with wildcard matching exist only as a preview.",
      wire: compare,
      reaction: matches ? "Entra will issue a token for expenses-deploy." : "Entra will refuse the request.",
      tokens: [ghTokenView({ highlight: ["iss", "sub", "aud"] })],
      achieved: matches
        ? "Entra accepts GitHub's proof as the credential of expenses-deploy."
        : "GitHub's token is genuine, but it vouches for a run Entra was not told to trust.",
      terms: ["federated-credential"],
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
        label: "400 AADSTS70021",
        title: "Entra answers with AADSTS70021. The run gets no Azure token and the deploy step fails.",
        detail: run.event === "pull_request"
          ? "A pull request run has the subject …:pull_request, not a branch. That is good: code from a pull request that nobody has merged yet cannot deploy. To allow it on purpose you would add a separate credential with that subject."
          : "A push to feature/x produces a different subject. That is the point: only the branch you trust can deploy. Trusting another branch takes another federated credential.",
        wire: response({
          status: "400 Bad Request",
          headers: { "Content-Type": "application/json" },
          body: json({
            error: "invalid_request",
            error_description: `AADSTS70021: No matching federated identity record found for presented assertion. Assertion Issuer: '${GITHUB_ISSUER}'. Assertion Subject: '${run.subject}'. Assertion Audience: '${EXCHANGE_AUDIENCE}'.`,
          }),
        }),
        achieved: `A run from ${run.short} cannot deploy, although its GitHub token is perfectly valid.`,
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
      label: "200: access token for ARM",
      holds: { runner: ["Entra token"] },
      carries: "access_token",
      title: "Entra issues its own app-only access token for Azure Resource Manager.",
      detail: "The same kind of token as in client credentials: no user, no refresh token, no ID token. It was signed by Entra with Entra's key. GitHub's token has done its job; the two tokens are compared below, each verifiable only with its own issuer's key.",
      wire: response({
        status: "200 OK",
        headers: { "Content-Type": "application/json" },
        body: json({ token_type: "Bearer", expires_in: lifetime, ext_expires_in: lifetime, access_token: short(armToken, 40) }),
      }),
      wireNote: "Token shortened here; open both tokens in full below.",
      achieved: "Entra recognised GitHub's proof and issued its own token for Azure.",
      terms: ["app-only-token"],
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
      label: "PUT deployment + Bearer",
      holds: { arm: ["Entra token"] },
      carries: "access_token",
      title: "The runner starts the deployment at Azure Resource Manager with the Entra token.",
      detail: "Only the Entra token goes to Azure. Azure does not accept GitHub tokens; that is why the exchange was needed.",
      wire: request({
        method: "PUT",
        url: `/subscriptions/${AZURE_SUBSCRIPTION}/resourceGroups/${RESOURCE_GROUP}/providers/Microsoft.Resources/deployments/expenses-api-${CI.runNumber}?api-version=2024-03-01`,
        host: "management.azure.com",
        headers: { Authorization: `Bearer ${short(armToken, 40)}`, "Content-Type": "application/json" },
        body: json({ properties: { mode: "Incremental", templateLink: { uri: "https://deploy.example.com/expenses-api/main.json" } } }),
      }),
      achieved: "Azure has a deployment request and a token. It trusts neither yet.",
      terms: ["bearer"],
    });
    add({
      phase: "deploy",
      from: "arm",
      to: "arm",
      kind: "internal",
      label: "validate token, check role",
      holds: { arm: ["caller: expenses-deploy"] },
      title: "Azure Resource Manager validates the Entra token and looks up the role assignment.",
      detail: `Signature with Entra's key (cached from Entra's JWKS, shown here), issuer, audience and lifetime. Then authorization: the token carries no Azure roles; Azure looks up what the service principal (oid) is assigned. expenses-deploy is Contributor on ${RESOURCE_GROUP}, so it may deploy there and nowhere else.`,
      widget: "verify",
      verifyToken: armToken,
      issuer: "Entra ID",
      wire: json({ keys: [{ ...entra.jwk, n: short(entra.jwk.n, 40) }] }),
      wireNote: "Entra's public key, cached by Azure Resource Manager. A different key pair from GitHub's: each issuer signs only its own tokens.",
      achieved: "Azure knows the caller is expenses-deploy and what it may do.",
      terms: ["azure-rbac"],
      secures: ["rbac"],
    });
    add({
      phase: "deploy",
      from: "arm",
      to: "runner",
      kind: "response",
      channel: "back",
      label: "201 Created",
      title: "Azure accepts the deployment.",
      detail: "The run finishes; its tokens expire on their own within minutes and an hour. Nothing remains that could leak later. The weak spot is now the branch: whoever can push to main can deploy, so protect it.",
      wire: response({
        status: "201 Created",
        headers: { "Content-Type": "application/json" },
        body: json({ name: `expenses-api-${CI.runNumber}`, properties: { provisioningState: "Accepted" } }),
      }),
      achieved: "Deployed with Azure rights, without a single stored secret.",
      terms: ["branch-protection"],
      outcome: "success",
      end: true,
    });
    return steps;
  },
};

export default flow;
