import { AST_NODE_TYPES, type TSESLint, type TSESTree } from "@typescript-eslint/utils";

export const isExportWrapper = (node: TSESTree.Node | undefined): boolean =>
  node?.type === AST_NODE_TYPES.ExportNamedDeclaration ||
  node?.type === AST_NODE_TYPES.ExportDefaultDeclaration;

export const outermost = (node: TSESTree.Node): TSESTree.Node =>
  isExportWrapper(node.parent) && node.parent ? node.parent : node;

const startsOwnLine = (lines: readonly string[], comment: TSESTree.Comment): boolean =>
  (lines[comment.loc.start.line - 1] ?? "").slice(0, comment.loc.start.column).trim() === "";

const firstTokenOf = (
  sourceCode: Readonly<TSESLint.SourceCode>,
  node: TSESTree.Node,
): TSESTree.Token | null => {
  const outer = outermost(node);
  const decorator = "decorators" in node ? node.decorators[0] : undefined;
  const start = decorator && decorator.range[0] < outer.range[0] ? decorator : outer;
  return sourceCode.getFirstToken(start);
};

export function attachedComments(
  sourceCode: Readonly<TSESLint.SourceCode>,
  node: TSESTree.Node,
): TSESTree.Comment[] {
  const firstToken = firstTokenOf(sourceCode, node);
  if (!firstToken) return [];
  const attached: TSESTree.Comment[] = [];
  let nextLine = firstToken.loc.start.line;
  for (const comment of sourceCode.getCommentsBefore(firstToken).toReversed()) {
    if (comment.loc.end.line < nextLine - 1 || !startsOwnLine(sourceCode.lines, comment)) break;
    attached.push(comment);
    nextLine = comment.loc.start.line;
  }
  return attached;
}
