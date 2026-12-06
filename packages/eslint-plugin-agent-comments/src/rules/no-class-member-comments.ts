import { Targets } from "../classification.js";
import { createTargetRule } from "../target-rule.js";
import { Traits, AccessibilityTraits, ClassMemberKinds } from "../traits.js";

export const noClassMemberComments = createTargetRule({
  name: "no-class-member-comments",
  target: Targets.ClassMember,
  description: "Disallow comments on class members",
  message:
    "Remove this comment on a class member. Make its name say it, or document the interface the class implements.",
  traits: [
    Traits.Exported,
    Traits.Implements,
    Traits.Static,
    ...AccessibilityTraits,
    ...ClassMemberKinds,
  ],
});
