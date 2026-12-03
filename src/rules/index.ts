import { noComments } from "./no-comments.js";
import { noFileHeaderComments } from "./no-file-header-comments.js";
import { noImplementationComments } from "./no-implementation-comments.js";
import { noInternalComments } from "./no-internal-comments.js";
import { noStatementComments } from "./no-statement-comments.js";
import { noTrailingComments } from "./no-trailing-comments.js";

/** Every rule in the plugin, by name. */
export const rules = {
  "no-comments": noComments,
  "no-file-header-comments": noFileHeaderComments,
  "no-implementation-comments": noImplementationComments,
  "no-internal-comments": noInternalComments,
  "no-statement-comments": noStatementComments,
  "no-trailing-comments": noTrailingComments,
};
