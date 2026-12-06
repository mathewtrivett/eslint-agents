import { Targets } from "../classification.js";
import { createTargetRule } from "../target-rule.js";
import { Traits, TypeMemberKinds } from "../traits.js";

export const noTypeMemberComments = createTargetRule({
  name: "no-type-member-comments",
  target: Targets.TypeMember,
  description: "Disallow comments on members of interfaces and type literals",
  message: "Remove this comment on a type member. Make its name say it.",
  traits: [Traits.Exported, ...TypeMemberKinds],
});
