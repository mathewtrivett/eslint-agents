import type { TSESLint, TSESTree } from "@typescript-eslint/utils";

import { attachedComments } from "./attachment.js";
import { Targets, type Classification } from "./classification.js";
import { claimOf, exportedNamesOf, type Claim } from "./declarations.js";
import { isDirective } from "./directives.js";
import { readSettings } from "./settings.js";
import { isInlineWithCode, type SourceCode } from "./source-code.js";

export interface CommentClassifier {
  visit(node: TSESTree.Node): void;
  classify(): Map<TSESTree.Comment, Classification>;
}

export function createCommentClassifier(
  sourceCode: SourceCode,
  sharedSettings: TSESLint.SharedConfigurationSettings,
): CommentClassifier {
  const { directives } = readSettings(sharedSettings);
  const claims = new Map<TSESTree.Comment, Claim>();
  const exportedNames = new Set<string>();
  let firstStatement: TSESTree.Node | undefined;

  const claimComments = (node: TSESTree.Node, claim: Claim): void => {
    for (const comment of attachedComments(sourceCode, node)) {
      if (!claims.has(comment)) claims.set(comment, claim);
    }
  };

  const classificationOf = (comment: TSESTree.Comment): Classification => {
    const claimed = claims.get(comment);
    if (claimed) {
      const { classification, name } = claimed;
      const exportedLater = name !== undefined && exportedNames.has(name);
      return exportedLater ? { ...classification, exported: true } : classification;
    }
    if (isInlineWithCode(sourceCode.lines, comment)) return { target: Targets.Trailing };
    const beforeFirstStatement =
      firstStatement === undefined || comment.range[1] <= firstStatement.range[0];
    return { target: beforeFirstStatement ? Targets.FileHeader : Targets.Statement };
  };

  return {
    visit(node) {
      if (node.type === "Program") firstStatement = node.body[0];
      for (const name of exportedNamesOf(node)) exportedNames.add(name);
      const claim = claimOf(node);
      if (claim) claimComments(node, claim);
    },
    classify() {
      const result = new Map<TSESTree.Comment, Classification>();
      for (const comment of sourceCode.getAllComments()) {
        if (!isDirective(comment, directives)) result.set(comment, classificationOf(comment));
      }
      return result;
    },
  };
}
