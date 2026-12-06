import { Targets } from "../classification.js";
import { createTargetRule } from "../target-rule.js";
import { Traits } from "../traits.js";

export const noNamespaceComments = createTargetRule({
  name: "no-namespace-comments",
  target: Targets.Namespace,
  description: "Disallow comments on namespaces and module declarations",
  message: "Remove this comment on a namespace. Make its name and contents say it.",
  traits: [Traits.Exported],
});
