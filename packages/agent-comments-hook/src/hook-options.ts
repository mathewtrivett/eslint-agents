export type ReportedRules =
  { readonly scope: "namespace"; readonly namespace: string } | { readonly scope: "all" };

export interface HookOptions {
  readonly reportedRules: ReportedRules;
  readonly maxMessages: number;
}

export const defaultHookOptions: HookOptions = {
  reportedRules: { scope: "namespace", namespace: "agent-comments" },
  maxMessages: 20,
};
