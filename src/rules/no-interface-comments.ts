import { Targets } from "../classifier.js";
import { createTargetRule } from "../target-rule.js";

/** The `no-interface-comments` rule: disallows comments on interfaces. */
export const noInterfaceComments = createTargetRule({
  name: "no-interface-comments",
  target: Targets.Interface,
  description: "Disallow comments on interfaces",
  message: "Remove this comment on an interface. Make its name and members say it.",
  filters: { exported: true },
});
