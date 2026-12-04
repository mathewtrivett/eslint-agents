import { parseArgs } from "node:util";

import { DEFAULT_REPORT_OPTIONS } from "./report.js";

export interface ReportArgs {
  dirA: string;
  dirB: string;
  out: string | undefined;
  charactersPerToken: number;
}

export type ParsedReportArgs = { ok: true; args: ReportArgs } | { ok: false; error: string };

export const USAGE =
  "Usage: pnpm bench:report -- <dirA> <dirB> [--out <dir>] [--chars-per-token <n>]";

const ARGUMENT_SEPARATOR = "--";

const OPTIONS = {
  out: { type: "string" },
  "chars-per-token": { type: "string" },
} as const;

const readArgs = (args: string[]) => {
  try {
    return parseArgs({ args, options: OPTIONS, allowPositionals: true });
  } catch (error) {
    return error instanceof Error ? error : new Error(String(error));
  }
};

export function parseReportArgs(argv: readonly string[]): ParsedReportArgs {
  const parsed = readArgs(argv[0] === ARGUMENT_SEPARATOR ? argv.slice(1) : [...argv]);
  if (parsed instanceof Error) return { ok: false, error: parsed.message };
  const { values, positionals } = parsed;
  const [dirA, dirB, ...extra] = positionals;
  if (dirA === undefined || dirB === undefined || extra.length > 0) {
    return { ok: false, error: "Give exactly two directories to compare." };
  }
  const charactersPerToken =
    values["chars-per-token"] === undefined
      ? DEFAULT_REPORT_OPTIONS.charactersPerToken
      : Number(values["chars-per-token"]);
  if (!Number.isFinite(charactersPerToken) || charactersPerToken <= 0) {
    return { ok: false, error: "--chars-per-token needs a positive number." };
  }
  return { ok: true, args: { dirA, dirB, out: values.out, charactersPerToken } };
}
