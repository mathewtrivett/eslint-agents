import { AST_TOKEN_TYPES, type TSESLint, type TSESTree } from "@typescript-eslint/utils";
import type { JSONSchema4 } from "@typescript-eslint/utils/json-schema";

import { directiveText } from "./directives.js";
import { memoize } from "./memoize.js";
import { compilePatterns, readSettings } from "./settings.js";
import { startsOwnLine, type SourceCode } from "./source-code.js";

export const allowSchema: JSONSchema4 = {
  type: "array",
  items: { type: "string", minLength: 1 },
  description:
    "Regular expressions for comments to keep, each searched for anywhere in a comment's text: start one with `^` to match only at the start. Replaces the `allow` setting for this rule.",
};

const continues = (
  lines: readonly string[],
  previous: TSESTree.Comment,
  comment: TSESTree.Comment,
): boolean =>
  previous.type === AST_TOKEN_TYPES.Line &&
  comment.type === AST_TOKEN_TYPES.Line &&
  comment.loc.start.line === previous.loc.end.line + 1 &&
  comment.loc.start.column === previous.loc.start.column &&
  startsOwnLine(lines, comment);

const allowedComments = memoize((sourceCode: SourceCode) =>
  memoize((patterns: readonly RegExp[]): ReadonlySet<TSESTree.Comment> => {
    const allowed = new Set<TSESTree.Comment>();
    if (patterns.length === 0) return allowed;
    let previous: TSESTree.Comment | undefined;
    for (const comment of sourceCode.getAllComments()) {
      const continuesAllowed =
        previous !== undefined &&
        allowed.has(previous) &&
        continues(sourceCode.lines, previous, comment);
      const text = directiveText(comment);
      if (continuesAllowed || patterns.some((pattern) => pattern.test(text))) {
        allowed.add(comment);
      }
      previous = comment;
    }
    return allowed;
  }),
);

export const allowedCommentsOf = (
  sourceCode: SourceCode,
  settings: TSESLint.SharedConfigurationSettings,
  allow: readonly string[] | undefined,
): ReadonlySet<TSESTree.Comment> =>
  allowedComments(sourceCode)(
    allow === undefined
      ? readSettings(settings).allow
      : compilePatterns(allow, { from: "The `allow` option" }),
  );
