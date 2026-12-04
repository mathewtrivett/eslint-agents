import { describe, expect, it } from "vitest";

import { parseCommand } from "../src/args.js";

describe("parseCommand", () => {
  it("reads compare with two directories, dropping the separator pnpm passes on", () => {
    expect(parseCommand(["compare", "--", "runs/a", "runs/b"])).toEqual({
      ok: true,
      command: {
        name: "compare",
        dirA: "runs/a",
        dirB: "runs/b",
        out: undefined,
        charactersPerToken: 4,
      },
    });
  });

  it("reads the output directory and characters per token", () => {
    expect(
      parseCommand(["compare", "runs/a", "runs/b", "--out", "reports", "--chars-per-token", "3.5"]),
    ).toEqual({
      ok: true,
      command: {
        name: "compare",
        dirA: "runs/a",
        dirB: "runs/b",
        out: "reports",
        charactersPerToken: 3.5,
      },
    });
  });

  it("reads count with one directory and an output file", () => {
    expect(parseCommand(["count", "--", "runs/a", "--out", "bench.json"])).toEqual({
      ok: true,
      command: { name: "count", dir: "runs/a", out: "bench.json", charactersPerToken: 4 },
    });
  });

  it.each([
    [[]],
    [["runs/a", "runs/b"]],
    [["compare", "runs/a"]],
    [["compare", "runs/a", "runs/b", "runs/c"]],
    [["compare", "runs/a", "runs/b", "--chars-per-token", "0"]],
    [["compare", "runs/a", "runs/b", "--chars-per-token", "many"]],
    [["compare", "runs/a", "runs/b", "--unknown"]],
    [["count"]],
    [["count", "runs/a", "runs/b"]],
  ])("rejects %j", (argv) => {
    expect(parseCommand(argv)).toMatchObject({ ok: false });
  });
});
