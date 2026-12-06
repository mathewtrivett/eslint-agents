import { Targets } from "../classification.js";
import { createTargetRule } from "../target-rule.js";

export const noFileHeaderComments = createTargetRule({
  name: "no-file-header-comments",
  target: Targets.FileHeader,
  description:
    "Disallow a comment before the file's first statement that is not attached to a declaration",
  message:
    "Remove this file header comment, or move what it says onto the declaration it describes.",
});
