export type ReportedRules =
  { readonly scope: "all" } | { readonly scope: "only"; readonly ruleOrNamespace: string };

export interface HookOptions {
  readonly reportedRules: ReportedRules;
  readonly maxMessages: number;
  readonly suppressionsLocation?: string;
}

export const defaultHookOptions: HookOptions = {
  reportedRules: { scope: "all" },
  maxMessages: 20,
};
