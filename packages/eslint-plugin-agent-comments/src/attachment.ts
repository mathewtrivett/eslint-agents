import { AST_NODE_TYPES, type TSESTree } from "@typescript-eslint/utils";

import { startsOwnLine, type SourceCode } from "./source-code.js";

export const isExportWrapper = (node: TSESTree.Node | undefined): boolean =>
  node?.type === AST_NODE_TYPES.ExportNamedDeclaration ||
  node?.type === AST_NODE_TYPES.ExportDefaultDeclaration;

export const outermost = (node: TSESTree.Node): TSESTree.Node =>
  isExportWrapper(node.parent) && node.parent ? node.parent : node;

const firstTokenOf = (sourceCode: SourceCode, node: TSESTree.Node): TSESTree.Token | null => {
  const outer = outermost(node);
  const decorator = "decorators" in node ? node.decorators[0] : undefined;
  const start = decorator && decorator.range[0] < outer.range[0] ? decorator : outer;
  return sourceCode.getFirstToken(start);
};

export function attachedComments(sourceCode: SourceCode, node: TSESTree.Node): TSESTree.Comment[] {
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
