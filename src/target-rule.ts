import type { JSONSchema4 } from "@typescript-eslint/utils/json-schema";

import {
  Accessibilities,
  createCommentClassifier,
  type Accessibility,
  type Classification,
  type Target,
} from "./classifier.js";
import {
  ALL_COMMENT_TYPES,
  commentTypeOf,
  commentTypesSchema,
  type CommentType,
} from "./comment-types.js";
import { createRule } from "./create-rule.js";

/** The options a target rule takes. Each rule accepts only the filters its target has. */
export interface TargetRuleOptions {
  /** The comment types the rule reports. Defaults to every type. */
  commentTypes?: CommentType[];
  /** Only declarations that are (`true`) or are not (`false`) exported. */
  exported?: boolean;
  /** Only classes, or members of classes, that have (`true`) or lack (`false`) an `implements` clause. */
  implements?: boolean;
  /** Only class members that are (`true`) or are not (`false`) `static`. */
  static?: boolean;
  /** Only variables or class members of these kinds. */
  kind?: string[];
  /** Only class members with one of these accessibilities. */
  accessibility?: Accessibility[];
}

/** The filters a target supports: `true` for a yes-or-no filter, the allowed values for `kind`. */
export interface TargetFilters {
  /** Supports the `exported` filter. */
  exported?: true;
  /** Supports the `implements` filter. */
  implements?: true;
  /** Supports the `static` filter. */
  static?: true;
  /** Supports the `kind` filter, with these values. */
  kind?: readonly string[];
  /** Supports the `accessibility` filter. */
  accessibility?: true;
}

/** Everything that makes one target rule different from another. */
export interface TargetRuleDefinition {
  /** The rule's name, without the plugin prefix. */
  name: string;
  /** What the rule bans comments on. */
  target: Target;
  /** The rule's one-line description. */
  description: string;
  /** The message reported for each comment. */
  message: string;
  /** The filters the rule's options accept. */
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
      "Only declarations that are (true) or are not (false) exported.",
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

/** Creates a rule that bans the comments on one target, narrowed by the target's filters. */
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
