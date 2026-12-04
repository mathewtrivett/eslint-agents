import type { Category } from "./categories.js";

export interface CommentTally {
  comments: number;
  lines: number;
  characters: number;
}

export type Tallies = ReadonlyMap<string, CommentTally>;

export interface CommentLocation {
  line: number;
  column: number;
  endLine: number;
  endColumn: number;
}

export interface ReportedMessage {
  ruleId: string | null;
  line?: number | undefined;
  column?: number | undefined;
  endLine?: number | undefined;
  endColumn?: number | undefined;
}

export interface CategorisedComment {
  category: string;
  text: string;
}

export const EMPTY_TALLY: CommentTally = { comments: 0, lines: 0, characters: 0 };

const addTallies = (a: CommentTally, b: CommentTally): CommentTally => ({
  comments: a.comments + b.comments,
  lines: a.lines + b.lines,
  characters: a.characters + b.characters,
});

export const sumTallies = (tallies: Tallies): CommentTally =>
  [...tallies.values()].reduce(addTallies, EMPTY_TALLY);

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

export function tallyComments(
  comments: readonly CategorisedComment[],
  categories: readonly Category[],
): Tallies {
  const tallies = new Map(categories.map((category) => [category.name, EMPTY_TALLY]));
  for (const { category, text } of comments) {
    const tally = tallies.get(category) ?? EMPTY_TALLY;
    tallies.set(
      category,
      addTallies(tally, {
        comments: 1,
        lines: text.split(LINE_BREAK).length,
        characters: text.length,
      }),
    );
  }
  return tallies;
}
