import { Targets } from "../classifier.js";
import { createTargetRule } from "../target-rule.js";

export const noTrailingComments = createTargetRule({
  name: "no-trailing-comments",
  target: Targets.Trailing,
  fixable: true,
  description: "Disallow a comment on the same line as code",
  message:
    "Remove this comment, or make the code on this line say it with a clearer name or a named constant.",
});
