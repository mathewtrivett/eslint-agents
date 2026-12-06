import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { main } from "../src/cli.js";
import {
  createRepository,
  removeRepositories,
  type GitRepository,
} from "./support/git-repository.js";
import { buildScenario, scenarios } from "./support/scenarios.js";

const NOW = new Date("2026-12-05T12:00:00Z");

const run = (repository: GitRepository, ...argv: string[]) =>
  main(argv, { history: repository.history(), now: () => NOW });

const json = (repository: GitRepository, ...argv: string[]) => {
  const outcome = run(repository, ...argv, "--format", "json");
  expect(outcome.stderr).toBe("");
  return JSON.parse(outcome.stdout);
};

const rowsOf = (burndown: { comparison: { rows: { name: string; change: number }[] } }) =>
  Object.fromEntries(burndown.comparison.rows.map((row) => [row.name, row.change]));

afterEach(removeRepositories);

const threeMonths = () => buildScenario(scenarios.threeMonths);

const monorepo = () => buildScenario(scenarios.monorepo);

describe("the trend", () => {
  it("runs from the file's first commit to the working tree", () => {
    const burndown = json(threeMonths());
    expect(burndown.from.date).toBe("2026-09-01T10:00:00.000Z");
    expect(burndown.to).toBe(NOW.toISOString());
    expect(burndown.comparison.total).toEqual({ before: 20, after: 8, change: -12 });
    expect(rowsOf(burndown)).toEqual({ "no-var": -8, "no-console": -4 });
  });

  it("gives the trend line as the commits that changed the file, then now", () => {
    const { series } = json(threeMonths());
    expect(series.map(({ date, total }: { date: string; total: number }) => [date, total])).toEqual(
      [
        ["2026-09-01T10:00:00.000Z", 20],
        ["2026-10-01T10:00:00.000Z", 13],
        ["2026-11-01T10:00:00.000Z", 8],
        [NOW.toISOString(), 8],
      ],
    );
    expect(
      series
        .slice(0, -1)
        .every((point: { commit?: string }) => /^[0-9a-f]{40}$/.test(point.commit ?? "")),
    ).toBe(true);
    expect(series.at(-1).commit).toBeUndefined();
  });

  it("starts at a --from date, from the last change before it", () => {
    const burndown = json(threeMonths(), "--from", "2026-10-15");
    expect(burndown.from).toEqual({ date: "2026-10-15T00:00:00.000Z" });
    expect(burndown.comparison.total).toEqual({ before: 13, after: 8, change: -5 });
    expect(burndown.series.map((point: { total: number }) => point.total)).toEqual([13, 8, 8]);
  });

  it("counts uncommitted changes as now", () => {
    const repository = threeMonths();
    repository.writeWorking({ "src/cart.ts": { "no-var": 1 } });
    expect(json(repository).comparison.total.after).toBe(1);
  });

  it("counts only the files that match --files, by file with --by file", () => {
    const burndown = json(threeMonths(), "--files", "src/checkout/**", "--by", "file");
    expect(burndown.comparison.rows).toEqual([
      { name: "src/checkout/pay.ts", before: 10, after: 3, change: -7 },
    ]);
  });

  it("counts only the rules named with --rules", () => {
    const burndown = json(threeMonths(), "--rules", "no-console");
    expect(burndown.comparison.total).toEqual({ before: 4, after: 0, change: -4 });
  });

  it("reads the file at --suppressions-location", () => {
    const repository = createRepository();
    repository.commit("2026-11-01T10:00:00Z", { "a.ts": { "no-var": 2 } }, "web/suppressions.json");
    const burndown = json(repository, "--suppressions-location", "web/suppressions.json");
    expect(burndown.comparison.total.after).toBe(2);
  });

  it("reads --suppressions-location as an absolute path", () => {
    const repository = monorepo();
    const location = join(repository.root, "packages/web/eslint-suppressions.json");
    const burndown = json(repository, "--suppressions-location", location);
    expect(burndown.comparison.total).toEqual({ before: 6, after: 2, change: -4 });
  });

  it("reads the package's own file when run in a package of a monorepo", () => {
    const repository = monorepo();
    const outcome = main(["--format", "json", "--files", "src/**"], {
      history: repository.history("packages/web"),
      now: () => NOW,
    });
    expect(JSON.parse(outcome.stdout).comparison.total).toEqual({
      before: 6,
      after: 2,
      change: -4,
    });
  });

  it("reads --suppressions-location above the working directory", () => {
    const repository = monorepo();
    mkdirSync(join(repository.root, "packages/web/src"));
    const outcome = main(
      ["--format", "json", "--suppressions-location", "../eslint-suppressions.json"],
      {
        history: repository.history("packages/web/src"),
        now: () => NOW,
      },
    );
    expect(JSON.parse(outcome.stdout).comparison.total).toEqual({
      before: 6,
      after: 2,
      change: -4,
    });
  });

  it("reports nothing to count when there is no suppressions file", () => {
    const repository = createRepository();
    repository.commit("2026-11-01T10:00:00Z", {}, "other.json");
    const burndown = json(repository);
    expect(burndown.comparison).toEqual({ rows: [], total: { before: 0, after: 0, change: 0 } });
  });

  it("needs the whole history for github-action-benchmark", () => {
    const origin = threeMonths();
    const clone = createRepository();
    clone.git("fetch", "-q", "--depth=1", `file://${origin.root}`, "main");
    clone.git("checkout", "-q", "FETCH_HEAD");
    const outcome = run(clone, "--format", "benchmark");
    expect(outcome.exitCode).toBe(1);
    expect(outcome.stderr).toMatch(/fetch-depth: 0/);
  });

  const benchmark = (repository: GitRepository) =>
    Object.fromEntries(
      JSON.parse(run(repository, "--format", "benchmark").stdout).map(
        (entry: { name: string; value: number }) => [entry.name, entry.value],
      ),
    );

  it("writes 0 for github-action-benchmark for a rule the latest change finished", () => {
    expect(benchmark(threeMonths())).toEqual({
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
    expect(benchmark(repository)).toEqual({
      "suppressions/no-var": 6,
      "total/suppressions": 6,
    });
  });

  it("writes 0 for every rule when the latest change finishes them all", () => {
    const repository = threeMonths();
    repository.commit("2026-11-20T10:00:00Z", {});
    expect(benchmark(repository)).toEqual({
      "suppressions/no-var": 0,
      "total/suppressions": 0,
    });
  });

  it("writes only the new rule when one is adopted after everything was finished", () => {
    const repository = threeMonths();
    repository.commit("2026-11-20T10:00:00Z", {});
    repository.commit("2026-12-01T10:00:00Z", { "src/cart.ts": { eqeqeq: 3 } });
    expect(benchmark(repository)).toEqual({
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
    expect(benchmark(repository)).toEqual({
      "suppressions/no-console": 2,
      "suppressions/no-var": 6,
      "total/suppressions": 8,
    });
  });

  it("writes only the counts now when the file has one change", () => {
    const repository = createRepository();
    repository.commit("2026-11-01T10:00:00Z", { "src/cart.ts": { "no-var": 2 } });
    expect(benchmark(repository)).toEqual({
      "suppressions/no-var": 2,
      "total/suppressions": 2,
    });
  });

  it("writes the counts now for github-action-benchmark with --format benchmark", () => {
    const outcome = run(threeMonths(), "--format", "benchmark", "--by", "file");
    expect(JSON.parse(outcome.stdout)).toEqual([
      { name: "suppressions/src/cart.ts", unit: "suppressions", value: 5 },
      { name: "suppressions/src/checkout/pay.ts", unit: "suppressions", value: 3 },
      { name: "total/suppressions", unit: "suppressions", value: 8 },
    ]);
  });

  it("shows only the rows that changed with --changed", () => {
    const repository = threeMonths();
    repository.writeWorking({
      "src/checkout/pay.ts": { "no-console": 2, "no-var": 6 },
      "src/cart.ts": { "no-var": 1 },
    });
    const burndown = json(repository, "--from", "2026-10-15", "--changed");
    expect(rowsOf(burndown)).toEqual({ "no-var": -4 });
    expect(burndown.comparison.total).toEqual({ before: 13, after: 9, change: -4 });
  });

  it("sorts by the count now with --sort count", () => {
    const burndown = json(threeMonths(), "--sort", "count", "--by", "file");
    expect(burndown.comparison.rows.map((row: { name: string }) => row.name)).toEqual([
      "src/cart.ts",
      "src/checkout/pay.ts",
    ]);
  });

  it("writes markdown by default", () => {
    const outcome = run(threeMonths());
    expect(outcome.exitCode).toBe(0);
    expect(outcome.stdout).toContain("8 suppressed, down 12 (60%) since 2026-09-01.");
    expect(outcome.stdout).toContain("| `no-var` | 16 | 8 | -8 |");
  });
});

const branched = () => buildScenario(scenarios.branched);

describe("adopting a rule", () => {
  it("shows the new rule's suppressions going up, then down", () => {
    const burndown = json(buildScenario(scenarios.ruleAdoption), "--from", "2026-11-02");
    expect(rowsOf(burndown)).toEqual({ eqeqeq: 1, "no-var": 0 });
    expect(burndown.series.map((point: { total: number }) => point.total)).toEqual([8, 14, 9, 9]);
  });
});

describe("--from a revision", () => {
  it("compares a branch with its merge base, leaving out later changes on the base", () => {
    const burndown = json(branched(), "--from", "main");
    expect(burndown.from).toMatchObject({ date: "2026-11-01T10:00:00.000Z", revision: "main" });
    expect(burndown.comparison.total).toEqual({ before: 8, after: 4, change: -4 });
    expect(burndown.series.map((point: { total: number }) => point.total)).toEqual([8, 4, 4]);
  });

  it("compares with a tag or commit the branch contains", () => {
    const repository = branched();
    const byTag = json(repository, "--from", "v1");
    expect(byTag.from.date).toBe("2026-10-01T10:00:00.000Z");
    expect(byTag.comparison.total).toEqual({ before: 13, after: 4, change: -9 });
    const commit = repository.git("rev-parse", "v1").trim();
    expect(json(repository, "--from", commit).comparison.total).toEqual(byTag.comparison.total);
  });
});

describe("errors", () => {
  it.each([
    [["--from", "2026-13-45"], /looks like a date but is not one/],
    [["--by", "folder"], /Allowed choices are rule, file/],
    [["--sort", "name"], /Allowed choices are change, count/],
    [["--format", "csv"], /Allowed choices are markdown, json, benchmark/],
    [["--format", "benchmark", "--from", "2026-10-01"], /takes no --from or --changed/],
    [["--format", "benchmark", "--changed"], /takes no --from or --changed/],
    [["--unknown"], /unknown option/],
    [["extra"], /too many arguments/],
  ])("rejects %j", (argv, message) => {
    const outcome = run(threeMonths(), ...argv);
    expect(outcome.exitCode).toBe(1);
    expect(outcome.stderr).toMatch(message);
    expect(outcome.stderr).toMatch(/^eslint-suppression-burndown: /);
    expect(outcome.stderr).toContain("--help for the options");
  });

  it("fails on a shallow clone, which cuts the history short", () => {
    const origin = threeMonths();
    const clone = createRepository();
    clone.git("fetch", "-q", "--depth=1", `file://${origin.root}`, "main");
    clone.git("checkout", "-q", "FETCH_HEAD");
    const outcome = run(clone);
    expect(outcome.exitCode).toBe(1);
    expect(outcome.stderr).toMatch(/shallow/);
  });

  it("fails when --from has no merge base", () => {
    const outcome = run(threeMonths(), "--from", "no-such-branch");
    expect(outcome.exitCode).toBe(1);
    expect(outcome.stderr).toMatch(/No merge base of no-such-branch/);
  });

  it("names the suppressions file it cannot read", () => {
    const repository = threeMonths();
    writeFileSync(join(repository.root, "eslint-suppressions.json"), '{"a.ts": 1}');
    const outcome = run(repository);
    expect(outcome.exitCode).toBe(1);
    expect(outcome.stderr).toMatch(/eslint-suppressions\.json: "a\.ts" needs an object of rules/);
  });
});

describe("--help", () => {
  it("prints the usage", () => {
    const outcome = run(threeMonths(), "--help");
    expect(outcome).toMatchObject({ exitCode: 0, stderr: "" });
    expect(outcome.stdout).toContain("--files <glob>");
  });
});
