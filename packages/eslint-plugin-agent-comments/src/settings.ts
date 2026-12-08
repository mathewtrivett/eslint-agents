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
  "@(?:jest|vitest)-environment\\b",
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
  unicode?: boolean;
  flags?: string;
}

export const compilePatterns = (
  sources: readonly string[],
  { from, anchored = false, unicode = true, flags = "" }: CompileOptions,
): RegExp[] =>
  sources.map((source) => {
    try {
      return new RegExp(anchored ? `^(?:${source})` : source, unicode ? `u${flags}` : flags);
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
    const extraDirectives = compilePatterns(isStringArray(own.directives) ? own.directives : [], {
      from: `${SETTINGS}.directives`,
      anchored: true,
      unicode: false,
    });
    const builtIn = (sources: readonly string[], flags = ""): RegExp[] =>
      compilePatterns(sources, {
        from: "agent-comments' built-in directives",
        anchored: true,
        flags,
      });
    return {
      allow: compilePatterns(isStringArray(own.allow) ? own.allow : [], {
        from: `${SETTINGS}.allow`,
      }),
      directives: [
        ...builtIn(DEFAULT_DIRECTIVES),
        ...extraDirectives,
        ...builtIn(CASE_INSENSITIVE_DIRECTIVES, "i"),
      ],
      nextLineDirectives: [...builtIn(NEXT_LINE_DIRECTIVES), ...extraDirectives],
    };
  },
);
