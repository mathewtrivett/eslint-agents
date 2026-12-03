import { Places } from "../classifier.js";
import { createRule } from "../create-rule.js";
import { placeRuleDefaults, placeRuleSchema, reportPlace } from "../place-rule.js";

/** The `no-statement-comments` rule: Disallow a comment inside a body or on a plain statement. */
export const noStatementComments = createRule({
  name: "no-statement-comments",
  meta: {
    type: "suggestion",
    docs: { description: "Disallow a comment inside a body or on a plain statement" },
    schema: placeRuleSchema,
    defaultOptions: placeRuleDefaults,
    messages: {
      statement:
        "Remove this comment. Make the code say it with clearer names, or move the reason into the JSDoc of the contract it belongs to.",
    },
  },
  defaultOptions: placeRuleDefaults,
  create(context, [options]) {
    return reportPlace(context, options, (classification) => {
      if (classification.place !== Places.Statement) return undefined;
      return { messageId: "statement" };
    });
  },
});
