import { Targets } from "../classifier.js";
import { createTargetRule } from "../target-rule.js";

export const noTypeComments = createTargetRule({
  name: "no-type-comments",
  target: Targets.Type,
  description: "Disallow comments on interfaces and type aliases",
  message: "Remove this comment on a type. Make its name and members say it.",
  filters: { exported: true, kind: ["interface", "typeAlias"] },
});
