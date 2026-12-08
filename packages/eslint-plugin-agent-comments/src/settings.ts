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

export const LINE_COUNT_DIRECTIVE = /^(?:istanbul|c8|v8) ignore next (\d+)/;

export interface ResolvedSettings {
  allow: readonly RegExp[];
  directives: readonly RegExp[];
  nextLineDirectives: readonly RegExp[];
}

interface CompileOptions {
  from: string;
  anchored?: boolean;
  flags?: string;
}

export const compilePatterns = (
  sources: readonly string[],
  { from, anchored = false, flags = "" }: CompileOptions,
): RegExp[] =>
  sources.map((source) => {
    try {
      return new RegExp(anchored ? `^(?:${source})` : source, `u${flags}`);
    } catch (cause) {
      const reason = cause instanceof Error ? `: ${cause.message}` : "";
      const message = `${from} has an invalid regular expression ${JSON.stringify(source)}${reason}`;
      throw new Error(message, { cause });
    }
  });

const SETTINGS = `settings["${PLUGIN_NAMESPACE}"]`;

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string");

export const readSettings = memoize(
  (settings: TSESLint.SharedConfigurationSettings): ResolvedSettings => {
    const raw: unknown = settings[PLUGIN_NAMESPACE];
    const own: Record<string, unknown> = typeof raw === "object" && raw !== null ? { ...raw } : {};
    const extraDirectives = isStringArray(own.directives) ? own.directives : [];
    return {
      allow: compilePatterns(isStringArray(own.allow) ? own.allow : [], {
        from: `${SETTINGS}.allow`,
      }),
      directives: [
        ...compilePatterns([...DEFAULT_DIRECTIVES, ...extraDirectives], {
          from: `${SETTINGS}.directives`,
          anchored: true,
        }),
        ...compilePatterns(CASE_INSENSITIVE_DIRECTIVES, {
          from: "agent-comments' built-in directives",
          anchored: true,
          flags: "i",
        }),
      ],
      nextLineDirectives: compilePatterns([...NEXT_LINE_DIRECTIVES, ...extraDirectives], {
        from: `${SETTINGS}.directives`,
        anchored: true,
      }),
    };
  },
);
