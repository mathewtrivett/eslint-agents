import { describe, expect, it } from "vitest";

import { parseCommand } from "../src/args.js";

describe("parseCommand", () => {
  it("reads compare with one run a side, dropping the separator pnpm passes on", () => {
    expect(parseCommand(["compare", "--", "--a", "runs/a", "--b", "runs/b"])).toEqual({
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
    ).toEqual({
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
    ).toEqual({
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
});
