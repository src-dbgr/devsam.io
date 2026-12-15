// Content of the "Start here" chapter: roles, OAuth vs. OpenID Connect, token
// types, which flow for which situation, and the flows not to use any more.
// Texts are { en, de }; [[id]] marks glossary terms.

export const OVERVIEW = {
  title: { en: "Start here: OAuth in two minutes", de: "Hier starten: OAuth in zwei Minuten" },
  lead: {
    en: "Every flow below is a variation of one idea: an app gets a short-lived, signed token instead of a password, and an [[api|API]] trusts that token because it was signed by someone both trust.",
    de: "Jeder Ablauf unten ist eine Variante derselben Idee: Eine App erhält statt eines Passworts ein kurzlebiges, signiertes Token, und eine [[api|API]] vertraut diesem Token, weil es von jemandem signiert wurde, dem beide vertrauen.",
  },
  rolesTitle: { en: "Four roles", de: "Vier Rollen" },
  roles: [
    { icon: "User", term: "resource-owner", name: { en: "Resource owner", de: "Resource Owner" }, text: { en: "The person whose data it is. Here: Mia.", de: "Die Person, der die Daten gehören. Hier: Mia." } },
    { icon: "Code", term: "public-client", name: "Client", text: { en: "The app that wants access: a [[spa|SPA]], a [[backend|backend]], a job, a [[cli|CLI]].", de: "Die App, die Zugriff will: eine [[spa|SPA]], ein [[backend|Backend]], ein Job, ein [[cli|CLI]]." } },
    { icon: "KeyRound", term: "idp", name: { en: "Authorization server (IdP)", de: "Authorization Server (IdP)" }, text: { en: "Checks who is asking and issues tokens. Here: Entra ID.", de: "Prüft, wer fragt, und stellt Tokens aus. Hier: Entra ID." } },
    { icon: "Database", term: "resource-server", name: { en: "Resource server", de: "Resource Server" }, text: { en: "The [[api|API]] that holds the data and checks every token. Here: the Expenses API.", de: "Die [[api|API]] mit den Daten, die jedes Token prüft. Hier: die Expenses API." } },
  ],
  protocolsTitle: { en: "OAuth or OpenID Connect?", de: "OAuth oder OpenID Connect?" },
  protocols: {
    en: "[[oauth|OAuth 2.0]] answers \"may this app call that [[api|API]]?\" and hands out access tokens. [[oidc|OpenID Connect]] builds on it and also answers \"who signed in?\" with an ID token. \"Sign in with …\" buttons use both.",
    de: "[[oauth|OAuth 2.0]] beantwortet \"Darf diese App jene [[api|API]] aufrufen?\" und verteilt Access Tokens. [[oidc|OpenID Connect]] baut darauf auf und beantwortet zusätzlich \"Wer hat sich angemeldet?\" mit einem ID-Token. \"Anmelden mit …\"-Knöpfe nutzen beides.",
  },
  tokensTitle: { en: "Three kinds of token", de: "Drei Arten von Token" },
  tokens: [
    { term: "id-token", name: { en: "ID token", de: "ID-Token" }, text: { en: "Who signed in. For the app, never for an [[api|API]].", de: "Wer sich angemeldet hat. Für die App, nie für eine [[api|API]]." } },
    { term: "access-token", name: "Access token", text: { en: "The key card for one [[api|API]]. Short-lived (about an hour).", de: "Die Zutrittskarte für eine [[api|API]]. Kurzlebig (etwa eine Stunde)." } },
    { term: "refresh-token", name: "Refresh token", text: { en: "Gets new access tokens without asking the user again.", de: "Holt neue Access Tokens, ohne die Person erneut zu fragen." } },
  ],
  guideTitle: { en: "Which flow for which situation?", de: "Welcher Ablauf für welche Situation?" },
  guideHead: [{ en: "Situation", de: "Situation" }, { en: "Flow", de: "Ablauf" }],
  guide: [
    { situation: { en: "A person signs in to a browser app, mobile app or desktop app", de: "Eine Person meldet sich bei einer Browser-, Mobile- oder Desktop-App an" }, flow: "auth-code-pkce" },
    { situation: { en: "The app stays open longer than an access token lives", de: "Die App bleibt länger offen, als ein Access Token lebt" }, flow: "refresh-token" },
    { situation: { en: "A browser app handles sensitive data and has its own server", de: "Eine Browser-App verarbeitet heikle Daten und hat einen eigenen Server" }, flow: "bff" },
    { situation: { en: "An [[api|API]] has to call another API for the same person", de: "Eine [[api|API]] muss für dieselbe Person eine weitere API aufrufen" }, flow: "on-behalf-of" },
    { situation: { en: "A background job or service calls an [[api|API]], nobody signs in", de: "Ein Hintergrundjob oder Dienst ruft eine [[api|API]] auf, niemand meldet sich an" }, flow: "client-credentials" },
    { situation: { en: "A pipeline or cloud workload needs access without a stored secret", de: "Eine Pipeline oder ein Cloud-Workload braucht Zugriff ohne gespeichertes Secret" }, flow: "workload-federation" },
    { situation: { en: "A device without a usable browser: [[cli|CLI]] over [[ssh|SSH]], TV, [[iot|IoT]]", de: "Ein Gerät ohne brauchbaren Browser: [[cli|CLI]] über [[ssh|SSH]], TV, [[iot|IoT]]" }, flow: "device-code" },
  ],
  deprecatedTitle: { en: "Do not use any more", de: "Nicht mehr verwenden" },
  deprecated: [
    {
      name: "Implicit grant",
      text: {
        en: "The token came back directly in the [[url|URL]] after sign-in (response_type=token), without a code and without [[pkce|PKCE]]. URLs end up in browser history, logs and Referer headers, and there is no way to tell who receives the token. Use Authorization Code + PKCE instead.",
        de: "Das Token kam nach der Anmeldung direkt in der [[url|URL]] zurück (response_type=token), ohne Code und ohne [[pkce|PKCE]]. URLs landen im Verlauf, in Logs und in Referer-Headern, und niemand kann prüfen, wer das Token erhält. Stattdessen Authorization Code + PKCE verwenden.",
      },
    },
    {
      name: "Resource Owner Password Credentials (ROPC)",
      text: {
        en: "The app asks for the user's password itself and sends it to the identity provider. The app sees the password, [[mfa|MFA]] and single sign-on do not work, and users learn to type passwords into any form. [[rfc|RFC]] 9700 says it must not be used. Use Authorization Code + [[pkce|PKCE]] or, for devices, Device Code.",
        de: "Die App fragt das Passwort selbst ab und schickt es an den Identity Provider. Die App sieht das Passwort, [[mfa|MFA]] und Single Sign-on funktionieren nicht, und Benutzer gewöhnen sich daran, Passwörter in beliebige Formulare zu tippen. [[rfc|RFC]] 9700 sagt, er darf nicht verwendet werden. Stattdessen Authorization Code + [[pkce|PKCE]] oder, für Geräte, Device Code.",
      },
    },
  ],
  deprecatedSource: { en: "Source: [[rfc|RFC]] 9700 (OAuth 2.0 Security Best Current Practice, 2025); OAuth 2.1 drops both.", de: "Quelle: [[rfc|RFC]] 9700 (OAuth 2.0 Security Best Current Practice, 2025); OAuth 2.1 streicht beide." },
};
