import { mkdir, stat, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

import { Commands, parseCommand, USAGE, type Command } from "./args.js";
import { countComments, type DirectoryCount } from "./count.js";
import {
  benchmarkEntries,
  compareTallies,
  DEFAULT_REPORT_OPTIONS,
  formatBenchmarkJson,
  formatCsv,
  formatMarkdown,
} from "./report.js";

const OUTPUT_FILES = { markdown: "report.md", csv: "report.csv" } as const;

const isDirectory = async (path: string): Promise<boolean> => {
  try {
    const stats = await stat(path);
    return stats.isDirectory();
  } catch {
    return false;
  }
};

const count = async (dir: string): Promise<DirectoryCount> => {
  const result = await countComments(resolve(dir));
  for (const file of result.unparsed) {
    process.stderr.write(`Not counted, could not parse ${file.filePath}: ${file.message}\n`);
  }
  return result;
};

const directoriesOf = (command: Command): string[] =>
  command.name === Commands.Count ? [command.dir] : [command.dirA, command.dirB];

const writeFiles = async (files: ReadonlyMap<string, string>): Promise<void> => {
  for (const [path, contents] of files) {
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, contents);
  }
  process.stderr.write(`Wrote ${[...files.keys()].join(" and ")}\n`);
};

const outputs = async (
  command: Command,
): Promise<{ stdout: string; files: Map<string, string> }> => {
  const options = { ...DEFAULT_REPORT_OPTIONS, charactersPerToken: command.charactersPerToken };
  if (command.name === Commands.Count) {
    const { tallies } = await count(command.dir);
    const json = formatBenchmarkJson(benchmarkEntries(tallies, options));
    return command.out === undefined
      ? { stdout: json, files: new Map() }
      : { stdout: "", files: new Map([[command.out, json]]) };
  }
  const [countA, countB] = await Promise.all([count(command.dirA), count(command.dirB)]);
  const rows = compareTallies(countA.tallies, countB.tallies, options);
  const markdown = formatMarkdown(rows, { a: command.dirA, b: command.dirB });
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
    process.stderr.write(`${parsed.error}\n${USAGE}\n`);
    return 2;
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
