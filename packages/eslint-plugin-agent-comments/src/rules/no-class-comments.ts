import { Targets } from "../classification.js";
import { createTargetRule } from "../target-rule.js";
import { Traits } from "../traits.js";

export const noClassComments = createTargetRule({
  name: "no-class-comments",
  target: Targets.Class,
  description: "Disallow comments on classes",
  message:
    "Remove this comment on a class. Make its name say it, or document the interface it implements.",
  traits: [Traits.Exported, Traits.Implements],
});
