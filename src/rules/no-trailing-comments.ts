import { Places } from "../classifier.js";
import { createRule } from "../create-rule.js";
import { placeRuleDefaults, placeRuleSchema, reportPlace } from "../place-rule.js";

/** The `no-trailing-comments` rule: Disallow a comment on the same line as code. */
export const noTrailingComments = createRule({
  name: "no-trailing-comments",
  meta: {
    type: "suggestion",
    docs: { description: "Disallow a comment on the same line as code" },
    schema: placeRuleSchema,
    defaultOptions: placeRuleDefaults,
    messages: {
      trailing:
        "Remove this comment, or make the code on this line say it with a clearer name or a named constant.",
    },
  },
  defaultOptions: placeRuleDefaults,
  create(context, [options]) {
    return reportPlace(context, options, (classification) => {
      if (classification.place !== Places.Trailing) return undefined;
      return { messageId: "trailing" };
    });
  },
});
