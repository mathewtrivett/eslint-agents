import { createRuleCreator } from "eslint-agents-kit";

import packageJson from "../package.json" with { type: "json" };
import type { Target } from "./classification.js";

export interface AgentCommentsDocs {
  target?: Target;
}

export const createRule = createRuleCreator<AgentCommentsDocs>(packageJson);
