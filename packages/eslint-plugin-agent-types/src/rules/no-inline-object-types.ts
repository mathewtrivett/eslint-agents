import { AST_NODE_TYPES, type TSESTree } from "@typescript-eslint/utils";

import { createRule } from "../create-rule.js";
import type { NoInlineObjectTypesOptions } from "../options.js";

type MessageId = "inline" | "custom";

const NAMED_OR_OUTER_TYPES: ReadonlySet<AST_NODE_TYPES> = new Set([
  AST_NODE_TYPES.TSTypeAliasDeclaration,
  AST_NODE_TYPES.TSInterfaceDeclaration,
  AST_NODE_TYPES.TSTypeLiteral,
]);

const isInsideNamedOrOuterType = (node: TSESTree.TSTypeLiteral): boolean => {
  let ancestor: TSESTree.Node | undefined = node.parent;
  while (ancestor) {
    if (NAMED_OR_OUTER_TYPES.has(ancestor.type)) return true;
    ancestor = ancestor.parent;
  }
  return false;
};

export const noInlineObjectTypes = createRule<[NoInlineObjectTypesOptions], MessageId>({
  name: "no-inline-object-types",
  meta: {
    type: "suggestion",
    docs: {
      description: "Disallow object types written inline, outside a named interface or type alias",
    },
    schema: [
      {
        type: "object",
        properties: {
          message: {
            type: "string",
            minLength: 1,
            description: "The message to report in place of the rule's own.",
          },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [{}],
    messages: {
      inline:
        "Name this object type. Declare it as an interface or type alias that says what it is, and use that name here.",
      custom: "{{message}}",
    },
  },
  defaultOptions: [{}],
  create(context, [{ message }]) {
    return {
      TSTypeLiteral(node) {
        if (isInsideNamedOrOuterType(node)) return;
        if (message === undefined) {
          context.report({ node, messageId: "inline" });
          return;
        }
        context.report({ node, messageId: "custom", data: { message } });
      },
    };
  },
});
