import type { JSONSchema4 } from "@typescript-eslint/utils/json-schema";

import { createCommentClassifier, type Target } from "./classifier.js";
import { ALL_COMMENT_TYPES, commentTypeOf, commentTypesSchema } from "./comment-types.js";
import { createRule } from "./create-rule.js";
import type { TargetRuleOptions } from "./options.js";
import { ignoresSchema, isIgnored, type Trait } from "./traits.js";

export interface TargetRuleDefinition {
  name: string;
  target: Target;
  description: string;
  message: string;
  traits?: readonly Trait[];
}

const schemaFor = (traits: readonly Trait[]): JSONSchema4 => ({
  type: "object",
  properties: {
    commentTypes: commentTypesSchema,
    ...(traits.length === 0
      ? {}
      : {
          ignores: ignoresSchema(traits),
        }),
  },
  additionalProperties: false,
});

export function createTargetRule(definition: TargetRuleDefinition) {
  return createRule<[TargetRuleOptions], "comment">({
    name: definition.name,
    meta: {
      type: "suggestion",
      docs: { description: definition.description },
      schema: [schemaFor(definition.traits ?? [])],
      defaultOptions: [{}],
      messages: { comment: definition.message },
    },
    defaultOptions: [{}],
    create(context, [options]) {
      const classifier = createCommentClassifier(context.sourceCode, context.settings);
      const commentTypes = new Set(options.commentTypes ?? ALL_COMMENT_TYPES);
      const ignores = options.ignores ?? [];
      return {
        "*": classifier.visit,
        "Program:exit"() {
          for (const [comment, classification] of classifier.classify()) {
            if (
              classification.target === definition.target &&
              commentTypes.has(commentTypeOf(comment)) &&
              !isIgnored(classification, ignores)
            ) {
              context.report({ loc: comment.loc, messageId: "comment" });
            }
          }
        },
      };
    },
  });
}
