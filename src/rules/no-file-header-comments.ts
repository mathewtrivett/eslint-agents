import { Places } from "../classifier.js";
import { createRule } from "../create-rule.js";
import { placeRuleDefaults, placeRuleSchema, reportPlace } from "../place-rule.js";

/** The `no-file-header-comments` rule: Disallow a comment before the file's first statement that is not that statement's JSDoc. */
export const noFileHeaderComments = createRule({
  name: "no-file-header-comments",
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Disallow a comment before the file's first statement that is not that statement's JSDoc",
    },
    schema: placeRuleSchema,
    defaultOptions: placeRuleDefaults,
    messages: {
      fileHeader:
        "Remove this file header comment, or move what it says onto the declaration it describes.",
    },
  },
  defaultOptions: placeRuleDefaults,
  create(context, [options]) {
    return reportPlace(context, options, (classification) => {
      if (classification.place !== Places.FileHeader) return undefined;
      return { messageId: "fileHeader" };
    });
  },
});
