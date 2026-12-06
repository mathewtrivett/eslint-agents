import { Targets } from "../classification.js";
import { createTargetRule } from "../target-rule.js";
import { Traits } from "../traits.js";

export const noEnumComments = createTargetRule({
  name: "no-enum-comments",
  target: Targets.Enum,
  description: "Disallow comments on enums",
  message: "Remove this comment on an enum. Make its name and members say it.",
  traits: [Traits.Exported],
});
