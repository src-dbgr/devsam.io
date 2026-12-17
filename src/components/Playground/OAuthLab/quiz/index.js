// The quizzes of the lab: one per flow (same id as the flow) and one across all flows.
// Each quiz module is loaded only when its quiz section is shown, so the questions do
// not weigh on the first load of the lab.
export const QUIZ_IDS = [
  "auth-code-pkce",
  "refresh-token",
  "bff",
  "on-behalf-of",
  "client-credentials",
  "workload-federation",
  "device-code",
  "cross",
];

const LOADERS = {
  "auth-code-pkce": () => import("./data/auth-code-pkce"),
  "refresh-token": () => import("./data/refresh-token"),
  bff: () => import("./data/bff"),
  "on-behalf-of": () => import("./data/on-behalf-of"),
  "client-credentials": () => import("./data/client-credentials"),
  "workload-federation": () => import("./data/workload-federation"),
  "device-code": () => import("./data/device-code"),
  cross: () => import("./data/cross"),
};

export const loadQuiz = (id) => LOADERS[id]().then((m) => m.default);

// Questions per run: a flow quiz draws 10 of its 14, the cross-flow quiz 12 of 18.
export const runSize = (id) => (id === "cross" ? 12 : 10);
