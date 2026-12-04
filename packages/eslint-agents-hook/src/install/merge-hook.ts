import type { HookInstallation } from "../harness.js";
import { isRecord } from "../json.js";
import { packageName } from "../package-name.js";

export type MergedSettings =
  | { readonly status: "added" | "present"; readonly settings: Readonly<Record<string, unknown>> }
  | { readonly status: "invalid"; readonly reason: string };

const unquote = (part: string): string => part.replace(/^["']|["']$/g, "");

const commandParts = (entry: Readonly<Record<string, unknown>>): readonly string[] => [
  ...(typeof entry.command === "string" ? entry.command.split(/\s+/) : []),
  ...(Array.isArray(entry.args) ? entry.args : []).filter((arg) => typeof arg === "string"),
];

export const runsHookBin = (entry: unknown, binPath: string): boolean =>
  isRecord(entry) &&
  commandParts(entry)
    .map(unquote)
    .some((part) => part === packageName || part === binPath || part.endsWith(`/${binPath}`));

const holdsHandler = (group: unknown, binPath: string): boolean =>
  isRecord(group) &&
  Array.isArray(group.hooks) &&
  group.hooks.some((entry) => runsHookBin(entry, binPath));

export function mergeHook(
  settings: unknown,
  installation: HookInstallation,
  binPath: string,
): MergedSettings {
  const current = settings ?? {};
  if (!isRecord(current)) return { status: "invalid", reason: "the file is not a JSON object" };
  const hooks = current.hooks ?? {};
  if (!isRecord(hooks)) return { status: "invalid", reason: '"hooks" is not an object' };
  const groups = hooks[installation.event] ?? [];
  if (!Array.isArray(groups)) {
    return { status: "invalid", reason: `"hooks.${installation.event}" is not an array` };
  }

  if (groups.some((group) => holdsHandler(group, binPath))) {
    return { status: "present", settings: current };
  }

  const group = { matcher: installation.matcher, hooks: [installation.handler(binPath)] };
  return {
    status: "added",
    settings: { ...current, hooks: { ...hooks, [installation.event]: [...groups, group] } },
  };
}
