import { AST_NODE_TYPES, type TSESTree } from "@typescript-eslint/utils";

import {
  ALL_COMMENT_TYPES,
  commentTypeOf,
  commentTypesSchema,
  type CommentType,
} from "../comment-types.js";
import { createRule } from "../create-rule.js";
import { isDirective } from "../directives.js";
import { readSettings } from "../settings.js";

/** A place `no-comments` bans comments in: a selector, with an optional message. */
export type NoCommentsContext = string | { context: string; message?: string };

/** The options of `no-comments`. */
export interface NoCommentsOptions {
  /** Selectors for the nodes whose comments are banned. With none, every comment is banned. */
  contexts?: NoCommentsContext[];
  /** The comment types the rule reports. */
  commentTypes?: CommentType[];
}

interface Match {
  node: TSESTree.Node;
  entry: number;
}

const outermost = (node: TSESTree.Node): TSESTree.Node => {
  let current = node;
  while (
    current.parent?.type === AST_NODE_TYPES.ExportNamedDeclaration ||
    current.parent?.type === AST_NODE_TYPES.ExportDefaultDeclaration
  ) {
    current = current.parent;
  }
  return current;
};

const within = (node: TSESTree.Node, comment: TSESTree.Comment): boolean =>
  comment.range[0] >= node.range[0] && comment.range[1] <= node.range[1];

/** The `no-comments` rule: disallows every comment in a file, or the comments on and in the nodes that `contexts` selects. */
export const noComments = createRule<[NoCommentsOptions], "comment" | "custom">({
  name: "no-comments",
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Disallow every comment, or the comments on and in the nodes that `contexts` selects",
    },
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
                    message: { type: "string" },
                  },
                  required: ["context"],
                  additionalProperties: false,
                },
              ],
            },
          },
          commentTypes: commentTypesSchema,
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [{ contexts: [], commentTypes: [...ALL_COMMENT_TYPES] }],
    messages: {
      comment: "Comments are not allowed here.",
      custom: "{{message}}",
    },
  },
  defaultOptions: [{ contexts: [], commentTypes: [...ALL_COMMENT_TYPES] }],
  create(context, [options]) {
    const { sourceCode } = context;
    const { directives } = readSettings(context.settings);
    const commentTypes = new Set(options.commentTypes ?? ALL_COMMENT_TYPES);
    const entries = (options.contexts ?? []).map((entry) =>
      typeof entry === "string" ? { context: entry } : entry,
    );
    const matches: Match[] = [];

    const reportable = (comment: TSESTree.Comment): boolean =>
      commentTypes.has(commentTypeOf(comment)) && !isDirective(comment, directives);

    const covers = (match: Match, comment: TSESTree.Comment): boolean =>
      match.node.type === AST_NODE_TYPES.Program ||
      within(match.node, comment) ||
      sourceCode.getCommentsBefore(outermost(match.node)).includes(comment);

    const report = (comment: TSESTree.Comment, entry: number | undefined): void => {
      const message = entry === undefined ? undefined : entries[entry]?.message;
      if (message === undefined) {
        context.report({ loc: comment.loc, messageId: "comment" });
      } else {
        context.report({ loc: comment.loc, messageId: "custom", data: { message } });
      }
    };

    const reportAll = (): void => {
      for (const comment of sourceCode.getAllComments()) {
        if (reportable(comment)) report(comment, undefined);
      }
    };

    const reportMatched = (): void => {
      const ordered = matches.toSorted((a, b) => a.entry - b.entry);
      for (const comment of sourceCode.getAllComments()) {
        if (!reportable(comment)) continue;
        const match = ordered.find((candidate) => covers(candidate, comment));
        if (match) report(comment, match.entry);
      }
    };

    if (entries.length === 0) return { "Program:exit": reportAll };

    const selectors = [...new Set(entries.map((entry) => entry.context))];
    const listeners = Object.fromEntries(
      selectors.map((selector) => [
        selector,
        (node: TSESTree.Node) => {
          entries.forEach((entry, index) => {
            if (entry.context === selector) matches.push({ node, entry: index });
          });
        },
      ]),
    );
    return { ...listeners, "Program:exit": reportMatched };
  },
});
