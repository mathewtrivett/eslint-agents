import { Targets } from "../classifier.js";
import { createTargetRule } from "../target-rule.js";

/** The `no-class-comments` rule: disallows comments on classes. */
export const noClassComments = createTargetRule({
  name: "no-class-comments",
  target: Targets.Class,
  description: "Disallow comments on classes",
  message:
    "Remove this comment on a class. Make its name say it, or document the interface it implements.",
  filters: { exported: true, implements: true },
});
