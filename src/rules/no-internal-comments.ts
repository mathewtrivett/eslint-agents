import { Places, Subjects } from "../classifier.js";
import { createRule } from "../create-rule.js";
import { placeRuleDefaults, placeRuleSchema, reportPlace } from "../place-rule.js";

/** The `no-internal-comments` rule: Disallow JSDoc on a function, class, variable or class member that is not exported. */
export const noInternalComments = createRule({
  name: "no-internal-comments",
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Disallow JSDoc on a function, class, variable or class member that is not exported",
    },
    schema: placeRuleSchema,
    defaultOptions: placeRuleDefaults,
    messages: {
      internal:
        "This {{subject}} is not exported, so its JSDoc documents no contract. Remove it, export the {{subject}} if callers rely on it, or make the code say it.",
      internalMember:
        "This class is not exported, so JSDoc on its members documents no contract. Remove it, export the class if callers rely on it, or make the code say it.",
    },
  },
  defaultOptions: placeRuleDefaults,
  create(context, [options]) {
    return reportPlace(context, options, (classification) => {
      if (classification.place !== Places.Internal) return undefined;
      if (classification.subject === Subjects.Member) return { messageId: "internalMember" };
      return {
        messageId: "internal",
        data: { subject: classification.subject ?? Subjects.Function },
      };
    });
  },
});
