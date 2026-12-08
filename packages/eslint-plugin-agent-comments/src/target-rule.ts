import type { JSONSchema4 } from "@typescript-eslint/utils/json-schema";

import { allowedCommentsOf, allowSchema } from "./allow.js";
import type { Target, Trait } from "./classification.js";
import { classificationsOf } from "./classifier.js";
import { ALL_COMMENT_TYPES, commentTypeOf, commentTypesSchema } from "./comment-types.js";
import { createRule } from "./create-rule.js";
import {
  createCommentReporter,
  REMOVE_MESSAGE,
  REMOVE_MESSAGE_ID,
  removalMeta,
  type CommentMessageId,
} from "./fix.js";
import { CUSTOM_MESSAGE, messageSchema } from "./messages.js";
import type { TargetRuleOptions } from "./options.js";
import { isFixableTarget, targetTraits } from "./targets.js";
import { ignoresSchema, isIgnored } from "./traits.js";

export interface TargetRuleDefinition {
  name: string;
  target: Target;
  description: string;
  message: string;
}

const schemaFor = (traits: readonly Trait[]): JSONSchema4 => ({
  type: "object",
  properties: {
    allow: allowSchema,
    commentTypes: commentTypesSchema,
    message: messageSchema,
    ...(traits.length === 0
      ? {}
      : {
          ignores: ignoresSchema(traits),
        }),
  },
  additionalProperties: false,
});

export function createTargetRule(definition: TargetRuleDefinition) {
  const fixable = isFixableTarget(definition.target);
  return createRule<[TargetRuleOptions], CommentMessageId>({
    name: definition.name,
    meta: {
      type: "suggestion",
      docs: { description: definition.description, target: definition.target },
      ...removalMeta(fixable),
      schema: [schemaFor(targetTraits(definition.target))],
      defaultOptions: [{}],
      messages: {
        comment: definition.message,
        custom: CUSTOM_MESSAGE,
        [REMOVE_MESSAGE_ID]: REMOVE_MESSAGE,
      },
    },
    create(context, [options]) {
      const commentTypes = new Set(options.commentTypes ?? ALL_COMMENT_TYPES);
      const ignores = options.ignores ?? [];
      const reportComment = createCommentReporter(context);
      return {
        "Program:exit"() {
          const allowed = allowedCommentsOf(context.sourceCode, context.settings, options.allow);
          for (const [comment, classification] of classificationsOf(
            context.sourceCode,
            context.settings,
          )) {
            if (
              classification.target === definition.target &&
              commentTypes.has(commentTypeOf(comment)) &&
              !allowed.has(comment) &&
              !isIgnored(classification, ignores)
            ) {
              reportComment({ comment, message: options.message, fixable });
            }
          }
        },
      };
    },
  });
}
