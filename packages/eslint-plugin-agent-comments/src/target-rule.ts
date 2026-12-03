import type { JSONSchema4 } from "@typescript-eslint/utils/json-schema";

import {
  Accessibilities,
  createCommentClassifier,
  type Classification,
  type Target,
} from "./classifier.js";
import { ALL_COMMENT_TYPES, commentTypeOf, commentTypesSchema } from "./comment-types.js";
import { createRule } from "./create-rule.js";
import type { TargetRuleOptions } from "./options.js";

export interface TargetFilters {
  exported?: true;
  implements?: true;
  static?: true;
  kind?: readonly string[];
  accessibility?: true;
}

export interface TargetRuleDefinition {
  name: string;
  target: Target;
  description: string;
  message: string;
  filters?: TargetFilters;
}

const booleanFilter = (description: string): JSONSchema4 => ({ type: "boolean", description });

const listFilter = (values: readonly string[], description: string): JSONSchema4 => ({
  type: "array",
  items: { type: "string", enum: [...values] },
  uniqueItems: true,
  minItems: 1,
  description,
});

const schemaFor = (filters: TargetFilters): JSONSchema4 => {
  const properties: Record<string, JSONSchema4> = { commentTypes: commentTypesSchema };
  if (filters.exported) {
    properties.exported = booleanFilter(
      "Only declarations that are (true) or are not (false) exported. For a member, the declaration it belongs to.",
    );
  }
  if (filters.implements) {
    properties.implements = booleanFilter(
      "Only classes, or members of classes, that have (true) or lack (false) an implements clause.",
    );
  }
  if (filters.static) {
    properties.static = booleanFilter("Only members that are (true) or are not (false) static.");
  }
  if (filters.kind) {
    properties.kind = listFilter(filters.kind, "Only declarations of these kinds.");
  }
  if (filters.accessibility) {
    properties.accessibility = listFilter(
      Object.values(Accessibilities),
      "Only members with one of these accessibilities.",
    );
  }
  return { type: "object", properties, additionalProperties: false };
};

const matchesYesNo = (wanted: boolean | undefined, actual: boolean | undefined): boolean =>
  wanted === undefined || wanted === actual;

const matchesOneOf = (wanted: readonly string[] | undefined, actual: string | undefined): boolean =>
  wanted === undefined || (actual !== undefined && wanted.includes(actual));

const matchesFilters = (classification: Classification, options: TargetRuleOptions): boolean =>
  matchesYesNo(options.exported, classification.exported) &&
  matchesYesNo(options.implements, classification.implements) &&
  matchesYesNo(options.static, classification.static) &&
  matchesOneOf(options.kind, classification.kind) &&
  matchesOneOf(options.accessibility, classification.accessibility);

export function createTargetRule(definition: TargetRuleDefinition) {
  return createRule<[TargetRuleOptions], "comment">({
    name: definition.name,
    meta: {
      type: "suggestion",
      docs: { description: definition.description },
      schema: [schemaFor(definition.filters ?? {})],
      defaultOptions: [{}],
      messages: { comment: definition.message },
    },
    defaultOptions: [{}],
    create(context, [options]) {
      const classifier = createCommentClassifier(context.sourceCode, context.settings);
      const commentTypes = new Set(options.commentTypes ?? ALL_COMMENT_TYPES);
      return {
        ...classifier.visitors,
        "Program:exit"() {
          for (const [comment, classification] of classifier.classify()) {
            if (
              classification.target === definition.target &&
              commentTypes.has(commentTypeOf(comment)) &&
              matchesFilters(classification, options)
            ) {
              context.report({ loc: comment.loc, messageId: "comment" });
            }
          }
        },
      };
    },
  });
}
