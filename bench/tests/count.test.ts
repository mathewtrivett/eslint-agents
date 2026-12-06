import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { CATEGORIES } from "../src/categories.js";
import { countComments } from "../src/count.js";
import { compareRuns } from "../src/report.js";
import { addedComments, tallyComments, type Tallies } from "../src/tally.js";

const temporaryDirectories: string[] = [];

const project = async (files: Record<string, string>): Promise<string> => {
  const root = await mkdtemp(join(tmpdir(), "bench-count-"));
  temporaryDirectories.push(root);
  for (const [path, contents] of Object.entries(files)) {
    await mkdir(dirname(join(root, path)), { recursive: true });
    await writeFile(join(root, path), contents);
  }
  return root;
};

const talliesOf = async (root: string): Promise<Tallies> => {
  const { comments } = await countComments(root);
  return tallyComments(comments, CATEGORIES);
};

const commentCount = (tallies: Tallies): number =>
  [...tallies.values()].reduce((sum, tally) => sum + tally.comments, 0);

afterEach(async () => {
  const directories = temporaryDirectories.splice(0);
  await Promise.all(directories.map((path) => rm(path, { recursive: true, force: true })));
});

const source = [
  "// The cart module.",
  "import { a } from './a.js';",
  "",
  "/**",
  " * Adds.",
  " */",
  "export function add(x: number): number {",
  "  // narrate",
  "  return x + a; // trailing",
  "}",
  "",
  "export interface Line {",
  "  /** Count. */",
  "  quantity: number;",
  "}",
  "",
  "// eslint-disable-next-line no-console",
  "console.log(add(1));",
].join("\n");

describe("countComments", () => {
  it("counts each comment once, by the category of the rule that reports it", async () => {
    const root = await project({ "src/cart.ts": source });
    const { comments, unparsed } = await countComments(root);
    const tallies = tallyComments(comments, CATEGORIES);
    expect(unparsed).toStrictEqual([]);
    expect(Object.fromEntries(tallies)).toMatchObject({
      "file-header": { comments: 1, lines: 1, characters: 19 },
      function: { comments: 1, lines: 3, characters: 16 },
      statement: { comments: 1, lines: 1, characters: 10 },
      trailing: { comments: 1, lines: 1, characters: 11 },
      "type-member": { comments: 1, lines: 1, characters: 13 },
      type: { comments: 0, lines: 0, characters: 0 },
      variable: { comments: 0, lines: 0, characters: 0 },
    });
  });

  it("leaves out directives, and counts the comments they try to disable", async () => {
    const root = await project({
      "a.js": [
        "/* eslint-disable */",
        "// @ts-check",
        "export const a = 1; // kept",
        "// eslint-disable-next-line agent-comments/no-trailing-comments",
        "export const b = 2; // also kept",
      ].join("\n"),
    });
    const tallies = await talliesOf(root);
    expect(commentCount(tallies)).toBe(2);
    expect(tallies.get("trailing")?.comments).toBe(2);
  });

  it("counts JavaScript and TypeScript files and skips dist", async () => {
    const root = await project({
      "src/a.js": "export const a = 1; // one\n",
      "src/b.mts": "export const b = 1; // two\n",
      "dist/a.js": "export const a = 1; // built\n",
    });
    const tallies = await talliesOf(root);
    expect(tallies.get("trailing")).toStrictEqual({ comments: 2, lines: 2, characters: 12 });
  });

  it("reports files it cannot parse", async () => {
    const root = await project({ "broken.ts": "const = ;\n// lost\n" });
    const { comments, unparsed } = await countComments(root);
    expect(unparsed).toHaveLength(1);
    expect(unparsed[0]?.filePath).toBe(join(root, "broken.ts"));
    expect(comments).toStrictEqual([]);
  });

  it("leaves out a shebang", async () => {
    const root = await project({
      "bin.js": "#!/usr/bin/env node\n// header\nconsole.log(1);\n",
    });
    const tallies = await talliesOf(root);
    expect(commentCount(tallies)).toBe(1);
    expect(tallies.get("file-header")).toStrictEqual({ comments: 1, lines: 1, characters: 9 });
  });

  it("counts a block comment with CRLF line endings by its lines", async () => {
    const root = await project({
      "a.ts": "export const a = 1;\r\n/* one\r\n   two */\r\nexport const b = 2;\r\n",
    });
    const tallies = await talliesOf(root);
    expect(tallies.get("variable")).toStrictEqual({ comments: 1, lines: 2, characters: 16 });
  });
});

describe("comparing runs", () => {
  it("counts a file that exists only in B", async () => {
    const shared = "export const a = 1; // one\n";
    const dirA = await project({ "a.ts": shared });
    const dirB = await project({
      "a.ts": shared,
      "b.ts": "export function b(): void {\n  // narrate\n}\n",
    });
    const [talliesA, talliesB] = await Promise.all([talliesOf(dirA), talliesOf(dirB)]);
    const rows = compareRuns([talliesA], [talliesB]);
    const row = (category: string) => rows.find((each) => each.category === category);
    expect(row("trailing")).toMatchObject({
      a: { comments: { median: 1 } },
      b: { comments: { median: 1 } },
    });
    expect(row("statement")).toMatchObject({
      a: { comments: { median: 0 } },
      b: { comments: { median: 1 }, lines: { median: 1 } },
    });
    expect(row("total")).toMatchObject({
      a: { comments: { median: 1 } },
      b: { comments: { median: 2 } },
    });
  });

  it("counts only what a run added over the baseline", async () => {
    const baseline = await project({ "a.ts": "export const a = 1; // one\n" });
    const run = await project({
      "a.ts": "export const a = 1;\n",
      "b.ts": "export const b = 2; // one\nexport const c = 3; // two\n",
    });
    const [baselineCount, runCount] = await Promise.all([
      countComments(baseline),
      countComments(run),
    ]);
    const tallies = tallyComments(
      addedComments(runCount.comments, baselineCount.comments),
      CATEGORIES,
    );
    expect(tallies.get("trailing")).toStrictEqual({ comments: 1, lines: 1, characters: 6 });
  });
});
