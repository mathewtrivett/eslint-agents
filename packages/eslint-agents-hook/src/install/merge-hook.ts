import { isDeepStrictEqual } from "node:util";

import type { HookEventInstallation, HookInstallation } from "../harness.js";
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

type Status = MergedSettings["status"];

function mergeEvent(
  current: Readonly<Record<string, unknown>>,
  event: HookEventInstallation,
  handler: Readonly<Record<string, unknown>>,
  binPath: string,
): Result<MergedSettings> {
  const hooks = current.hooks ?? {};
  if (!isRecord(hooks)) return fail('"hooks" is not an object');
  const groups = hooks[event.event] ?? [];
  if (!isList(groups)) return fail(`"hooks.${event.event}" is not an array`);

  const wanted = argumentsAfterBin(handler, binPath);
  const installed = groups
    .flatMap(handlersOf)
    .map((entry) => argumentsAfterBin(entry, binPath))
    .filter((found) => found !== undefined);
  if (installed.some((found) => isDeepStrictEqual(found, wanted))) {
    return succeed({ status: "present", settings: current });
  }
  if (installed.length > 0) return succeed({ status: "differs", settings: current });

  const group = {
    ...(event.matcher === undefined ? {} : { matcher: event.matcher }),
    hooks: [handler],
  };
  return succeed({
    status: "added",
    settings: { ...current, hooks: { ...hooks, [event.event]: [...groups, group] } },
  });
}

const combined = (statuses: readonly Status[]): Status => {
  if (statuses.includes("differs")) return "differs";
  return statuses.includes("added") ? "added" : "present";
};

export function mergeHook(
  settings: unknown,
  installation: HookInstallation,
  binPath: string,
  hookArguments: readonly string[],
): Result<MergedSettings> {
  const original = settings ?? {};
  if (!isRecord(original)) return fail("the file is not a JSON object");
  const handler = installation.handler(binPath, hookArguments);

  let current = original;
  const statuses: Status[] = [];
  for (const event of installation.events) {
    const merged = mergeEvent(current, event, handler, binPath);
    if (!merged.ok) return merged;
    statuses.push(merged.value.status);
    current = merged.value.settings;
  }
  const status = combined(statuses);
  return succeed({ status, settings: status === "added" ? current : original });
}
