import type { JSONSchema4 } from "@typescript-eslint/utils/json-schema";

import { createCommentClassifier, type Classification, type Target } from "./classifier.js";
import { ALL_COMMENT_TYPES, commentTypeOf, commentTypesSchema } from "./comment-types.js";
import { createRule } from "./create-rule.js";
import type { TargetRuleOptions } from "./options.js";
import { matchesIgnored, negatable, traitsOf, type Trait } from "./traits.js";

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
          ignores: {
            type: "array",
            items: { type: "string", enum: negatable(traits) },
            uniqueItems: true,
            minItems: 1,
            description:
              "Ignore comments on declarations with any of these traits. A trait prefixed with ! matches declarations without it.",
          },
        }),
  },
  additionalProperties: false,
});

const isIgnored = (classification: Classification, ignores: readonly string[]): boolean => {
  const traits = traitsOf(classification);
  return ignores.some((ignored) => matchesIgnored(traits, ignored));
};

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
        ...classifier.visitors,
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
