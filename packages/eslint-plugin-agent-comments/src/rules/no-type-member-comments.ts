import { Targets } from "../classifier.js";
import { createTargetRule } from "../target-rule.js";
import { ExportTraits, TypeMemberKinds } from "../traits.js";

export const noTypeMemberComments = createTargetRule({
  name: "no-type-member-comments",
  target: Targets.TypeMember,
  description: "Disallow comments on members of interfaces and type literals",
  message: "Remove this comment on a type member. Make its name say it.",
  traits: [...ExportTraits, ...TypeMemberKinds],
});
