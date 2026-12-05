import type { TSESLint, TSESTree } from "@typescript-eslint/utils";

export type SourceCode = Readonly<TSESLint.SourceCode>;

export interface SurroundingText {
  before: string;
  after: string;
}

export const surroundingText = (
  lines: readonly string[],
  span: TSESTree.NodeOrTokenData,
): SurroundingText => ({
  before: (lines[span.loc.start.line - 1] ?? "").slice(0, span.loc.start.column),
  after: (lines[span.loc.end.line - 1] ?? "").slice(span.loc.end.column),
});

export const startsOwnLine = (lines: readonly string[], span: TSESTree.NodeOrTokenData): boolean =>
  surroundingText(lines, span).before.trim() === "";

export const isInlineWithCode = (
  lines: readonly string[],
  span: TSESTree.NodeOrTokenData,
): boolean => {
  const { before, after } = surroundingText(lines, span);
  return before.trim() !== "" || after.trim() !== "";
};
