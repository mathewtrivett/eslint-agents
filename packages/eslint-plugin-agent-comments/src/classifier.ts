import type { TSESLint, TSESTree } from "@typescript-eslint/utils";

import { attachedComments } from "./attachment.js";
import { Targets, type Classification } from "./classification.js";
import { claimOf, exportedNamesOf, type Claim } from "./declarations.js";
import { exemptionFor } from "./exemption.js";
import { memoize } from "./memoize.js";
import { readSettings, type ResolvedSettings } from "./settings.js";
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
  if (isInlineWithCode(sourceCode.lines, comment)) return { target: Targets.Trailing };
  const beforeFirstStatement =
    firstStatement === undefined || comment.range[1] <= firstStatement.range[0];
  return { target: beforeFirstStatement ? Targets.FileHeader : Targets.Statement };
};

export interface ClassifierContext {
  sourceCode: SourceCode;
  settings: TSESLint.SharedConfigurationSettings;
  filename: string;
}

type Classifications = ReadonlyMap<TSESTree.Comment, Classification>;

const classify = (
  sourceCode: SourceCode,
  settings: ResolvedSettings,
  filename: string,
): Classifications => {
  const scan = scanOf(sourceCode);
  const exempt = exemptionFor(settings, filename);
  const result = new Map<TSESTree.Comment, Classification>();
  for (const comment of sourceCode.getAllComments()) {
    if (!exempt(comment)) result.set(comment, classificationOf(sourceCode, scan, comment));
  }
  return result;
};

const cache = new WeakMap<SourceCode, WeakMap<ResolvedSettings, Classifications>>();

export function classificationsOf({
  sourceCode,
  settings,
  filename,
}: ClassifierContext): Classifications {
  const resolved = readSettings(settings);
  let bySettings = cache.get(sourceCode);
  if (bySettings === undefined) {
    bySettings = new WeakMap();
    cache.set(sourceCode, bySettings);
  }
  const cached = bySettings.get(resolved);
  if (cached !== undefined) return cached;
  const result = classify(sourceCode, resolved, filename);
  bySettings.set(resolved, result);
  return result;
}
