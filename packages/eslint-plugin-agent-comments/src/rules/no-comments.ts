import { AST_NODE_TYPES, type TSESLint, type TSESTree } from "@typescript-eslint/utils";

import { attachedComments } from "../attachment.js";
import { createCommentClassifier, Targets, type Classification } from "../classifier.js";
import { ALL_COMMENT_TYPES, commentTypeOf, commentTypesSchema } from "../comment-types.js";
import { createRule } from "../create-rule.js";
import { isDirective } from "../directives.js";
import { commentRemover, fixSchema, REMOVE_MESSAGE, REMOVE_MESSAGE_ID } from "../fix.js";
import type { NoCommentsOptions } from "../options.js";
import { CUSTOM_MESSAGE, messageSchema } from "../messages.js";
import { readSettings } from "../settings.js";
import { ALL_TRAITS, ignoresSchema, isIgnored } from "../traits.js";

interface Match {
  node: TSESTree.Node;
  entry: number;
  attached: readonly TSESTree.Comment[];
}

type MessageId = "comment" | "custom" | typeof REMOVE_MESSAGE_ID;

const FIXABLE_TARGETS: ReadonlySet<string> = new Set([Targets.Statement, Targets.Trailing]);

const within = (node: TSESTree.Node, comment: TSESTree.Comment): boolean =>
  comment.range[0] >= node.range[0] && comment.range[1] <= node.range[1];

export const noComments = createRule<[NoCommentsOptions], MessageId>({
  name: "no-comments",
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Disallow every comment, or the comments on and in the nodes that `contexts` selects",
    },
    fixable: "code",
    hasSuggestions: true,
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
          fix: fixSchema,
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [{ contexts: [], commentTypes: [...ALL_COMMENT_TYPES] }],
    messages: {
      comment: "Comments are not allowed here.",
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
    const fixing = options.fix === true;
    const classifier =
      ignores.length === 0 && !fixing
        ? undefined
        : createCommentClassifier(sourceCode, context.settings);
    let classifications: ReadonlyMap<TSESTree.Comment, Classification> = new Map();
    const entries = (options.contexts ?? []).map((entry) =>
      typeof entry === "string" ? { context: entry } : entry,
    );
    const matches: Match[] = [];

    const ignored = (comment: TSESTree.Comment): boolean => {
      const classification = classifications.get(comment);
      return classification !== undefined && isIgnored(classification, ignores);
    };

    const reportable = (comment: TSESTree.Comment): boolean =>
      commentTypes.has(commentTypeOf(comment)) &&
      !isDirective(comment, directives) &&
      !ignored(comment);

    const classify = (): void => {
      if (classifier) classifications = classifier.classify();
    };

    const covers = (match: Match, comment: TSESTree.Comment): boolean =>
      match.node.type === AST_NODE_TYPES.Program ||
      within(match.node, comment) ||
      match.attached.includes(comment);

    const fixableTarget = (comment: TSESTree.Comment): boolean => {
      const classification = classifications.get(comment);
      return classification !== undefined && FIXABLE_TARGETS.has(classification.target);
    };

    const report = (comment: TSESTree.Comment, entry: number | undefined): void => {
      const message =
        (entry === undefined ? undefined : entries[entry]?.message) ?? options.message;
      const remove = commentRemover(sourceCode, comment, directives);
      const suggest: TSESLint.ReportSuggestionArray<MessageId> = remove
        ? [{ messageId: REMOVE_MESSAGE_ID, fix: remove }]
        : [];
      const remedy = {
        suggest,
        ...(fixing && remove && fixableTarget(comment) ? { fix: remove } : {}),
      };
      if (message === undefined) {
        context.report({ loc: comment.loc, messageId: "comment", ...remedy });
      } else {
        context.report({ loc: comment.loc, messageId: "custom", data: { message }, ...remedy });
      }
    };

    const reportAll = (): void => {
      classify();
      for (const comment of sourceCode.getAllComments()) {
        if (reportable(comment)) report(comment, undefined);
      }
    };

    const reportMatched = (): void => {
      classify();
      const ordered = matches.toSorted((a, b) => a.entry - b.entry);
      for (const comment of sourceCode.getAllComments()) {
        if (!reportable(comment)) continue;
        const match = ordered.find((candidate) => covers(candidate, comment));
        if (match) report(comment, match.entry);
      }
    };

    const selectors = [...new Set(entries.map((entry) => entry.context))];
    const listeners: Record<string, (node: TSESTree.Node) => void> = Object.fromEntries(
      selectors.map((selector) => [
        selector,
        (node: TSESTree.Node) => {
          entries.forEach((entry, index) => {
            if (entry.context === selector) {
              matches.push({ node, entry: index, attached: attachedComments(sourceCode, node) });
            }
          });
        },
      ]),
    );
    if (classifier) {
      const matchAll = listeners["*"];
      listeners["*"] = matchAll
        ? (node) => {
            classifier.visit(node);
            matchAll(node);
          }
        : classifier.visit;
    }
    return { ...listeners, "Program:exit": entries.length === 0 ? reportAll : reportMatched };
  },
});
