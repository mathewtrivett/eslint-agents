import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

import { createRepository, type GitRepository } from "./git-repository.js";

const require = createRequire(import.meta.url);

const eslintBin = join(dirname(require.resolve("eslint/package.json")), "bin", "eslint.js");

const pluginUrl = pathToFileURL(require.resolve("eslint-plugin-agent-comments")).href;

const config = (rules: readonly string[]): string =>
  [
    `import agentComments from ${JSON.stringify(pluginUrl)};`,
    "",
    "export default [",
    "  {",
    '    files: ["**/*.js"],',
    '    plugins: { "agent-comments": agentComments },',
    `    rules: { ${rules.map((rule) => `${JSON.stringify(rule)}: "error"`).join(", ")} },`,
    "  },",
    "];",
    "",
  ].join("\n");

const RULES = [
  "no-console",
  "eqeqeq",
  "prefer-const",
  "agent-comments/no-statement-comments",
] as const;

const SOURCES = {
  "src/checkout/cart.js": `export function total(items) {
  let sum = 0;
  let tax = 0.2;
  for (const item of items) {
    // add the price
    sum += item.price;
  }
  console.log("total", sum);
  if (items.length == 0) return 0;
  return sum * (1 + tax);
}

export function discount(code) {
  let rate = 0;
  // check the code
  if (code == "SAVE10") rate = 0.1;
  console.log("discount", rate);
  return rate;
}
`,
  "src/checkout/payment.js": `export function charge(amount, card) {
  let ok = true;
  // log the charge
  console.log("charging", amount, card);
  if (amount == null) ok = false;
  return ok;
}
`,
  "src/search/query.js": `export function search(term, limit) {
  let results = [];
  // trim the term
  const cleaned = String(term).trim();
  console.log("search", cleaned);
  if (limit == undefined) return results;
  console.warn("limit", limit);
  return results.slice(0, limit.max);
}
`,
};

interface Edit {
  file: string;
  pattern: RegExp;
  replacement: string;
}

type Step =
  | {
      kind: "change";
      date: string;
      message: string;
      edits: readonly Edit[];
      eslint: readonly (readonly string[])[];
    }
  | { kind: "git"; args: readonly string[] };

const removeLines = (file: string, text: string): Edit => ({
  file,
  pattern: new RegExp(`^.*${text}.*\\n`, "gm"),
  replacement: "",
});

const replace = (file: string, from: string, to: string): Edit => ({
  file,
  pattern: new RegExp(from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g"),
  replacement: to,
});

const PRUNE = [["--prune-suppressions"]] as const;

const STEPS: readonly Step[] = [
  {
    kind: "change",
    date: "2026-09-01T10:00:00Z",
    message: "Adopt ESLint, suppress existing violations",
    edits: [],
    eslint: [["--suppress-all"]],
  },
  {
    kind: "change",
    date: "2026-09-15T10:00:00Z",
    message: "Remove console calls from cart",
    edits: [removeLines("src/checkout/cart.js", "console\\.")],
    eslint: PRUNE,
  },
  {
    kind: "change",
    date: "2026-10-01T10:00:00Z",
    message: "Use strict equality",
    edits: Object.keys(SOURCES).map((file) => replace(file, " == ", " === ")),
    eslint: PRUNE,
  },
  { kind: "git", args: ["tag", "v1"] },
  {
    kind: "change",
    date: "2026-10-20T10:00:00Z",
    message: "Use const",
    edits: [
      replace("src/checkout/cart.js", "let tax", "const tax"),
      replace("src/search/query.js", "let results", "const results"),
    ],
    eslint: PRUNE,
  },
  {
    kind: "change",
    date: "2026-11-10T10:00:00Z",
    message: "Adopt curly, suppress its existing violations",
    edits: [
      replace("eslint.config.js", '"eqeqeq": "error"', '"eqeqeq": "error", "curly": "error"'),
    ],
    eslint: [["--suppress-rule", "curly"]],
  },
  {
    kind: "change",
    date: "2026-11-20T10:00:00Z",
    message: "Remove statement comments from checkout",
    edits: [
      removeLines("src/checkout/cart.js", "// "),
      removeLines("src/checkout/payment.js", "// "),
    ],
    eslint: PRUNE,
  },
  { kind: "git", args: ["switch", "-q", "-c", "search-cleanup"] },
  {
    kind: "change",
    date: "2026-12-03T10:00:00Z",
    message: "Remove console calls from search",
    edits: [
      removeLines("src/search/query.js", "console\\."),
      replace(
        "src/search/query.js",
        "const cleaned = String(term).trim();",
        'const cleaned = String(term).trim();\n  if (cleaned === "") return results;',
      ),
    ],
    eslint: [["--suppress-rule", "curly", "--pass-on-unpruned-suppressions"], ...PRUNE],
  },
  { kind: "git", args: ["switch", "-q", "main"] },
  {
    kind: "change",
    date: "2026-12-04T10:00:00Z",
    message: "Log payments through the logger",
    edits: [replace("src/checkout/payment.js", "console.log", "logger.info")],
    eslint: PRUNE,
  },
];

function eslint(root: string, flags: readonly string[]): void {
  const result = spawnSync(process.execPath, [eslintBin, ".", ...flags], {
    cwd: root,
    encoding: "utf8",
  });
  if (result.status !== 0) {
    throw new Error(
      `eslint ${flags.join(" ")} exited ${result.status}:\n${result.stdout}${result.stderr}`,
    );
  }
}

function applyEdit(root: string, edit: Edit): void {
  const path = join(root, edit.file);
  const before = readFileSync(path, "utf8");
  const after = before.replace(edit.pattern, edit.replacement);
  if (after === before) throw new Error(`${edit.file}: ${edit.pattern} changed nothing.`);
  writeFileSync(path, after);
}

export function createEslintProject(): GitRepository {
  const repository = createRepository();
  const { root } = repository;
  writeFileSync(join(root, "eslint.config.js"), config(RULES));
  for (const [file, source] of Object.entries(SOURCES)) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), source);
  }
  for (const step of STEPS) {
    if (step.kind === "git") {
      repository.git(...step.args);
      continue;
    }
    for (const edit of step.edits) applyEdit(root, edit);
    for (const flags of step.eslint) eslint(root, flags);
    eslint(root, []);
    repository.commitAll(step.date, step.message);
  }
  return repository;
}
