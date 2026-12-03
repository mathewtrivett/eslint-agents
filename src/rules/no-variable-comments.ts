import { Targets } from "../classifier.js";
import { createTargetRule } from "../target-rule.js";

/** The `no-variable-comments` rule: disallows comments on module-level variables. */
export const noVariableComments = createTargetRule({
  name: "no-variable-comments",
  target: Targets.Variable,
  description: "Disallow comments on module-level variables",
  message:
    "Remove this comment on a variable. Make its name say it, or give its value a type that does.",
  filters: { exported: true, kind: ["const", "let", "var"] },
});
