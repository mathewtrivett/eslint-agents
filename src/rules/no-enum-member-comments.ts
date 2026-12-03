import { Targets } from "../classifier.js";
import { createTargetRule } from "../target-rule.js";

/** The `no-enum-member-comments` rule: disallows comments on enum members. */
export const noEnumMemberComments = createTargetRule({
  name: "no-enum-member-comments",
  target: Targets.EnumMember,
  description: "Disallow comments on enum members",
  message: "Remove this comment on an enum member. Make its name say it.",
});
