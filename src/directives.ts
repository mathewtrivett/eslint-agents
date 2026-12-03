import type { TSESTree } from "@typescript-eslint/utils";

const isShebang = (comment: { type: string }): boolean => comment.type === "Shebang";

/** True when a comment is read by a tool rather than a person, so no rule reports it. */
export function isDirective(comment: TSESTree.Comment, directives: readonly RegExp[]): boolean {
  if (isShebang(comment)) return true;
  const text = comment.value.replace(/^[\s*]+/, "");
  return directives.some((pattern) => pattern.test(text));
}
