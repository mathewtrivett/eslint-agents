import { createRuleCreator } from "eslint-agents-kit";

import packageJson from "../package.json" with { type: "json" };

export const createRule = createRuleCreator(packageJson);
