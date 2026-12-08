import { afterEach, describe, expect, it } from "vitest";

import { main } from "../src/cli.js";
import type { BenchmarkEntry } from "../src/report.js";
import {
  createRepository,
  removeRepositories,
  type GitRepository,
} from "./support/git-repository.js";
import { buildScenario, scenarios } from "./support/scenarios.js";

const NOW = new Date("2026-12-05T12:00:00Z");

const run = (repository: GitRepository, ...argv: string[]) =>
  main(argv, { history: repository.history(), now: () => NOW });

afterEach(removeRepositories);

const threeMonths = () => buildScenario(scenarios.threeMonths);

describe("--format benchmark", () => {
  it("needs the whole history for github-action-benchmark", () => {
    const origin = threeMonths();
    const clone = createRepository();
    clone.git("fetch", "-q", "--depth=1", `file://${origin.root}`, "main");
    clone.git("checkout", "-q", "FETCH_HEAD");
    const outcome = run(clone, "--format", "benchmark");
    expect(outcome.exitCode).toBe(1);
    expect(outcome.stderr).toMatch(/fetch-depth: 0/);
  });

  const benchmark = (repository: GitRepository, ...argv: string[]) =>
    Object.fromEntries(
      (
        JSON.parse(run(repository, "--format", "benchmark", ...argv).stdout) as BenchmarkEntry[]
      ).map((entry) => [entry.name, entry.value]),
    );

  it("writes 0 for github-action-benchmark for a rule the latest change finished", () => {
    expect(benchmark(threeMonths())).toStrictEqual({
      "suppressions/no-console": 0,
      "suppressions/no-var": 8,
      "total/suppressions": 8,
    });
  });

  it("stops writing a finished rule once the file changes again", () => {
    const repository = threeMonths();
    repository.commit("2026-11-20T10:00:00Z", {
      "src/checkout/pay.ts": { "no-var": 1 },
      "src/cart.ts": { "no-var": 5 },
    });
    expect(benchmark(repository)).toStrictEqual({
      "suppressions/no-var": 6,
      "total/suppressions": 6,
    });
  });

  it("writes 0 for every rule when the latest change finishes them all", () => {
    const repository = threeMonths();
    repository.commit("2026-11-20T10:00:00Z", {});
    expect(benchmark(repository)).toStrictEqual({
      "suppressions/no-var": 0,
      "total/suppressions": 0,
    });
  });

  it("writes only the new rule when one is adopted after everything was finished", () => {
    const repository = threeMonths();
    repository.commit("2026-11-20T10:00:00Z", {});
    repository.commit("2026-12-01T10:00:00Z", { "src/cart.ts": { eqeqeq: 3 } });
    expect(benchmark(repository)).toStrictEqual({
      "suppressions/eqeqeq": 3,
      "total/suppressions": 3,
    });
  });

  it("writes the count again for a finished rule that is suppressed again", () => {
    const repository = threeMonths();
    repository.commit("2026-11-20T10:00:00Z", {
      "src/checkout/pay.ts": { "no-var": 1, "no-console": 2 },
      "src/cart.ts": { "no-var": 5 },
    });
    expect(benchmark(repository)).toStrictEqual({
      "suppressions/no-console": 2,
      "suppressions/no-var": 6,
      "total/suppressions": 8,
    });
  });

  const finishedEarlier = () => {
    const repository = threeMonths();
    repository.commit("2026-11-20T10:00:00Z", {
      "src/checkout/pay.ts": { "no-var": 1 },
      "src/cart.ts": { "no-var": 5 },
    });
    return repository;
  };

  it("writes 0 for rules finished since a date with --from", () => {
    expect(benchmark(finishedEarlier(), "--from", "2026-09-15")).toStrictEqual({
      "suppressions/no-console": 0,
      "suppressions/no-var": 6,
      "total/suppressions": 6,
    });
  });

  it("writes 0 for rules finished since a commit with --from", () => {
    const repository = finishedEarlier();
    const first = repository.git("rev-list", "--max-parents=0", "HEAD");
    expect(benchmark(repository, "--from", first)).toStrictEqual({
      "suppressions/no-console": 0,
      "suppressions/no-var": 6,
      "total/suppressions": 6,
    });
  });

  it("leaves out rules finished before --from", () => {
    expect(benchmark(finishedEarlier(), "--from", "2026-11-10")).toStrictEqual({
      "suppressions/no-var": 6,
      "total/suppressions": 6,
    });
  });

  it("writes only the counts now when the file has one change", () => {
    const repository = createRepository();
    repository.commit("2026-11-01T10:00:00Z", { "src/cart.ts": { "no-var": 2 } });
    expect(benchmark(repository)).toStrictEqual({
      "suppressions/no-var": 2,
      "total/suppressions": 2,
    });
  });

  it("writes the counts now for github-action-benchmark with --format benchmark", () => {
    const outcome = run(threeMonths(), "--format", "benchmark", "--by", "file");
    expect(JSON.parse(outcome.stdout)).toStrictEqual([
      { name: "suppressions/src/cart.ts", unit: "suppressions", value: 5 },
      { name: "suppressions/src/checkout/pay.ts", unit: "suppressions", value: 3 },
      { name: "total/suppressions", unit: "suppressions", value: 8 },
    ]);
  });

  it("writes only the total with --total-only", () => {
    expect(benchmark(threeMonths(), "--total-only")).toStrictEqual({ "total/suppressions": 8 });
  });

  it("writes one entry per plugin with --by plugin", () => {
    expect(benchmark(threeMonths(), "--by", "plugin")).toStrictEqual({
      "suppressions/eslint": 8,
      "total/suppressions": 8,
    });
  });
});
