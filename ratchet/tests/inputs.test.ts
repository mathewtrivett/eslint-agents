import { describe, expect, it } from "vitest";
import { readInputs } from "../src/inputs.js";

const environment = {
  INPUT_RULES: "agent-comments/\nno-console",
  INPUT_SUPPRESSIONS_LOCATION: "config/suppressions.json",
  INPUT_MODE: "warn",
  INPUT_COMMENT: "false",
  INPUT_AUTO_PRUNE: "True",
  INPUT_PRUNE_BRANCH: "prune",
  INPUT_GITHUB_TOKEN: "token",
};

describe("readInputs", () => {
  it("reads a missing rules input as every rule", () => {
    expect(readInputs({ ...environment, INPUT_RULES: undefined }).rules).toEqual([]);
  });

  it("reads every input", () => {
    expect(readInputs(environment)).toEqual({
      rules: ["agent-comments/", "no-console"],
      suppressionsLocation: "config/suppressions.json",
      mode: "warn",
      comment: false,
      autoPrune: true,
      pruneBranch: "prune",
      githubToken: "token",
    });
  });

  it.each([
    [{ INPUT_MODE: "error" }, 'Input "mode" must be one of: fail, warn.'],
    [{ INPUT_COMMENT: "yes" }, 'Input "comment" must be true or false.'],
    [{ INPUT_PRUNE_BRANCH: " " }, 'Input "prune-branch" is required.'],
  ])("rejects %o", (override, message) => {
    expect(() => readInputs({ ...environment, ...override })).toThrow(message);
  });
});
