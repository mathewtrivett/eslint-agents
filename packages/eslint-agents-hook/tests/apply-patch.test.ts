import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { patchedFilePaths } from "../src/harnesses/apply-patch.js";
import { isRecord } from "../src/json.js";

const patch = (...lines: readonly string[]) =>
  ["*** Begin Patch", ...lines, "*** End Patch"].join("\n");

describe("patchedFilePaths", () => {
  it("reads the files a recorded Codex patch updated and added", async () => {
    const text = await readFile(
      join(import.meta.dirname, "fixtures/codex-post-tool-use.json"),
      "utf8",
    );
    const event: unknown = JSON.parse(text);
    const toolInput = isRecord(event) ? event.tool_input : undefined;
    const command = isRecord(toolInput) ? toolInput.command : undefined;

    expect(command).toBeTypeOf("string");
    expect(patchedFilePaths(String(command))).toStrictEqual(["src/shapes.ts", "src/circle.ts"]);
  });

  it.each([
    ["a deleted file", patch("*** Delete File: src/old.ts"), []],
    [
      "a moved file at its new path",
      patch("*** Update File: src/old.ts", "*** Move to: src/new.ts", "@@", "-a", "+b"),
      ["src/new.ts"],
    ],
    [
      "a file once when the patch names it twice",
      patch("*** Update File: src/a.ts", "@@", "+a", "*** Update File: src/a.ts", "@@", "+b"),
      ["src/a.ts"],
    ],
    ["a header with Windows line endings", "*** Add File: src/a.ts\r\n+a\r\n", ["src/a.ts"]],
    [
      "a line that only looks like a header inside added code",
      patch("*** Add File: src/a.ts", "+*** Add File: src/b.ts"),
      ["src/a.ts"],
    ],
  ])("reads %s", (_, text, expected) => {
    expect(patchedFilePaths(text)).toStrictEqual(expected);
  });
});
