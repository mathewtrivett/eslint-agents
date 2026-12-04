import { describe, expect, it } from "vitest";

import { parseReportArgs } from "../src/args.js";

describe("parseReportArgs", () => {
  it("reads two directories, dropping the separator pnpm passes on", () => {
    expect(parseReportArgs(["--", "runs/a", "runs/b"])).toEqual({
      ok: true,
      args: { dirA: "runs/a", dirB: "runs/b", out: undefined, charactersPerToken: 4 },
    });
  });

  it("reads the output directory and characters per token", () => {
    expect(
      parseReportArgs(["runs/a", "runs/b", "--out", "reports", "--chars-per-token", "3.5"]),
    ).toEqual({
      ok: true,
      args: { dirA: "runs/a", dirB: "runs/b", out: "reports", charactersPerToken: 3.5 },
    });
  });

  it.each([
    [["runs/a"]],
    [["runs/a", "runs/b", "runs/c"]],
    [["runs/a", "runs/b", "--chars-per-token", "0"]],
    [["runs/a", "runs/b", "--chars-per-token", "many"]],
    [["runs/a", "runs/b", "--unknown"]],
  ])("rejects %j", (argv) => {
    expect(parseReportArgs(argv)).toMatchObject({ ok: false });
  });
});
