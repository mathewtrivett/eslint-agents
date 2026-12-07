import type { CommandOutcome } from "./command-outcome.js";
import type { Moment, ReadHookEvent } from "./tool-event.js";

export interface HookAdapter {
  readonly readEvent: ReadHookEvent;
  report(feedback: string, moment: Moment): CommandOutcome;
}

export interface HookEventInstallation {
  readonly event: string;
  readonly matcher?: string;
}

export interface HookInstallation {
  readonly settingsPath: string;
  readonly events: readonly HookEventInstallation[];
  commandRoot?(projectDir: string): string;
  handler(binPath: string, hookArguments: readonly string[]): Readonly<Record<string, unknown>>;
}

export interface Harness {
  readonly name: string;
  readonly adapter: HookAdapter;
  readonly installation: HookInstallation;
}
