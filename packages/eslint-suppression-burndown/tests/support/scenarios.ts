import { type Counts, createRepository, type GitRepository } from "./git-repository.js";

export type Step =
  | { kind: "commit"; date: string; counts: Counts; file?: string }
  | { kind: "branch"; name: string }
  | { kind: "switch"; name: string }
  | { kind: "tag"; name: string };

export interface Scenario {
  description: string;
  steps: readonly Step[];
}

const commit = (date: string, counts: Counts, file?: string): Step => ({
  kind: "commit",
  date,
  counts,
  ...(file === undefined ? {} : { file }),
});

const threeMonths: Scenario = {
  description: "three commits on main, a month apart, each fixing some violations",
  steps: [
    commit("2026-09-01T10:00:00Z", {
      "src/checkout/pay.ts": { "no-console": 4, "no-var": 6 },
      "src/cart.ts": { "no-var": 10 },
    }),
    commit("2026-10-01T10:00:00Z", {
      "src/checkout/pay.ts": { "no-console": 2, "no-var": 6 },
      "src/cart.ts": { "no-var": 5 },
    }),
    commit("2026-11-01T10:00:00Z", {
      "src/checkout/pay.ts": { "no-var": 3 },
      "src/cart.ts": { "no-var": 5 },
    }),
  ],
};

const branched: Scenario = {
  description:
    "threeMonths with v1 tagged on its second commit, then a branch that fixes cart while main fixes checkout",
  steps: [
    ...threeMonths.steps.slice(0, 2),
    { kind: "tag", name: "v1" },
    ...threeMonths.steps.slice(2),
    { kind: "branch", name: "fix-cart" },
    commit("2026-11-10T10:00:00Z", {
      "src/checkout/pay.ts": { "no-var": 3 },
      "src/cart.ts": { "no-var": 1 },
    }),
    { kind: "switch", name: "main" },
    commit("2026-11-11T10:00:00Z", {
      "src/checkout/pay.ts": { "no-var": 1 },
      "src/cart.ts": { "no-var": 5 },
    }),
    { kind: "switch", name: "fix-cart" },
  ],
};

const ruleAdoption: Scenario = {
  description: "threeMonths, then a new rule adopted with its existing violations suppressed",
  steps: [
    ...threeMonths.steps,
    commit("2026-11-15T10:00:00Z", {
      "src/checkout/pay.ts": { "no-var": 3, eqeqeq: 2 },
      "src/cart.ts": { "no-var": 5, eqeqeq: 4 },
    }),
    commit("2026-11-30T10:00:00Z", {
      "src/checkout/pay.ts": { "no-var": 3 },
      "src/cart.ts": { "no-var": 5, eqeqeq: 1 },
    }),
  ],
};

const webSuppressions = "packages/web/eslint-suppressions.json";

const monorepo: Scenario = {
  description: "a package that runs ESLint itself, with its own suppressions file",
  steps: [
    commit("2026-10-01T10:00:00Z", { "src/page.ts": { "no-var": 6 } }, webSuppressions),
    commit("2026-11-01T10:00:00Z", { "src/page.ts": { "no-var": 2 } }, webSuppressions),
  ],
};

export const scenarios = { threeMonths, branched, ruleAdoption, monorepo } as const;

export function buildScenario(scenario: Scenario): GitRepository {
  const repository = createRepository();
  for (const step of scenario.steps) {
    if (step.kind === "commit") repository.commit(step.date, step.counts, step.file);
    if (step.kind === "branch") repository.git("switch", "-q", "-c", step.name);
    if (step.kind === "switch") repository.git("switch", "-q", step.name);
    if (step.kind === "tag") repository.git("tag", step.name);
  }
  return repository;
}
