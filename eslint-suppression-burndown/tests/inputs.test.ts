import { describe, expect, it } from "vitest";
import { readInputs } from "../src/inputs.js";

const environment = {
  "INPUT_WORKING-DIRECTORY": "apps/web",
  INPUT_RULES: "agent-comments/\nno-console",
  "INPUT_SUPPRESSIONS-LOCATION": "config/suppressions.json",
  INPUT_UNPRUNED: "warn",
  INPUT_COMMENT: "false",
  "INPUT_AUTO-PRUNE": "True",
  "INPUT_PRUNE-BRANCH": "prune",
  "INPUT_GITHUB-TOKEN": "token",
};

describe("readInputs", () => {
  it("reads every input from INPUT_ variables, with hyphens kept", () => {
    expect(readInputs(environment)).toEqual({
      workingDirectory: "apps/web",
      rules: ["agent-comments/", "no-console"],
      suppressionsLocation: "config/suppressions.json",
      unpruned: "warn",
      comment: false,
      autoPrune: true,
      pruneBranch: "prune",
      githubToken: "token",
    });
  });

  it("reads a missing rules input as every rule", () => {
    expect(readInputs({ ...environment, INPUT_RULES: undefined }).rules).toEqual([]);
  });

  it.each([
    [{ INPUT_UNPRUNED: "error" }, 'Input "unpruned" must be one of: fail, warn.'],
    [{ INPUT_COMMENT: "yes" }, 'Input "comment" must be true or false.'],
    [{ "INPUT_PRUNE-BRANCH": " " }, 'Input "prune-branch" is required.'],
    [{ "INPUT_WORKING-DIRECTORY": undefined }, 'Input "working-directory" is required.'],
  ])("rejects %o", (override, message) => {
    expect(() => readInputs({ ...environment, ...override })).toThrow(message);
  });
});
