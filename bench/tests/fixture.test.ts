import { join } from "node:path";

import { TSESLint } from "@typescript-eslint/utils";
import { describe, expect, it } from "vitest";

const FIXTURE = join(import.meta.dirname, "..", "fixtures", "shop");

describe("the shop fixture", () => {
  it("passes its own lint config", async () => {
    const eslint = new TSESLint.ESLint({ cwd: FIXTURE });
    const results = await eslint.lintFiles(["."]);
    const problems = results.flatMap((result) =>
      result.messages.map((message) => `${result.filePath}:${message.line} ${message.message}`),
    );
    expect(results.length).toBeGreaterThan(0);
    expect(problems).toEqual([]);
  });
});
