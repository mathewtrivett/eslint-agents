import type { TSESLint, TSESTree } from "@typescript-eslint/utils";

import { attachedComments } from "./attachment.js";
import { Targets, type Classification } from "./classification.js";
import { claimOf, exportedNamesOf, type Claim } from "./declarations.js";
import { isDirective } from "./directives.js";
import { memoize } from "./memoize.js";
import { emptyJsxContainer } from "./removal.js";
import { readSettings } from "./settings.js";
import { isInlineWithCode, type SourceCode } from "./source-code.js";
import { nodesOf } from "./traversal.js";

interface DeclarationScan {
  claims: Map<TSESTree.Comment, Claim>;
  exportedNames: Set<string>;
  firstStatement: TSESTree.Node | undefined;
}

const scanOf = memoize((sourceCode: SourceCode): DeclarationScan => {
  const claims = new Map<TSESTree.Comment, Claim>();
  const exportedNames = new Set<string>();
  for (const node of nodesOf(sourceCode)) {
    for (const name of exportedNamesOf(node)) exportedNames.add(name);
    const claim = claimOf(node);
    if (claim === undefined) continue;
    for (const comment of attachedComments(sourceCode, node)) {
      if (!claims.has(comment)) claims.set(comment, claim);
    }
  }
  return { claims, exportedNames, firstStatement: sourceCode.ast.body[0] };
});

const classificationOf = (
  sourceCode: SourceCode,
  { claims, exportedNames, firstStatement }: DeclarationScan,
  comment: TSESTree.Comment,
): Classification => {
  const claimed = claims.get(comment);
  if (claimed) {
    const { classification, name } = claimed;
    const exportedLater = name !== undefined && exportedNames.has(name);
    return exportedLater ? { ...classification, exported: true } : classification;
  }
  const span = emptyJsxContainer(sourceCode, comment) ?? comment;
  if (isInlineWithCode(sourceCode.lines, span)) return { target: Targets.Trailing };
  const beforeFirstStatement =
    firstStatement === undefined || comment.range[1] <= firstStatement.range[0];
  return { target: beforeFirstStatement ? Targets.FileHeader : Targets.Statement };
};

const classificationsByDirectives = memoize((sourceCode: SourceCode) =>
  memoize((directives: readonly RegExp[]): ReadonlyMap<TSESTree.Comment, Classification> => {
    const scan = scanOf(sourceCode);
    const result = new Map<TSESTree.Comment, Classification>();
    for (const comment of sourceCode.getAllComments()) {
      if (!isDirective(comment, directives)) {
        result.set(comment, classificationOf(sourceCode, scan, comment));
      }
    }
    return result;
  }),
);

export const classificationsOf = (
  sourceCode: SourceCode,
  settings: TSESLint.SharedConfigurationSettings,
): ReadonlyMap<TSESTree.Comment, Classification> =>
  classificationsByDirectives(sourceCode)(readSettings(settings).directives);
