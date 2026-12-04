import { parseArgs } from "node:util";

import { DEFAULT_REPORT_OPTIONS } from "./report.js";

export const Commands = {
  Compare: "compare",
  Count: "count",
} as const;

export type Command =
  | {
      name: typeof Commands.Compare;
      dirA: string;
      dirB: string;
      out: string | undefined;
      charactersPerToken: number;
    }
  | {
      name: typeof Commands.Count;
      dir: string;
      out: string | undefined;
      charactersPerToken: number;
    };

export type ParsedCommand = { ok: true; command: Command } | { ok: false; error: string };

export const USAGE = [
  "Usage: pnpm bench:report -- <dirA> <dirB> [--out <dir>] [--chars-per-token <n>]",
  "       pnpm bench:count -- <dir> [--out <file>] [--chars-per-token <n>]",
].join("\n");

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

const withoutSeparator = (args: readonly string[]): string[] =>
  args[0] === ARGUMENT_SEPARATOR ? args.slice(1) : [...args];

export function parseCommand(argv: readonly string[]): ParsedCommand {
  const [name, ...rest] = argv;
  if (name !== Commands.Compare && name !== Commands.Count) {
    return { ok: false, error: `Give a command: ${Commands.Compare} or ${Commands.Count}.` };
  }
  const parsed = readArgs(withoutSeparator(rest));
  if (parsed instanceof Error) return { ok: false, error: parsed.message };
  const { values, positionals } = parsed;
  const charactersPerToken =
    values["chars-per-token"] === undefined
      ? DEFAULT_REPORT_OPTIONS.charactersPerToken
      : Number(values["chars-per-token"]);
  if (!Number.isFinite(charactersPerToken) || charactersPerToken <= 0) {
    return { ok: false, error: "--chars-per-token needs a positive number." };
  }
  if (name === Commands.Count) {
    const [dir, ...extra] = positionals;
    if (dir === undefined || extra.length > 0) {
      return { ok: false, error: "Give exactly one directory to count." };
    }
    return { ok: true, command: { name, dir, out: values.out, charactersPerToken } };
  }
  const [dirA, dirB, ...extra] = positionals;
  if (dirA === undefined || dirB === undefined || extra.length > 0) {
    return { ok: false, error: "Give exactly two directories to compare." };
  }
  return { ok: true, command: { name, dirA, dirB, out: values.out, charactersPerToken } };
}
