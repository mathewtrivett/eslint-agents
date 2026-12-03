import { Targets } from "../classifier.js";
import { createTargetRule } from "../target-rule.js";

export const noEnumMemberComments = createTargetRule({
  name: "no-enum-member-comments",
  target: Targets.EnumMember,
  description: "Disallow comments on enum members",
  message: "Remove this comment on an enum member. Make its name say it.",
  filters: { exported: true },
});
