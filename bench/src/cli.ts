import { mkdir, stat, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

import { Commands, parseCommand, type Command } from "./args.js";
import { CATEGORIES } from "./categories.js";
import { countComments } from "./count.js";
import {
  benchmarkEntries,
  compareRuns,
  DEFAULT_REPORT_OPTIONS,
  formatBenchmarkJson,
  formatCsv,
  formatMarkdown,
} from "./report.js";
import { addedComments, tallyComments, type CategorisedComment, type Tallies } from "./tally.js";

const OUTPUT_FILES = { markdown: "report.md", csv: "report.csv" } as const;

const isDirectory = async (path: string): Promise<boolean> => {
  try {
    const stats = await stat(path);
    return stats.isDirectory();
  } catch {
    return false;
  }
};

const commentsIn = async (dir: string): Promise<readonly CategorisedComment[]> => {
  const result = await countComments(resolve(dir));
  for (const file of result.unparsed) {
    process.stderr.write(`Not counted, could not parse ${file.filePath}: ${file.message}\n`);
  }
  return result.comments;
};

const tallier = async (
  baseline: string | undefined,
): Promise<(dir: string) => Promise<Tallies>> => {
  const baselineComments = baseline === undefined ? [] : await commentsIn(baseline);
  return async (dir) => {
    const comments = await commentsIn(dir);
    return tallyComments(addedComments(comments, baselineComments), CATEGORIES);
  };
};

const directoriesOf = (command: Command): string[] => [
  ...(command.name === Commands.Count ? [command.dir] : [...command.a, ...command.b]),
  ...(command.baseline === undefined ? [] : [command.baseline]),
];

const writeFiles = async (files: ReadonlyMap<string, string>): Promise<void> => {
  for (const [path, contents] of files) {
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, contents);
  }
  process.stderr.write(`Wrote ${[...files.keys()].join(" and ")}\n`);
};

interface CommandOutputs {
  stdout: string;
  files: Map<string, string>;
}

const outputs = async (command: Command): Promise<CommandOutputs> => {
  const options = { ...DEFAULT_REPORT_OPTIONS, charactersPerToken: command.charactersPerToken };
  const tally = await tallier(command.baseline);
  if (command.name === Commands.Count) {
    const tallies = await tally(command.dir);
    const json = formatBenchmarkJson(benchmarkEntries(tallies, options));
    return command.out === undefined
      ? { stdout: json, files: new Map() }
      : { stdout: "", files: new Map([[command.out, json]]) };
  }
  const [talliesA, talliesB] = await Promise.all([
    Promise.all(command.a.map(tally)),
    Promise.all(command.b.map(tally)),
  ]);
  const rows = compareRuns(talliesA, talliesB, options);
  const markdown = formatMarkdown(rows, {
    a: command.a,
    b: command.b,
    baseline: command.baseline,
  });
  const csv = formatCsv(rows);
  return command.out === undefined
    ? { stdout: `${markdown}\n\`\`\`csv\n${csv}\`\`\`\n`, files: new Map() }
    : {
        stdout: "",
        files: new Map([
          [join(command.out, OUTPUT_FILES.markdown), markdown],
          [join(command.out, OUTPUT_FILES.csv), csv],
        ]),
      };
};

async function main(argv: readonly string[]): Promise<number> {
  const parsed = parseCommand(argv);
  if (!parsed.ok) {
    (parsed.exitCode === 0 ? process.stdout : process.stderr).write(parsed.output);
    return parsed.exitCode === 0 ? 0 : 2;
  }
  for (const dir of directoriesOf(parsed.command)) {
    const exists = await isDirectory(resolve(dir));
    if (!exists) {
      process.stderr.write(`Not a directory: ${dir}\n`);
      return 2;
    }
  }
  const { stdout, files } = await outputs(parsed.command);
  process.stdout.write(stdout);
  if (files.size > 0) await writeFiles(files);
  return 0;
}

process.exitCode = await main(process.argv.slice(2));
