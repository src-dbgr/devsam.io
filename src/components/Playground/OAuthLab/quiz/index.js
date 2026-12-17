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

// Learning objectives per quiz (L1…Ln), so the lab can count due topics without loading
// the quiz modules; a test keeps this in step with the data.
const OBJECTIVE_COUNT = {
  "auth-code-pkce": 6,
  "refresh-token": 5,
  bff: 5,
  "on-behalf-of": 5,
  "client-credentials": 4,
  "workload-federation": 5,
  "device-code": 5,
  cross: 8,
};
export const QUIZ_OBJECTIVES = Object.fromEntries(
  Object.entries(OBJECTIVE_COUNT).map(([id, n]) => [id, Array.from({ length: n }, (_, i) => `L${i + 1}`)])
);

// Questions per run: a flow quiz draws 10 of its 14, the cross-flow quiz 12 of 18.
export const runSize = (id) => (id === "cross" ? 12 : 10);
