import type { TSESLint } from "@typescript-eslint/utils";

import type { Category } from "./categories.js";
import { addCounts } from "./counts.js";

export interface CommentTally {
  comments: number;
  lines: number;
  characters: number;
}

export type Tallies = ReadonlyMap<string, CommentTally>;

type LocationKey = "line" | "column" | "endLine" | "endColumn";

export type ReportedMessage = Pick<TSESLint.ESLint.LintMessage, "ruleId" | LocationKey>;

export type CommentLocation = {
  [Key in LocationKey]: NonNullable<TSESLint.ESLint.LintMessage[Key]>;
};

export interface CategorisedComment {
  category: string;
  text: string;
}

const EMPTY_TALLY: CommentTally = { comments: 0, lines: 0, characters: 0 };

const TALLY_KEYS: readonly (keyof CommentTally)[] = ["comments", "lines", "characters"];

const LINE_BREAK = /\r\n|\r|\n/;

const locationOf = (message: ReportedMessage): CommentLocation | undefined => {
  const { line, column } = message;
  if (line === undefined || column === undefined) return undefined;
  return { line, column, endLine: message.endLine ?? line, endColumn: message.endColumn ?? column };
};

export function commentText(source: string, location: CommentLocation): string {
  const spanned = source.split(LINE_BREAK).slice(location.line - 1, location.endLine);
  return spanned
    .map((line, index) => {
      const start = index === 0 ? location.column - 1 : 0;
      const end = index === spanned.length - 1 ? location.endColumn - 1 : line.length;
      return line.slice(start, end);
    })
    .join("\n");
}

export function categoriseComments(
  source: string,
  messages: readonly ReportedMessage[],
  categories: readonly Category[],
): CategorisedComment[] {
  const categoryOfRule = new Map(categories.map((category) => [category.ruleId, category.name]));
  return messages.flatMap((message) => {
    const category = message.ruleId === null ? undefined : categoryOfRule.get(message.ruleId);
    const location = locationOf(message);
    if (category === undefined || location === undefined) return [];
    return [{ category, text: commentText(source, location) }];
  });
}

const normalised = (text: string): string =>
  text
    .split("\n")
    .map((line) => line.trim())
    .join("\n");

export function addedComments(
  run: readonly CategorisedComment[],
  baseline: readonly CategorisedComment[],
): CategorisedComment[] {
  const unmatched = new Map<string, number>();
  for (const { text } of baseline) {
    const key = normalised(text);
    unmatched.set(key, (unmatched.get(key) ?? 0) + 1);
  }
  return run.filter(({ text }) => {
    const key = normalised(text);
    const remaining = unmatched.get(key) ?? 0;
    if (remaining === 0) return true;
    unmatched.set(key, remaining - 1);
    return false;
  });
}

export function tallyComments(
  comments: readonly CategorisedComment[],
  categories: readonly Category[],
): Tallies {
  const tallies = new Map(categories.map((category) => [category.name, EMPTY_TALLY]));
  for (const { category, text } of comments) {
    const tally = tallies.get(category) ?? EMPTY_TALLY;
    tallies.set(
      category,
      addCounts(TALLY_KEYS, tally, {
        comments: 1,
        lines: text.split(LINE_BREAK).length,
        characters: text.length,
      }),
    );
  }
  return tallies;
}
