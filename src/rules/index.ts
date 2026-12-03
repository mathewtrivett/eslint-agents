import { noClassComments } from "./no-class-comments.js";
import { noClassMemberComments } from "./no-class-member-comments.js";
import { noComments } from "./no-comments.js";
import { noEnumComments } from "./no-enum-comments.js";
import { noEnumMemberComments } from "./no-enum-member-comments.js";
import { noFileHeaderComments } from "./no-file-header-comments.js";
import { noFunctionComments } from "./no-function-comments.js";
import { noInterfaceComments } from "./no-interface-comments.js";
import { noNamespaceComments } from "./no-namespace-comments.js";
import { noStatementComments } from "./no-statement-comments.js";
import { noTrailingComments } from "./no-trailing-comments.js";
import { noTypeComments } from "./no-type-comments.js";
import { noTypeMemberComments } from "./no-type-member-comments.js";
import { noVariableComments } from "./no-variable-comments.js";

/** Every rule in the plugin, by name. */
export const rules = {
  "no-class-comments": noClassComments,
  "no-class-member-comments": noClassMemberComments,
  "no-comments": noComments,
  "no-enum-comments": noEnumComments,
  "no-enum-member-comments": noEnumMemberComments,
  "no-file-header-comments": noFileHeaderComments,
  "no-function-comments": noFunctionComments,
  "no-interface-comments": noInterfaceComments,
  "no-namespace-comments": noNamespaceComments,
  "no-statement-comments": noStatementComments,
  "no-trailing-comments": noTrailingComments,
  "no-type-comments": noTypeComments,
  "no-type-member-comments": noTypeMemberComments,
  "no-variable-comments": noVariableComments,
};
