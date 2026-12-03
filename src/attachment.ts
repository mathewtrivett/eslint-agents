import type { TSESLint, TSESTree } from "@typescript-eslint/utils";

const startsOwnLine = (lines: readonly string[], comment: TSESTree.Comment): boolean =>
  (lines[comment.loc.start.line - 1] ?? "").slice(0, comment.loc.start.column).trim() === "";

export function attachedComments(
  sourceCode: Readonly<TSESLint.SourceCode>,
  firstToken: TSESTree.Token,
): TSESTree.Comment[] {
  const attached: TSESTree.Comment[] = [];
  let nextLine = firstToken.loc.start.line;
  for (const comment of sourceCode.getCommentsBefore(firstToken).toReversed()) {
    if (comment.loc.end.line < nextLine - 1 || !startsOwnLine(sourceCode.lines, comment)) break;
    attached.push(comment);
    nextLine = comment.loc.start.line;
  }
  return attached;
}
