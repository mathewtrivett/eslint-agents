import { Targets } from "../classifier.js";
import { createTargetRule } from "../target-rule.js";

/** The `no-namespace-comments` rule: disallows comments on namespaces and module declarations. */
export const noNamespaceComments = createTargetRule({
  name: "no-namespace-comments",
  target: Targets.Namespace,
  description: "Disallow comments on namespaces and module declarations",
  message: "Remove this comment on a namespace. Make its name and contents say it.",
  filters: { exported: true },
});
