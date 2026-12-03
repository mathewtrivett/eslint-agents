import { Targets } from "../classifier.js";
import { createTargetRule } from "../target-rule.js";

/** The `no-type-member-comments` rule: disallows comments on members of interfaces and type literals. */
export const noTypeMemberComments = createTargetRule({
  name: "no-type-member-comments",
  target: Targets.TypeMember,
  description: "Disallow comments on members of interfaces and type literals",
  message: "Remove this comment on a type member. Make its name say it.",
});
