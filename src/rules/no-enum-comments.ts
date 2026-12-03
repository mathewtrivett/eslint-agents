import { Targets } from "../classifier.js";
import { createTargetRule } from "../target-rule.js";

/** The `no-enum-comments` rule: disallows comments on enums. */
export const noEnumComments = createTargetRule({
  name: "no-enum-comments",
  target: Targets.Enum,
  description: "Disallow comments on enums",
  message: "Remove this comment on an enum. Make its name and members say it.",
  filters: { exported: true },
});
