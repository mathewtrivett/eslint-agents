import { Targets } from "../classifier.js";
import { createTargetRule } from "../target-rule.js";
import { ExportTraits, InterfaceTraits } from "../traits.js";

export const noClassComments = createTargetRule({
  name: "no-class-comments",
  target: Targets.Class,
  description: "Disallow comments on classes",
  message:
    "Remove this comment on a class. Make its name say it, or document the interface it implements.",
  traits: [...ExportTraits, ...InterfaceTraits],
});
