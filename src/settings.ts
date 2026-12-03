import type { TSESLint } from "@typescript-eslint/utils";

/** The key the plugin reads in ESLint's shared `settings`. */
export const SETTINGS_KEY = "agent-comments";

/** The default `contracts`: interfaces, type aliases and their members. */
export const DEFAULT_CONTRACTS: readonly string[] = [
  "TSInterfaceDeclaration",
  "TSTypeAliasDeclaration",
  "TSPropertySignature",
  "TSMethodSignature",
];

/**
 * Comments that tools read rather than people, matched against the start of a comment's text
 * after leading `*` and whitespace. No rule reports them.
 */
export const DEFAULT_DIRECTIVES: readonly string[] = [
  "eslint-disable",
  "eslint-enable",
  "eslint-env\\b",
  "eslint\\s",
  "globals?\\s",
  "exported\\s",
  "@ts-(?:expect-error|ignore|nocheck|check)\\b",
  "prettier-ignore\\b",
  "dprint-ignore\\b",
  "biome-ignore\\b",
  "oxlint-(?:disable|enable)",
  "deno-lint-ignore",
  "(?:istanbul|c8|v8) ignore\\b",
  "webpack[A-Z]",
  "@vite-ignore\\b",
  "[#@]__(?:PURE|NO_SIDE_EFFECTS)__",
  "@jsx(?:ImportSource|Runtime|Frag)?\\b",
  "/\\s*<(?:reference|amd-module|amd-dependency)\\b",
  "@(?:license|preserve)\\b",
  "!",
];

/** The plugin's shared settings, read from `settings["agent-comments"]`. */
export interface AgentCommentsSettings {
  /**
   * Selectors for the nodes whose JSDoc documents a contract. No place rule reports a JSDoc
   * comment attached to one of them. Replaces the defaults when set.
   */
  contracts?: string[];
  /** Regular expression sources for further directive comments, added to the defaults. */
  directives?: string[];
}

/** The settings every rule uses, with defaults applied. */
export interface ResolvedSettings {
  /** Selectors for the nodes whose JSDoc documents a contract. */
  contracts: readonly string[];
  /** Patterns that mark a comment as a directive. */
  directives: readonly RegExp[];
}

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string");

/** Reads the plugin's shared settings and applies their defaults. */
export function readSettings(settings: TSESLint.SharedConfigurationSettings): ResolvedSettings {
  const raw: unknown = settings[SETTINGS_KEY];
  const own: Record<string, unknown> = typeof raw === "object" && raw !== null ? { ...raw } : {};
  const contracts = isStringArray(own.contracts) ? own.contracts : DEFAULT_CONTRACTS;
  const extraDirectives = isStringArray(own.directives) ? own.directives : [];
  return {
    contracts,
    directives: [...DEFAULT_DIRECTIVES, ...extraDirectives].map(
      (source) => new RegExp(`^(?:${source})`),
    ),
  };
}
