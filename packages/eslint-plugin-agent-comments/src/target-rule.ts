import type { TSESLint, TSESTree } from "@typescript-eslint/utils";
import type { JSONSchema4 } from "@typescript-eslint/utils/json-schema";

import { createCommentClassifier, type Target } from "./classifier.js";
import { ALL_COMMENT_TYPES, commentTypeOf, commentTypesSchema } from "./comment-types.js";
import { createRule } from "./create-rule.js";
import { commentRemover, fixSchema, REMOVE_MESSAGE, REMOVE_MESSAGE_ID } from "./fix.js";
import { CUSTOM_MESSAGE, messageSchema } from "./messages.js";
import type { FixableTargetRuleOptions } from "./options.js";
import { readSettings } from "./settings.js";
import { ignoresSchema, isIgnored, type Trait } from "./traits.js";

export interface TargetRuleDefinition {
  name: string;
  target: Target;
  description: string;
  message: string;
  traits?: readonly Trait[];
  fixable?: boolean;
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

type MessageId = "comment" | "custom" | typeof REMOVE_MESSAGE_ID;

export function createTargetRule(definition: TargetRuleDefinition) {
  const fixable = definition.fixable ?? false;
  return createRule<[FixableTargetRuleOptions], MessageId>({
    name: definition.name,
    meta: {
      type: "suggestion",
      docs: { description: definition.description },
      ...(fixable ? { fixable: "code" } : {}),
      hasSuggestions: true,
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
      const { directives } = readSettings(context.settings);
      const fixing = fixable && options.fix === true;
      const report = (comment: TSESTree.Comment): void => {
        const remove = commentRemover(context.sourceCode, comment, directives);
        const suggest: TSESLint.ReportSuggestionArray<MessageId> = remove
          ? [{ messageId: REMOVE_MESSAGE_ID, fix: remove }]
          : [];
        const remedy = { suggest, ...(fixing && remove ? { fix: remove } : {}) };
        if (options.message === undefined) {
          context.report({ loc: comment.loc, messageId: "comment", ...remedy });
        } else {
          context.report({
            loc: comment.loc,
            messageId: "custom",
            data: { message: options.message },
            ...remedy,
          });
        }
      };
      return {
        "*": classifier.visit,
        "Program:exit"() {
          for (const [comment, classification] of classifier.classify()) {
            if (
              classification.target === definition.target &&
              commentTypes.has(commentTypeOf(comment)) &&
              !isIgnored(classification, ignores)
            ) {
              report(comment);
            }
          }
        },
      };
    },
  });
}
