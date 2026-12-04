import type { JSONSchema4 } from "@typescript-eslint/utils/json-schema";

import { createCommentClassifier, type Target } from "./classifier.js";
import { ALL_COMMENT_TYPES, commentTypeOf, commentTypesSchema } from "./comment-types.js";
import { createRule } from "./create-rule.js";
import {
  createCommentReporter,
  fixSchema,
  isFixableTarget,
  REMOVE_MESSAGE,
  REMOVE_MESSAGE_ID,
  removalMeta,
  type CommentMessageId,
} from "./fix.js";
import { CUSTOM_MESSAGE, messageSchema } from "./messages.js";
import type { FixableTargetRuleOptions } from "./options.js";
import { ignoresSchema, isIgnored, type Trait } from "./traits.js";

export interface TargetRuleDefinition {
  name: string;
  target: Target;
  description: string;
  message: string;
  traits?: readonly Trait[];
}

const schemaFor = (traits: readonly Trait[], fixable: boolean): JSONSchema4 => ({
  type: "object",
  properties: {
    commentTypes: commentTypesSchema,
    message: messageSchema,
    ...(traits.length === 0
      ? {}
      : {
          ignores: ignoresSchema(traits),
        }),
    ...(fixable ? { fix: fixSchema } : {}),
  },
  additionalProperties: false,
});

export function createTargetRule(definition: TargetRuleDefinition) {
  const fixable = isFixableTarget(definition.target);
  return createRule<[FixableTargetRuleOptions], CommentMessageId>({
    name: definition.name,
    meta: {
      type: "suggestion",
      docs: { description: definition.description },
      ...removalMeta(fixable),
      schema: [schemaFor(definition.traits ?? [], fixable)],
      defaultOptions: [{}],
      messages: {
        comment: definition.message,
        custom: CUSTOM_MESSAGE,
        [REMOVE_MESSAGE_ID]: REMOVE_MESSAGE,
      },
    },
    defaultOptions: [{}],
    create(context, [options]) {
      const classifier = createCommentClassifier(context.sourceCode, context.settings);
      const commentTypes = new Set(options.commentTypes ?? ALL_COMMENT_TYPES);
      const ignores = options.ignores ?? [];
      const fixing = fixable && options.fix === true;
      const reportComment = createCommentReporter(context);
      return {
        "*": classifier.visit,
        "Program:exit"() {
          for (const [comment, classification] of classifier.classify()) {
            if (
              classification.target === definition.target &&
              commentTypes.has(commentTypeOf(comment)) &&
              !isIgnored(classification, ignores)
            ) {
              reportComment({ comment, message: options.message, fix: fixing });
            }
          }
        },
      };
    },
  });
}
