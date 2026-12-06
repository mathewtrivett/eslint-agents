import { assert, describe, expect, it } from "vitest";

import { parseCommand } from "../src/args.js";

describe("parseCommand", () => {
  it("reads compare with one run a side, dropping the separator pnpm passes on", () => {
    expect(parseCommand(["compare", "--", "--a", "runs/a", "--b", "runs/b"])).toStrictEqual({
      ok: true,
      command: {
        name: "compare",
        a: ["runs/a"],
        b: ["runs/b"],
        baseline: undefined,
        out: undefined,
        charactersPerToken: 4,
      },
    });
  });

  it("reads several runs a side, a baseline, the output directory and characters per token", () => {
    expect(
      parseCommand([
        "compare",
        "--a",
        "runs/a1",
        "--a",
        "runs/a2",
        "--b",
        "runs/b1",
        "--baseline",
        "fixture",
        "--out",
        "reports",
        "--chars-per-token",
        "3.5",
      ]),
    ).toStrictEqual({
      ok: true,
      command: {
        name: "compare",
        a: ["runs/a1", "runs/a2"],
        b: ["runs/b1"],
        baseline: "fixture",
        out: "reports",
        charactersPerToken: 3.5,
      },
    });
  });

  it("reads count with one directory, a baseline and an output file", () => {
    expect(
      parseCommand(["count", "--", "runs/a", "--baseline", "fixture", "--out", "bench.json"]),
    ).toStrictEqual({
      ok: true,
      command: {
        name: "count",
        dir: "runs/a",
        baseline: "fixture",
        out: "bench.json",
        charactersPerToken: 4,
      },
    });
  });

  it.each([
    [[]],
    [["--a", "runs/a", "--b", "runs/b"]],
    [["compare", "runs/a", "runs/b"]],
    [["compare", "--a", "runs/a"]],
    [["compare", "--b", "runs/b"]],
    [["compare", "--a", "runs/a", "--b", "runs/b", "runs/c"]],
    [["compare", "--a", "runs/a", "--b", "runs/b", "--chars-per-token", "0"]],
    [["compare", "--a", "runs/a", "--b", "runs/b", "--chars-per-token", "many"]],
    [["compare", "--a", "runs/a", "--b", "runs/b", "--unknown"]],
    [["count"]],
    [["count", "runs/a", "runs/b"]],
    [["count", "runs/a", "--a", "runs/b"]],
  ])("rejects %j", (argv) => {
    expect(parseCommand(argv)).toMatchObject({ ok: false });
  });

  it.each([[["compare", "--help"]], [["count", "--help"]]])("gives the help for %j", (argv) => {
    const parsed = parseCommand(argv);
    expect(parsed).toMatchObject({ ok: false, exitCode: 0 });
    assert(!parsed.ok, "expected help, not a command");
    expect(parsed.output).toContain("--chars-per-token <n>");
  });

  it.each([
    [
      ["compare", "--a", "runs/a", "--b", "runs/b", "--chars-per-token", "0"],
      "--chars-per-token needs a positive number.",
    ],
    [["compare", "--a", "runs/a"], "required option '--b <dir>' not specified"],
    [["count", "runs/a", "--a", "runs/b"], "unknown option '--a'"],
    [["measure"], "unknown command 'measure'"],
  ])("says what is wrong with %j", (argv, message) => {
    const parsed = parseCommand(argv);
    assert(!parsed.ok, "expected an error");
    expect(parsed.exitCode).toBe(1);
    expect(parsed.output).toContain(message);
  });
});
