import type { TSESLint, TSESTree } from "@typescript-eslint/utils";

import { Targets, type Target } from "./classifier.js";
import { CommentTypes, commentTypeOf } from "./comment-types.js";
import { isDirective } from "./directives.js";
import { removalOf } from "./removal.js";
import { readSettings } from "./settings.js";
import type { SourceCode } from "./source-code.js";

export const REMOVE_MESSAGE_ID = "remove";

export const REMOVE_MESSAGE = "Remove this comment.";

export type CommentMessageId = "comment" | "custom" | typeof REMOVE_MESSAGE_ID;

export const fixSchema = {
  type: "boolean",
  description:
    "Remove reported comments that take whole lines or end a line after code with `--fix`. Off by default, because removing a comment loses what it says.",
} as const;

const FIXABLE_TARGETS: ReadonlySet<Target> = new Set([Targets.Statement, Targets.Trailing]);

export const isFixableTarget = (target: Target): boolean => FIXABLE_TARGETS.has(target);

export const removalMeta = (
  fixable: boolean,
): Pick<TSESLint.RuleMetaData<CommentMessageId, unknown>, "fixable" | "hasSuggestions"> => ({
  ...(fixable ? { fixable: "code" } : {}),
  hasSuggestions: true,
});

export interface CommentReport {
  comment: TSESTree.Comment;
  message: string | undefined;
  fix: boolean;
}

const isComment = (token: TSESTree.Token | null): token is TSESTree.Comment =>
  token?.type === "Line" || token?.type === "Block";

const followsNextLineDirective = (
  sourceCode: SourceCode,
  comment: TSESTree.Comment,
  nextLineDirectives: readonly RegExp[],
): boolean => {
  let previous = sourceCode.getTokenBefore(comment, { includeComments: true });
  while (isComment(previous)) {
    if (isDirective(previous, nextLineDirectives)) return true;
    previous = sourceCode.getTokenBefore(previous, { includeComments: true });
  }
  return false;
};

export function createCommentReporter(
  context: Readonly<TSESLint.RuleContext<CommentMessageId, readonly unknown[]>>,
): (report: CommentReport) => void {
  const { sourceCode } = context;
  const { nextLineDirectives } = readSettings(context.settings);
  return ({ comment, message, fix }) => {
    const removal = followsNextLineDirective(sourceCode, comment, nextLineDirectives)
      ? undefined
      : removalOf(sourceCode, comment);
    const remove: TSESLint.ReportFixFunction | undefined = removal
      ? (fixer) => fixer.replaceTextRange(removal.range, removal.text)
      : undefined;
    const fixing =
      fix && removal?.automatic === true && commentTypeOf(comment) !== CommentTypes.JSDoc;
    const suggest: TSESLint.ReportSuggestionArray<CommentMessageId> = remove
      ? [{ messageId: REMOVE_MESSAGE_ID, fix: remove }]
      : [];
    const remedy = { suggest, ...(fixing && remove ? { fix: remove } : {}) };
    if (message === undefined) {
      context.report({ loc: comment.loc, messageId: "comment", ...remedy });
    } else {
      context.report({ loc: comment.loc, messageId: "custom", data: { message }, ...remedy });
    }
  };
}
