import { Targets } from "../classifier.js";
import { createTargetRule } from "../target-rule.js";

/** The `no-trailing-comments` rule: disallows a comment on the same line as code. */
export const noTrailingComments = createTargetRule({
  name: "no-trailing-comments",
  target: Targets.Trailing,
  description: "Disallow a comment on the same line as code",
  message:
    "Remove this comment, or make the code on this line say it with a clearer name or a named constant.",
});
