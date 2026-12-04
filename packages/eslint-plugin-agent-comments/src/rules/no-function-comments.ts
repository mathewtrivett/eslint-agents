import { Targets } from "../classifier.js";
import { createTargetRule } from "../target-rule.js";
import { ExportTraits } from "../traits.js";

export const noFunctionComments = createTargetRule({
  name: "no-function-comments",
  target: Targets.Function,
  description: "Disallow comments on functions",
  message:
    "Remove this comment on a function. Make its name and parameters say it, or document the interface it implements.",
  traits: ExportTraits,
});
