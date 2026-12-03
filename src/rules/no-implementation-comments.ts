import { Places, Subjects } from "../classifier.js";
import { createRule } from "../create-rule.js";
import { placeRuleDefaults, placeRuleSchema, reportPlace } from "../place-rule.js";

/** The `no-implementation-comments` rule: Disallow JSDoc on a class that implements an interface, or on its public members. */
export const noImplementationComments = createRule({
  name: "no-implementation-comments",
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Disallow JSDoc on a class that implements an interface, or on its public members",
    },
    schema: placeRuleSchema,
    defaultOptions: placeRuleDefaults,
    messages: {
      implementationClass:
        "The interface this class implements documents it. Remove this comment, or add what is missing to the interface.",
      implementationMember:
        "This member implements the class's interface, which documents it. Remove this comment, add what is missing to the interface, or make the member private if only this class uses it.",
    },
  },
  defaultOptions: placeRuleDefaults,
  create(context, [options]) {
    return reportPlace(context, options, (classification) => {
      if (classification.place !== Places.Implementation) return undefined;
      return {
        messageId:
          classification.subject === Subjects.Member
            ? "implementationMember"
            : "implementationClass",
      };
    });
  },
});
