import { Targets } from "../classifier.js";
import { createTargetRule } from "../target-rule.js";

/** The `no-type-comments` rule: disallows comments on type aliases. */
export const noTypeComments = createTargetRule({
  name: "no-type-comments",
  target: Targets.Type,
  description: "Disallow comments on type aliases",
  message: "Remove this comment on a type alias. Make its name say it.",
  filters: { exported: true },
});
