import { Targets } from "../classifier.js";
import { createTargetRule } from "../target-rule.js";

/** The `no-statement-comments` rule: disallows a comment inside a body or on code that is not a declaration. */
export const noStatementComments = createTargetRule({
  name: "no-statement-comments",
  target: Targets.Statement,
  description: "Disallow a comment inside a body or on code that is not a declaration",
  message:
    "Remove this comment. Make the code say it with clearer names, or move the reason to the declaration it belongs to.",
});
