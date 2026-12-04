import type { TSESLint, TSESTree } from "@typescript-eslint/utils";

type SourceCode = Readonly<TSESLint.SourceCode>;

const isBlank = (line: string | undefined): boolean => line !== undefined && line.trim() === "";

const opensBlock = (line: string | undefined): boolean =>
  line === undefined || /[{[(]\s*$/.test(line);

const closesBlock = (line: string | undefined): boolean =>
  line === undefined || /^\s*[}\])]/.test(line);

const lineStartIndex = (sourceCode: SourceCode, line: number): number =>
  line > sourceCode.lines.length
    ? sourceCode.text.length
    : sourceCode.getIndexFromLoc({ line, column: 0 });

const lineOf = (sourceCode: SourceCode, line: number): string | undefined =>
  sourceCode.lines[line - 1];

const wholeLinesRange = (sourceCode: SourceCode, comment: TSESTree.Comment): TSESLint.AST.Range => {
  const firstLine = comment.loc.start.line;
  const lastLine = comment.loc.end.line;
  const previous = lineOf(sourceCode, firstLine - 1);
  const next = lineOf(sourceCode, lastLine + 1);
  if (isBlank(next) && (isBlank(previous) || opensBlock(previous))) {
    return [lineStartIndex(sourceCode, firstLine), lineStartIndex(sourceCode, lastLine + 2)];
  }
  if (isBlank(previous) && closesBlock(next)) {
    return [lineStartIndex(sourceCode, firstLine - 1), lineStartIndex(sourceCode, lastLine + 1)];
  }
  return [lineStartIndex(sourceCode, firstLine), lineStartIndex(sourceCode, lastLine + 1)];
};

export const startsAndEndsOwnLine = (
  sourceCode: SourceCode,
  comment: TSESTree.Comment,
): boolean => {
  const before = (lineOf(sourceCode, comment.loc.start.line) ?? "").slice(
    0,
    comment.loc.start.column,
  );
  const after = (lineOf(sourceCode, comment.loc.end.line) ?? "").slice(comment.loc.end.column);
  return before.trim() === "" && after.trim() === "";
};

export function removalRange(
  sourceCode: SourceCode,
  comment: TSESTree.Comment,
): TSESLint.AST.Range {
  if (startsAndEndsOwnLine(sourceCode, comment)) return wholeLinesRange(sourceCode, comment);
  const [start, end] = comment.range;
  const before = (lineOf(sourceCode, comment.loc.start.line) ?? "").slice(
    0,
    comment.loc.start.column,
  );
  const after = (lineOf(sourceCode, comment.loc.end.line) ?? "").slice(comment.loc.end.column);
  if (after.trim() === "") return [start - (before.length - before.trimEnd().length), end];
  return [start, end + (after.length - after.trimStart().length)];
}
