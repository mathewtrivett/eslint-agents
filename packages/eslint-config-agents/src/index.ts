import type { Linter } from "eslint";
import agentComments from "eslint-plugin-agent-comments";
import agentTypes from "eslint-plugin-agent-types";

export type Preset = "recommended" | "strict";

export type AgentsConfigs = Record<Preset, Linter.Config[]>;

const configs: AgentsConfigs = {
  recommended: [agentComments.configs.recommended, agentTypes.configs.recommended],
  strict: [agentComments.configs.strict, agentTypes.configs.recommended],
};

export default configs;
