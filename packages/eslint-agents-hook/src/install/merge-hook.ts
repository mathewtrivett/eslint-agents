import { isDeepStrictEqual } from "node:util";

import type { HookInstallation } from "../harness.js";
import { isList, isRecord } from "../json.js";
import { packageName } from "../package-name.js";
import { fail, type Result, succeed } from "../result.js";

export interface MergedSettings {
  readonly status: "added" | "present" | "differs";
  readonly settings: Readonly<Record<string, unknown>>;
}

const unquote = (part: string): string => part.replace(/^["']|["']$/g, "");

const commandParts = (entry: Readonly<Record<string, unknown>>): readonly string[] =>
  [
    ...(typeof entry.command === "string" ? entry.command.split(/\s+/) : []),
    ...(Array.isArray(entry.args) ? entry.args : []).filter((arg) => typeof arg === "string"),
  ].map(unquote);

const namesBin = (part: string, binPath: string): boolean =>
  part === packageName || part === binPath || part.endsWith(`/${binPath}`);

function argumentsAfterBin(entry: unknown, binPath: string): readonly string[] | undefined {
  if (!isRecord(entry)) return undefined;
  const parts = commandParts(entry);
  const binIndex = parts.findIndex((part) => namesBin(part, binPath));
  return binIndex === -1 ? undefined : parts.slice(binIndex + 1);
}

const handlersOf = (group: unknown): readonly unknown[] =>
  isRecord(group) && Array.isArray(group.hooks) ? group.hooks : [];

export function mergeHook(
  settings: unknown,
  installation: HookInstallation,
  binPath: string,
  hookArguments: readonly string[],
): Result<MergedSettings> {
  const current = settings ?? {};
  if (!isRecord(current)) return fail("the file is not a JSON object");
  const hooks = current.hooks ?? {};
  if (!isRecord(hooks)) return fail('"hooks" is not an object');
  const groups = hooks[installation.event] ?? [];
  if (!isList(groups)) {
    return fail(`"hooks.${installation.event}" is not an array`);
  }

  const handler = installation.handler(binPath, hookArguments);
  const wanted = argumentsAfterBin(handler, binPath);
  const installed = groups
    .flatMap(handlersOf)
    .map((entry) => argumentsAfterBin(entry, binPath))
    .filter((found) => found !== undefined);
  if (installed.some((found) => isDeepStrictEqual(found, wanted))) {
    return succeed({ status: "present", settings: current });
  }
  if (installed.length > 0) return succeed({ status: "differs", settings: current });

  const group = { matcher: installation.matcher, hooks: [handler] };
  return succeed({
    status: "added",
    settings: { ...current, hooks: { ...hooks, [installation.event]: [...groups, group] } },
  });
}
