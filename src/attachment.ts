import type { TSESLint, TSESTree } from "@typescript-eslint/utils";

const startsOwnLine = (lines: readonly string[], comment: TSESTree.Comment): boolean =>
  (lines[comment.loc.start.line - 1] ?? "").slice(0, comment.loc.start.column).trim() === "";

/**
 * Returns the comments attached to a declaration that starts at `firstToken`: the comments
 * directly above it, each on its own line, with no blank line between them or before the
 * declaration. This is the attachment `eslint-plugin-jsdoc` uses for JSDoc, applied to every
 * comment type.
 */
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
