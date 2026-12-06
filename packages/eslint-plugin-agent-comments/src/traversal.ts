import type { TSESTree } from "@typescript-eslint/utils";

import { memoize } from "./memoize.js";
import type { SourceCode } from "./source-code.js";

const isNode = (value: unknown): value is TSESTree.Node =>
  typeof value === "object" && value !== null && "type" in value && typeof value.type === "string";

const childrenOf = (sourceCode: SourceCode, node: TSESTree.Node): TSESTree.Node[] =>
  (sourceCode.visitorKeys[node.type] ?? []).flatMap((key) => {
    const value: unknown = Reflect.get(node, key);
    return (Array.isArray(value) ? value : [value]).filter(isNode);
  });

export const nodesOf = memoize((sourceCode: SourceCode): readonly TSESTree.Node[] => {
  const nodes: TSESTree.Node[] = [];
  const pending: TSESTree.Node[] = [sourceCode.ast];
  for (let node = pending.pop(); node !== undefined; node = pending.pop()) {
    nodes.push(node);
    pending.push(...childrenOf(sourceCode, node).toReversed());
  }
  return nodes;
});
