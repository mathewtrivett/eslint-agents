import { mkdir, stat, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

import { parseReportArgs, USAGE } from "./args.js";
import { countComments, type DirectoryCount } from "./count.js";
import { compareTallies, DEFAULT_REPORT_OPTIONS, formatCsv, formatMarkdown } from "./report.js";

const OUTPUT_FILES = { markdown: "report.md", csv: "report.csv" } as const;

const isDirectory = async (path: string): Promise<boolean> => {
  try {
    const stats = await stat(path);
    return stats.isDirectory();
  } catch {
    return false;
  }
};

const warnUnparsed = (count: DirectoryCount): void => {
  for (const file of count.unparsed) {
    process.stderr.write(`Not counted, could not parse ${file.filePath}: ${file.message}\n`);
  }
};

async function main(argv: readonly string[]): Promise<number> {
  const parsed = parseReportArgs(argv);
  if (!parsed.ok) {
    process.stderr.write(`${parsed.error}\n${USAGE}\n`);
    return 2;
  }
  const { dirA, dirB, out, charactersPerToken } = parsed.args;
  for (const dir of [dirA, dirB]) {
    const exists = await isDirectory(resolve(dir));
    if (!exists) {
      process.stderr.write(`Not a directory: ${dir}\n`);
      return 2;
    }
  }
  const [countA, countB] = await Promise.all([
    countComments(resolve(dirA)),
    countComments(resolve(dirB)),
  ]);
  warnUnparsed(countA);
  warnUnparsed(countB);
  const rows = compareTallies(countA.tallies, countB.tallies, {
    ...DEFAULT_REPORT_OPTIONS,
    charactersPerToken,
  });
  const markdown = formatMarkdown(rows, { a: dirA, b: dirB });
  const csv = formatCsv(rows);
  if (out === undefined) {
    process.stdout.write(`${markdown}\n\`\`\`csv\n${csv}\`\`\`\n`);
    return 0;
  }
  const markdownPath = join(out, OUTPUT_FILES.markdown);
  const csvPath = join(out, OUTPUT_FILES.csv);
  await mkdir(out, { recursive: true });
  await writeFile(markdownPath, markdown);
  await writeFile(csvPath, csv);
  process.stdout.write(`Wrote ${markdownPath} and ${csvPath}\n`);
  return 0;
}

process.exitCode = await main(process.argv.slice(2));
