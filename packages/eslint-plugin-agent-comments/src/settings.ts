import type { TSESLint } from "@typescript-eslint/utils";

import { memoize } from "./memoize.js";
import { PLUGIN_NAMESPACE } from "./namespace.js";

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
  "[#@] source(?:Mapping)?URL=",
  "#(?:end)?region\\b",
  "NOSONAR\\b",
  "nosemgrep\\b",
  "cspell:",
  "noinspection\\b",
  "@refresh\\b",
  "!",
];

export const CASE_INSENSITIVE_DIRECTIVES: readonly string[] = [
  "[\\s\\S]*falls?\\s?through",
  "no default\\s*$",
];

export const NEXT_LINE_DIRECTIVES: readonly string[] = [
  "eslint-disable-next-line\\b",
  "oxlint-disable-next-line\\b",
  "@ts-(?:expect-error|ignore)\\b",
  "(?:prettier|dprint|biome|deno-lint)-ignore(?!-)",
  "(?:istanbul|c8|v8) ignore next\\b",
];

export const DEFAULT_TYPE_TAGS: readonly string[] = [
  "type",
  "typedef",
  "callback",
  "import",
  "satisfies",
  "template",
  "overload",
  "param",
  "arg",
  "argument",
  "returns",
  "return",
  "property",
  "prop",
  "this",
  "enum",
  "extends",
  "augments",
  "implements",
];

export const LINE_COUNT_DIRECTIVE = /^(?:istanbul|c8|v8) ignore next (\d+)/;

export interface ResolvedSettings {
  directives: readonly RegExp[];
  nextLineDirectives: readonly RegExp[];
  typeTags: ReadonlySet<string>;
}

const compile = (sources: readonly string[], flags = ""): RegExp[] =>
  sources.map((source) => new RegExp(`^(?:${source})`, flags));

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string");

export const readSettings = memoize(
  (settings: TSESLint.SharedConfigurationSettings): ResolvedSettings => {
    const raw: unknown = settings[PLUGIN_NAMESPACE];
    const own: Record<string, unknown> = typeof raw === "object" && raw !== null ? { ...raw } : {};
    const extraDirectives = isStringArray(own.directives) ? own.directives : [];
    return {
      directives: [
        ...compile([...DEFAULT_DIRECTIVES, ...extraDirectives]),
        ...compile(CASE_INSENSITIVE_DIRECTIVES, "i"),
      ],
      nextLineDirectives: compile([...NEXT_LINE_DIRECTIVES, ...extraDirectives]),
      typeTags: new Set(isStringArray(own.typeTags) ? own.typeTags : DEFAULT_TYPE_TAGS),
    };
  },
);
