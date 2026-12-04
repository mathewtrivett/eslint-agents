import { isDeepStrictEqual } from "node:util";

import type { HookInstallation } from "../harness.js";
import { isRecord } from "../json.js";

export type MergedSettings =
  | { readonly status: "added" | "present"; readonly settings: Readonly<Record<string, unknown>> }
  | { readonly status: "invalid"; readonly reason: string };

const holdsHandler = (group: unknown, handler: HookInstallation["handler"]): boolean =>
  isRecord(group) &&
  Array.isArray(group.hooks) &&
  group.hooks.some((existing) => isDeepStrictEqual(existing, handler));

export function mergeHook(settings: unknown, installation: HookInstallation): MergedSettings {
  const current = settings ?? {};
  if (!isRecord(current)) return { status: "invalid", reason: "the file is not a JSON object" };
  const hooks = current.hooks ?? {};
  if (!isRecord(hooks)) return { status: "invalid", reason: '"hooks" is not an object' };
  const groups = hooks[installation.event] ?? [];
  if (!Array.isArray(groups)) {
    return { status: "invalid", reason: `"hooks.${installation.event}" is not an array` };
  }

  if (groups.some((group) => holdsHandler(group, installation.handler))) {
    return { status: "present", settings: current };
  }

  const group = { matcher: installation.matcher, hooks: [installation.handler] };
  return {
    status: "added",
    settings: { ...current, hooks: { ...hooks, [installation.event]: [...groups, group] } },
  };
}
