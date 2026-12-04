import type { CommandOutcome } from "./command-outcome.js";
import type { ToolEvent } from "./tool-event.js";

export interface HookAdapter {
  readEvent(payload: unknown): ToolEvent | undefined;
  report(feedback: string): CommandOutcome;
}

export interface HookInstallation {
  readonly settingsPath: string;
  readonly event: string;
  readonly matcher: string;
  readonly handler: Readonly<Record<string, unknown>>;
}

export interface Harness {
  readonly name: string;
  readonly adapter: HookAdapter;
  readonly installation: HookInstallation;
}
