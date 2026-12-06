import type { TSESTree } from "@typescript-eslint/utils";

import type { Classification } from "../classification.js";
import { createCommentClassifier } from "../classifier.js";
import { ALL_COMMENT_TYPES, commentTypeOf, commentTypesSchema } from "../comment-types.js";
import { contextEntries, createContextMatcher, type Listener } from "../context-matcher.js";
import { createRule } from "../create-rule.js";
import { isDirective } from "../directives.js";
import {
  createCommentReporter,
  REMOVE_MESSAGE,
  REMOVE_MESSAGE_ID,
  removalMeta,
  type CommentMessageId,
} from "../fix.js";
import type { NoCommentsOptions } from "../options.js";
import { CUSTOM_MESSAGE, messageSchema } from "../messages.js";
import { readSettings } from "../settings.js";
import { ALL_TRAITS, isFixableTarget } from "../targets.js";
import { ignoresSchema, isIgnored } from "../traits.js";

const alsoOnEveryNode = (
  listeners: Record<string, Listener>,
  visit: Listener,
): Record<string, Listener> => {
  const matchAll = listeners["*"];
  const onEveryNode: Listener = matchAll
    ? (node) => {
        visit(node);
        matchAll(node);
      }
    : visit;
  return { ...listeners, "*": onEveryNode };
};

export const noComments = createRule<[NoCommentsOptions], CommentMessageId>({
  name: "no-comments",
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Disallow every comment, or the comments on and in the nodes that `contexts` selects",
    },
    ...removalMeta(true),
    schema: [
      {
        type: "object",
        properties: {
          contexts: {
            type: "array",
            description:
              "Selectors for the nodes whose comments are banned. With none, every comment is banned.",
            items: {
              anyOf: [
                { type: "string" },
                {
                  type: "object",
                  properties: {
                    context: { type: "string" },
                    message: messageSchema,
                  },
                  required: ["context"],
                  additionalProperties: false,
                },
              ],
            },
          },
          commentTypes: commentTypesSchema,
          ignores: ignoresSchema(ALL_TRAITS),
          message: messageSchema,
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [{ contexts: [], commentTypes: [...ALL_COMMENT_TYPES] }],
    messages: {
      comment:
        "Remove this comment. If the intent is unclear, rename the identifier or extract a function.",
      custom: CUSTOM_MESSAGE,
      [REMOVE_MESSAGE_ID]: REMOVE_MESSAGE,
    },
  },
  defaultOptions: [{ contexts: [], commentTypes: [...ALL_COMMENT_TYPES] }],
  create(context, [options]) {
    const { sourceCode } = context;
    const { directives } = readSettings(context.settings);
    const commentTypes = new Set(options.commentTypes ?? ALL_COMMENT_TYPES);
    const ignores = options.ignores ?? [];
    const reportComment = createCommentReporter(context);
    const classifier = createCommentClassifier(sourceCode, context.settings);
    const matcher = createContextMatcher(sourceCode, contextEntries(options.contexts));

    const reportable = (
      comment: TSESTree.Comment,
      classification: Classification | undefined,
    ): boolean =>
      commentTypes.has(commentTypeOf(comment)) &&
      !isDirective(comment, directives) &&
      !(classification !== undefined && isIgnored(classification, ignores));

    const reportComments = (): void => {
      const classifications = classifier.classify();
      for (const comment of sourceCode.getAllComments()) {
        const classification = classifications.get(comment);
        const entry = reportable(comment, classification)
          ? matcher.entryCovering(comment)
          : undefined;
        if (entry === undefined) continue;
        reportComment({
          comment,
          message: entry.message ?? options.message,
          fixable: classification !== undefined && isFixableTarget(classification.target),
        });
      }
    };

    return {
      ...alsoOnEveryNode(matcher.listeners, classifier.visit),
      "Program:exit": reportComments,
    };
  },
});
