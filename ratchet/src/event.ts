import type { Environment } from "./inputs.js";
import { readNumber, readString } from "./json.js";

export const EVENT_KINDS = { pullRequest: "pull_request", push: "push", other: "other" } as const;

export interface PullRequestEvent {
  kind: typeof EVENT_KINDS.pullRequest;
  number: number;
  baseSha: string;
}

export interface PushEvent {
  kind: typeof EVENT_KINDS.push;
  ref: string;
  sha: string;
  defaultBranch: string;
}

export interface OtherEvent {
  kind: typeof EVENT_KINDS.other;
  name: string;
}

export type ActionEvent = PullRequestEvent | PushEvent | OtherEvent;

const EVENT_PAYLOAD = "The event payload";

export interface Repository {
  owner: string;
  name: string;
  apiUrl: string;
}

function readVariable(environment: Environment, name: string): string {
  const value = environment[name];
  if (value === undefined || value === "") {
    throw new Error(`${name} is not set. Run the action in a GitHub Actions workflow.`);
  }
  return value;
}

export function parseEvent(name: string, payload: unknown, environment: Environment): ActionEvent {
  if (name === EVENT_KINDS.pullRequest) {
    return {
      kind: EVENT_KINDS.pullRequest,
      number: readNumber(payload, ["pull_request", "number"], EVENT_PAYLOAD),
      baseSha: readString(payload, ["pull_request", "base", "sha"], EVENT_PAYLOAD),
    };
  }
  if (name === EVENT_KINDS.push) {
    return {
      kind: EVENT_KINDS.push,
      ref: readString(payload, ["ref"], EVENT_PAYLOAD),
      sha: readVariable(environment, "GITHUB_SHA"),
      defaultBranch: readString(payload, ["repository", "default_branch"], EVENT_PAYLOAD),
    };
  }
  return { kind: EVENT_KINDS.other, name };
}

export function readRepository(environment: Environment): Repository {
  const [owner, name, ...rest] = readVariable(environment, "GITHUB_REPOSITORY").split("/");
  if (owner === undefined || name === undefined || rest.length > 0) {
    throw new Error("GITHUB_REPOSITORY must look like owner/name.");
  }
  return { owner, name, apiUrl: readVariable(environment, "GITHUB_API_URL") };
}

export const isPushToDefaultBranch = (event: ActionEvent): event is PushEvent =>
  event.kind === EVENT_KINDS.push && event.ref === `refs/heads/${event.defaultBranch}`;
