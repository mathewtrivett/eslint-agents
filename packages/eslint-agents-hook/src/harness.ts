import type { CommandOutcome } from "./command-outcome.js";
import type { ReadToolEvent } from "./tool-event.js";

export interface HookAdapter {
  readonly readEvent: ReadToolEvent;
  report(feedback: string): CommandOutcome;
}

export interface HookInstallation {
  readonly settingsPath: string;
  readonly event: string;
  readonly matcher: string;
  commandRoot?(projectDir: string): string;
  handler(binPath: string, hookArguments: readonly string[]): Readonly<Record<string, unknown>>;
}

export interface Harness {
  readonly name: string;
  readonly adapter: HookAdapter;
  readonly installation: HookInstallation;
}
