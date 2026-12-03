import type { TSESLint } from "@typescript-eslint/utils";
import type { JSONSchema4 } from "@typescript-eslint/utils/json-schema";

import { createCommentClassifier, type Classification } from "./classifier.js";
import {
  ALL_COMMENT_TYPES,
  commentTypeOf,
  commentTypesSchema,
  type CommentType,
} from "./comment-types.js";

/** The options every place rule takes. */
export interface PlaceRuleOptions {
  /** The comment types the rule reports. */
  commentTypes?: CommentType[];
}

/** The JSON schema of a place rule's options. */
export const placeRuleSchema: JSONSchema4[] = [
  {
    type: "object",
    properties: { commentTypes: commentTypesSchema },
    additionalProperties: false,
  },
];

/** A place rule's default options. */
export const placeRuleDefaults: [PlaceRuleOptions] = [{ commentTypes: [...ALL_COMMENT_TYPES] }];

/** What a place rule reports for a comment, or `undefined` when the comment is not its place. */
export type PlaceReport<MessageIds extends string> =
  { messageId: MessageIds; data?: Record<string, string> } | undefined;

/** Builds a place rule's listeners: classify every comment, then report the ones `select` picks. */
export function reportPlace<MessageIds extends string>(
  context: Readonly<TSESLint.RuleContext<MessageIds, [PlaceRuleOptions]>>,
  options: PlaceRuleOptions,
  select: (classification: Classification) => PlaceReport<MessageIds>,
): TSESLint.RuleListener {
  const classifier = createCommentClassifier(context.sourceCode, context.settings);
  const commentTypes = new Set(options.commentTypes ?? ALL_COMMENT_TYPES);
  return {
    ...classifier.visitors,
    "Program:exit"() {
      for (const [comment, classification] of classifier.classify()) {
        if (!commentTypes.has(commentTypeOf(comment))) continue;
        const report = select(classification);
        if (report) context.report({ loc: comment.loc, ...report });
      }
    },
  };
}
