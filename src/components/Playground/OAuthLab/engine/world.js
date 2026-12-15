// The made-up world every flow shares. The same company, apps, people and IDs appear
// in each flow, so readers see what changes between flows and what stays the same.
// Domains use example.com, which is reserved for documentation (RFC 2606).

const tenantId = "8f2c6d1e-4b7a-4e0f-9c3d-2a5b7e1f6c90";
const expensesAppId = "a9e3b4c6-1d2f-4a7e-b8c9-0e1f2a3b4c5d";

export const WORLD = {
  company: "Example Corp",
  tenantDomain: "examplecorp.onmicrosoft.com",
  tenantId,
  login: "https://login.microsoftonline.com",
  authority: `https://login.microsoftonline.com/${tenantId}`,
  issuerV2: `https://login.microsoftonline.com/${tenantId}/v2.0`,
  issuerV1: `https://sts.windows.net/${tenantId}/`,
  spa: {
    name: "Example Expenses",
    clientId: "c1a5e7d2-93b4-4f61-8a0e-5d2c7b9f3e14",
    origin: "https://expenses.example.com",
    redirectUri: "https://expenses.example.com/auth/callback",
  },
  api: {
    name: "Expenses API",
    clientId: expensesAppId,
    appIdUri: `api://${expensesAppId}`,
    origin: "https://api.expenses.example.com",
    scope: "Expenses.ReadWrite",
    userRole: "Expenses.Approver",
    appRole: "Expenses.Export",
  },
  group: { name: "sg-expenses-approvers", id: "5b0d9e2a-7c41-4f3b-a6d8-1e9f0c2b7a35" },
  users: {
    mia: {
      key: "mia",
      name: "Mia Keller",
      upn: "mia.keller@example.com",
      oid: "3d7e1a9c-5b2f-4c8d-9e0a-6f4b2d8c1e73",
      // sub is pairwise: the same person has a different sub in every app.
      subForSpa: "kR7vQ2mXn9LpT4wZ8bYc1HdF6sJ0aEoU3iGqNtVyMe5",
      subForResource: "Wd3pL8sQz1XcV6nB0mK4yT9rF2hJ7gA5uE-oN_iYtCk",
      inGroup: true,
    },
    leo: {
      key: "leo",
      name: "Leo Brandt",
      upn: "leo.brandt@example.com",
      oid: "9a4c2e7f-1b8d-4d3a-8c6e-0f5b7a2d9e41",
      subForSpa: "Tq5nZ0wLr8VbX3mK7sYd2HcJ9pF1gA6eUoN4iQtBvMa",
      subForResource: "Ns2kR9vB4xLq7mT1zW8cH5dJ0pF3gY6eUoA-iQ_tBvE",
      inGroup: false,
    },
  },
};

// Microsoft-internal claims are opaque on purpose; fixed values keep the tokens stable.
export const OPAQUE = {
  aio: "AXQAi/8bAAAAqxsuB+R4D5rdpVlKwm/5T2Bt3mJ8aEXAMPLE0==",
  rh: "1.AXkAHm0sj3pLD06cPSpbfh9skMLnpcG0k2FPig5dLHufPhR5AA.",
  uti: "x9Gk2pQ7lEW4mN1sT8vR0A",
  sid: "007e3b21-5c4d-4e9a-b1f2-8d6c0a7e5f39",
};

// Parties as columns in the diagram. Order is fixed across flows so they stay recognisable.
// name: shown on the map; role: OAuth role (string or { en, de }); term: glossary id
// for the (i) popup next to the role.
export const PARTIES = {
  user: { name: "User", role: { en: "Resource owner", de: "Resource Owner" }, icon: "User", term: "resource-owner" },
  attacker: { name: { en: "Attacker", de: "Angreifer" }, role: { en: "Intercepted the code", de: "Hat den Code abgefangen" }, icon: "Skull" },
  phisher: { name: { en: "Attacker", de: "Angreifer" }, role: { en: "Started the flow", de: "Hat den Ablauf gestartet" }, icon: "Skull" },
  browser: { name: "Browser", role: "User agent", icon: "Globe", term: "user-agent" },
  spa: { name: "SPA", role: "Public client", icon: "Code", term: "spa" },
  bff: { name: "BFF", role: "Confidential client", icon: "Server", term: "bff" },
  daemon: { name: "Daemon", role: "Confidential client", icon: "Cog", term: "daemon" },
  cli: { name: "CLI", role: "Public client", icon: "Terminal", term: "cli" },
  phone: { name: { en: "Phone", de: "Handy" }, role: { en: "Second device", de: "Zweites Gerät" }, icon: "Smartphone" },
  runner: { name: "CI runner", role: "Workload", icon: "GitBranch", term: "workload" },
  gh: { name: "GitHub OIDC", role: { en: "External issuer", de: "Externer Aussteller" }, icon: "Fingerprint", term: "external-issuer" },
  entra: { name: "Entra ID", role: "Authorization server · IdP", icon: "KeyRound", term: "idp" },
  api: { name: "Expenses API", role: "Resource server", icon: "Database", term: "resource-server" },
  graph: { name: "Microsoft Graph", role: "Resource server", icon: "Network", term: "microsoft-graph" },
  arm: { name: "Azure Resource Manager", role: "Resource server", icon: "Server", term: "arm" },
};

export const nowSeconds = () => Math.floor(Date.now() / 1000);

// Entra picks a random access token lifetime between 60 and 90 minutes.
export const accessTokenLifetime = () => 3600 + Math.floor(Math.random() * 1800);
