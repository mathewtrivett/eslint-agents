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
    "Remove reported comments with `--fix`, except JSDoc comments. Off by default, because removing a comment loses what it says.",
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

const followsDirective = (
  sourceCode: SourceCode,
  comment: TSESTree.Comment,
  directives: readonly RegExp[],
): boolean => {
  const previous = sourceCode.getTokenBefore(comment, { includeComments: true });
  return (
    isComment(previous) &&
    previous.loc.end.line >= comment.loc.start.line - 1 &&
    isDirective(previous, directives)
  );
};

export function createCommentReporter(
  context: Readonly<TSESLint.RuleContext<CommentMessageId, readonly unknown[]>>,
): (report: CommentReport) => void {
  const { sourceCode } = context;
  const { nextLineDirectives } = readSettings(context.settings);
  return ({ comment, message, fix }) => {
    const remove: TSESLint.ReportFixFunction | undefined = followsDirective(
      sourceCode,
      comment,
      nextLineDirectives,
    )
      ? undefined
      : (fixer) => {
          const { range, text } = removalOf(sourceCode, comment);
          return fixer.replaceTextRange(range, text);
        };
    const fixing = fix && commentTypeOf(comment) !== CommentTypes.JSDoc;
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
