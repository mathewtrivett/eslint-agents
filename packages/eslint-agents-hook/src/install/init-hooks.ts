import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve, sep } from "node:path";

import { type CommandOutcome, failedOutcome } from "../command-outcome.js";
import type { Harness } from "../harness.js";
import { describeError, hasErrorCode } from "../errors.js";
import { parseJson } from "../json.js";
import { packageName } from "../package-name.js";
import { fail, type Result, succeed } from "../result.js";
import { findInstalledBin } from "./installed-bin.js";
import { mergeHook } from "./merge-hook.js";

export interface InitRequest {
  readonly projectDir: string;
  readonly harnesses: readonly Harness[];
  readonly hookArguments: readonly string[];
  readonly dryRun: boolean;
}

interface Installation {
  readonly projectDir: string;
  readonly binPath: string;
  readonly hookArguments: readonly string[];
  readonly dryRun: boolean;
}

interface FileReport {
  readonly ok: boolean;
  readonly line: string;
}

async function readSettingsText(path: string): Promise<string> {
  try {
    const text = await readFile(path, "utf8");
    return text;
  } catch (error) {
    if (hasErrorCode(error, "ENOENT")) return "";
    throw error;
  }
}

const formatSettings = (settings: unknown): string => `${JSON.stringify(settings, null, 2)}\n`;

type SettingsChange =
  | { readonly changed: false; readonly line: string }
  | { readonly changed: true; readonly json: string };

const UNCHANGED_LINES = {
  present: (settingsPath: string) => `${settingsPath} already runs ${packageName}.`,
  differs: (settingsPath: string) =>
    `${settingsPath} already runs ${packageName} with other options. It was left unchanged.`,
};

function binPathFor(harness: Harness, installation: Installation): string {
  const { projectDir, binPath } = installation;
  const root = harness.installation.commandRoot?.(projectDir) ?? projectDir;
  return relative(root, resolve(projectDir, binPath)).split(sep).join("/");
}

function changeSettings(
  text: string,
  harness: Harness,
  installation: Installation,
): Result<SettingsChange> {
  const parsed: Result<unknown> = text.trim() === "" ? succeed(undefined) : parseJson(text);
  if (!parsed.ok) return fail(parsed.reason);
  const merged = mergeHook(
    parsed.value,
    harness.installation,
    binPathFor(harness, installation),
    installation.hookArguments,
  );
  if (!merged.ok) return fail(merged.reason);
  const { status, settings } = merged.value;
  if (status !== "added") {
    return succeed({
      changed: false,
      line: UNCHANGED_LINES[status](harness.installation.settingsPath),
    });
  }
  return succeed({ changed: true, json: formatSettings(settings) });
}

async function installHook(harness: Harness, installation: Installation): Promise<FileReport> {
  const { settingsPath } = harness.installation;
  const path = join(installation.projectDir, settingsPath);
  const change = changeSettings(await readSettingsText(path), harness, installation);
  if (!change.ok) return { ok: false, line: `${settingsPath}: ${change.reason}` };
  if (!change.value.changed) return { ok: true, line: change.value.line };
  if (installation.dryRun) return { ok: true, line: `${settingsPath}\n${change.value.json}` };
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, change.value.json);
  return { ok: true, line: `${settingsPath} now runs ${packageName}.` };
}

async function reportInstall(harness: Harness, installation: Installation): Promise<FileReport> {
  try {
    const report = await installHook(harness, installation);
    return report;
  } catch (error) {
    return { ok: false, line: `${harness.installation.settingsPath}: ${describeError(error)}` };
  }
}

export async function initHooks({
  projectDir,
  harnesses,
  hookArguments,
  dryRun,
}: InitRequest): Promise<CommandOutcome> {
  const bin = await findInstalledBin(projectDir);
  if (!bin.ok) return failedOutcome(bin.reason);

  const installation = { projectDir, binPath: bin.value, hookArguments, dryRun };
  const reports = await Promise.all(
    harnesses.map((harness) => reportInstall(harness, installation)),
  );
  const lines = (ok: boolean): string =>
    reports
      .filter((report) => report.ok === ok)
      .map((report) => `${report.line}\n`)
      .join("");
  const failed = reports.some((report) => !report.ok);
  return { exitCode: failed ? 1 : 0, stdout: lines(true), stderr: lines(false) };
}
