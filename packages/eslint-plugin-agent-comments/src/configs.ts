import type { Linter } from "eslint";
import type { Preset } from "eslint-agents-kit";

import type { RuleName } from "./rules/index.js";

const onlyExported: Linter.RuleEntry = ["error", { ignores: ["exported"] }];

export const createConfigs = (preset: Preset<RuleName>) => ({
  recommended: preset("recommended", {
    "no-file-header-comments": "error",
    "no-statement-comments": "error",
    "no-trailing-comments": "error",
    "no-function-comments": onlyExported,
    "no-variable-comments": onlyExported,
    "no-class-comments": onlyExported,
    "no-class-member-comments": onlyExported,
    "no-enum-comments": onlyExported,
    "no-enum-member-comments": onlyExported,
    "no-type-comments": onlyExported,
    "no-type-member-comments": onlyExported,
    "no-namespace-comments": onlyExported,
  }),
  strict: preset("strict", { "no-comments": "error" }),
});
