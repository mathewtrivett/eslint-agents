import type { TSESTree } from "@typescript-eslint/utils";

import { memoize } from "./memoize.js";
import type { SourceCode } from "./source-code.js";
import { nodesOf } from "./traversal.js";

const firstStartingFrom = (comments: readonly TSESTree.Comment[], index: number): number => {
  let low = 0;
  let high = comments.length;
  while (low < high) {
    const middle = (low + high) >>> 1;
    const start = comments[middle]?.range[0] ?? index;
    if (start < index) low = middle + 1;
    else high = middle;
  }
  return low;
};

const enclosingNodes = memoize(
  (sourceCode: SourceCode): ReadonlyMap<TSESTree.Comment, TSESTree.Node> => {
    const comments = sourceCode.getAllComments();
    const enclosing = new Map<TSESTree.Comment, TSESTree.Node>();
    for (const node of nodesOf(sourceCode)) {
      const [start, end] = node.range;
      const inside = comments.slice(
        firstStartingFrom(comments, start),
        firstStartingFrom(comments, end),
      );
      for (const comment of inside) enclosing.set(comment, node);
    }
    return enclosing;
  },
);

export const enclosingNodeOf = (
  sourceCode: SourceCode,
  comment: TSESTree.Comment,
): TSESTree.Node | undefined => enclosingNodes(sourceCode).get(comment);
