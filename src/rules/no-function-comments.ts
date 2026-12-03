import { Targets } from "../classifier.js";
import { createTargetRule } from "../target-rule.js";

/** The `no-function-comments` rule: disallows comments on functions. */
export const noFunctionComments = createTargetRule({
  name: "no-function-comments",
  target: Targets.Function,
  description: "Disallow comments on functions",
  message:
    "Remove this comment on a function. Make its name and parameters say it, or document the interface it implements.",
  filters: { exported: true },
});
