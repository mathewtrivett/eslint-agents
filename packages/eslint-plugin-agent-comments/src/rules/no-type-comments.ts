import { Targets } from "../classification.js";
import { createTargetRule } from "../target-rule.js";
import { Traits, TypeKinds } from "../traits.js";

export const noTypeComments = createTargetRule({
  name: "no-type-comments",
  target: Targets.Type,
  description: "Disallow comments on interfaces and type aliases",
  message: "Remove this comment on a type. Make its name and members say it.",
  traits: [Traits.Exported, ...TypeKinds],
});
