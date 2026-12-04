export type ReportedRules =
  { readonly scope: "plugins"; readonly plugins: readonly string[] } | { readonly scope: "all" };

export interface HookOptions {
  readonly extensions: readonly string[];
  readonly reportedRules: ReportedRules;
  readonly maxMessages: number;
}

export const defaultHookOptions: HookOptions = {
  extensions: [".js", ".jsx", ".mjs", ".cjs", ".ts", ".tsx", ".mts", ".cts"],
  reportedRules: { scope: "plugins", plugins: ["agent-comments"] },
  maxMessages: 20,
};
