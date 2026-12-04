import type { TSESLint, TSESTree } from "@typescript-eslint/utils";

import { isDirective } from "./directives.js";
import { removalRange } from "./removal.js";

type SourceCode = Readonly<TSESLint.SourceCode>;

export const REMOVE_MESSAGE_ID = "remove";

export const REMOVE_MESSAGE = "Remove this comment.";

export const fixSchema = {
  type: "boolean",
  description:
    "Remove reported comments with `--fix`. Off by default, because removing a comment loses what it says.",
} as const;

const isComment = (token: TSESTree.Token | null): token is TSESTree.Comment =>
  token?.type === "Line" || token?.type === "Block";

const followsDirective = (
  sourceCode: SourceCode,
  comment: TSESTree.Comment,
  directives: readonly RegExp[],
): boolean => {
  const previous = sourceCode.getTokenBefore(comment, { includeComments: true });
  return (
    isComment(previous) &&
    previous.loc.end.line >= comment.loc.start.line - 1 &&
    isDirective(previous, directives)
  );
};

export function commentRemover(
  sourceCode: SourceCode,
  comment: TSESTree.Comment,
  directives: readonly RegExp[],
): TSESLint.ReportFixFunction | undefined {
  if (followsDirective(sourceCode, comment, directives)) return undefined;
  const range = removalRange(sourceCode, comment);
  return (fixer) => fixer.removeRange(range);
}
