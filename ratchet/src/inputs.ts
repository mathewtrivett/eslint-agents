import { parseRuleFilter, type RuleFilter } from "./suppressions.js";

export const UNPRUNED_POLICIES = { fail: "fail", warn: "warn" } as const;

export type UnprunedPolicy = (typeof UNPRUNED_POLICIES)[keyof typeof UNPRUNED_POLICIES];

export type Environment = Readonly<Record<string, string | undefined>>;

export interface Inputs {
  workingDirectory: string;
  rules: RuleFilter;
  suppressionsLocation: string;
  unpruned: UnprunedPolicy;
  comment: boolean;
  autoPrune: boolean;
  pruneBranch: string;
  githubToken: string;
}

const TRUE_VALUES = ["true", "True", "TRUE"];

const FALSE_VALUES = ["false", "False", "FALSE"];

const environmentName = (input: string): string =>
  `INPUT_${input.replaceAll(" ", "_").toUpperCase()}`;

const readOptionalInput = (environment: Environment, input: string): string =>
  environment[environmentName(input)]?.trim() ?? "";

function readInput(environment: Environment, input: string): string {
  const value = readOptionalInput(environment, input);
  if (value === "") {
    throw new Error(`Input "${input}" is required.`);
  }
  return value;
}

function readChoice<Choice extends string>(
  environment: Environment,
  input: string,
  choices: Readonly<Record<string, Choice>>,
): Choice {
  const value = readInput(environment, input);
  const choice = Object.values(choices).find((candidate) => candidate === value);
  if (choice === undefined) {
    throw new Error(`Input "${input}" must be one of: ${Object.values(choices).join(", ")}.`);
  }
  return choice;
}

function readBoolean(environment: Environment, input: string): boolean {
  const value = readInput(environment, input);
  if (TRUE_VALUES.includes(value)) {
    return true;
  }
  if (FALSE_VALUES.includes(value)) {
    return false;
  }
  throw new Error(`Input "${input}" must be true or false.`);
}

export const readInputs = (environment: Environment): Inputs => ({
  workingDirectory: readInput(environment, "working-directory"),
  rules: parseRuleFilter(readOptionalInput(environment, "rules")),
  suppressionsLocation: readInput(environment, "suppressions-location"),
  unpruned: readChoice(environment, "unpruned", UNPRUNED_POLICIES),
  comment: readBoolean(environment, "comment"),
  autoPrune: readBoolean(environment, "auto-prune"),
  pruneBranch: readInput(environment, "prune-branch"),
  githubToken: readInput(environment, "github-token"),
});
