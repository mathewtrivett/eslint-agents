import { Targets } from "../classifier.js";
import { createTargetRule } from "../target-rule.js";

export const noClassMemberComments = createTargetRule({
  name: "no-class-member-comments",
  target: Targets.ClassMember,
  description: "Disallow comments on class members",
  message:
    "Remove this comment on a class member. Make its name say it, or document the interface the class implements.",
  filters: {
    exported: true,
    implements: true,
    static: true,
    accessibility: true,
    kind: ["constructor", "method", "get", "set", "property"],
  },
});
