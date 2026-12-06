import { Targets } from "../classification.js";
import { createTargetRule } from "../target-rule.js";
import { Traits, VariableKinds } from "../traits.js";

export const noVariableComments = createTargetRule({
  name: "no-variable-comments",
  target: Targets.Variable,
  description: "Disallow comments on module-level variables",
  message:
    "Remove this comment on a variable. Make its name say it, or give its value a type that does.",
  traits: [Traits.Exported, ...VariableKinds],
});
