import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { main } from "../src/cli.js";
import { createRepository, removeRepositories, type GitRepository } from "./git-repository.js";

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

function threeMonths(): GitRepository {
  const repository = createRepository();
  repository.commit("2026-09-01T10:00:00Z", {
    "src/checkout/pay.ts": { "no-console": 4, "no-var": 6 },
    "src/cart.ts": { "no-var": 10 },
  });
  repository.commit("2026-10-01T10:00:00Z", {
    "src/checkout/pay.ts": { "no-console": 2, "no-var": 6 },
    "src/cart.ts": { "no-var": 5 },
  });
  repository.commit("2026-11-01T10:00:00Z", {
    "src/checkout/pay.ts": { "no-var": 3 },
    "src/cart.ts": { "no-var": 5 },
  });
  return repository;
}

function monorepo(): GitRepository {
  const repository = createRepository();
  const web = "packages/web/eslint-suppressions.json";
  repository.commit("2026-10-01T10:00:00Z", { "src/page.ts": { "no-var": 6 } }, web);
  repository.commit("2026-11-01T10:00:00Z", { "src/page.ts": { "no-var": 2 } }, web);
  return repository;
}

describe("the trend", () => {
  it("runs from the file's first commit to the working tree", () => {
    const burndown = json(threeMonths());
    expect(burndown.from).toBe("2026-09-01T10:00:00.000Z");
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

  it("starts at --since, from the last change before it", () => {
    const burndown = json(threeMonths(), "--since", "2026-10-15");
    expect(burndown.from).toBe("2026-10-15T00:00:00.000Z");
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

  it("writes the counts now for github-action-benchmark, even in a shallow clone", () => {
    const origin = threeMonths();
    const clone = createRepository();
    clone.git("fetch", "-q", "--depth=1", `file://${origin.root}`, "main");
    clone.git("checkout", "-q", "FETCH_HEAD");
    const outcome = run(clone, "--format", "benchmark");
    expect(outcome.exitCode).toBe(0);
    expect(JSON.parse(outcome.stdout).at(-1)).toEqual({
      name: "total/suppressions",
      unit: "suppressions",
      value: 8,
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

  it("writes markdown by default", () => {
    const outcome = run(threeMonths());
    expect(outcome.exitCode).toBe(0);
    expect(outcome.stdout).toContain("8 suppressed, down 12 (60%) since 2026-09-01.");
    expect(outcome.stdout).toContain("| `no-var` | 16 | 8 | -8 |");
  });
});

describe("a branch against --base", () => {
  it("compares the working tree with the merge base", () => {
    const repository = threeMonths();
    repository.git("switch", "-q", "-c", "fix-cart");
    repository.commit("2026-11-10T10:00:00Z", {
      "src/checkout/pay.ts": { "no-var": 3 },
      "src/cart.ts": { "no-var": 1 },
    });
    repository.git("switch", "-q", "main");
    repository.commit("2026-11-11T10:00:00Z", {
      "src/checkout/pay.ts": { "no-var": 1 },
      "src/cart.ts": { "no-var": 5 },
    });
    repository.git("switch", "-q", "fix-cart");
    const burndown = json(repository, "--base", "main");
    expect(burndown.kind).toBe("branch");
    expect(burndown.comparison.total).toEqual({ before: 8, after: 4, change: -4 });
  });
});

describe("errors", () => {
  it.each([
    [["--since", "2026-01-01", "--base", "main"], /not both/],
    [["--since", "last tuesday-ish"], /--since takes a date/],
    [["--by", "folder"], /--by takes rule or file/],
    [["--format", "csv"], /--format takes markdown, json or benchmark/],
    [["--format", "benchmark", "--since", "2026-10-01"], /takes no --since or --base/],
    [["--unknown"], /Unknown option/],
    [["extra"], /positional/],
  ])("rejects %j", (argv, message) => {
    const outcome = run(threeMonths(), ...argv);
    expect(outcome.exitCode).toBe(1);
    expect(outcome.stderr).toMatch(message);
    expect(outcome.stderr).toContain("Usage:");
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

  it("fails when --base has no merge base", () => {
    const outcome = run(threeMonths(), "--base", "no-such-branch");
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
