import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

import { type CommandOutcome, failedOutcome } from "../command-outcome.js";
import type { Harness } from "../harness.js";
import { describeError, hasErrorCode } from "../errors.js";
import { parseJson } from "../json.js";
import { packageName } from "../package-name.js";
import { type Result, succeed } from "../result.js";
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

async function installHook(harness: Harness, installation: Installation): Promise<FileReport> {
  const { settingsPath } = harness.installation;
  const path = join(installation.projectDir, settingsPath);
  const text = await readSettingsText(path);
  const parsed: Result<unknown> = text.trim() === "" ? succeed(undefined) : parseJson(text);
  if (!parsed.ok) return { ok: false, line: `${settingsPath}: ${parsed.reason}` };

  const merged = mergeHook(
    parsed.value,
    harness.installation,
    installation.binPath,
    installation.hookArguments,
  );
  if (!merged.ok) return { ok: false, line: `${settingsPath}: ${merged.reason}` };
  if (merged.value.status === "present") {
    return { ok: true, line: `${settingsPath} already runs ${packageName}.` };
  }
  if (merged.value.status === "differs") {
    return {
      ok: true,
      line: `${settingsPath} already runs ${packageName} with other options. It was left unchanged.`,
    };
  }

  const json = formatSettings(merged.value.settings);
  if (installation.dryRun) return { ok: true, line: `${settingsPath}\n${json}` };

  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, json);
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
