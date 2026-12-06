import type { Preset } from "eslint-agents-kit";

import type { RuleName } from "./rules/index.js";

export const createConfigs = (preset: Preset<RuleName>) => ({
  recommended: preset("recommended", { "no-inline-object-types": "error" }),
});
