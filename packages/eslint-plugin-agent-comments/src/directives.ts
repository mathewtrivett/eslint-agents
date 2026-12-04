import type { TSESTree } from "@typescript-eslint/utils";

const isShebang = (comment: { type: string }): boolean => comment.type === "Shebang";

export const directiveText = (comment: TSESTree.Comment): string =>
  comment.value.replace(/^[\s*]+/, "");

export function isDirective(comment: TSESTree.Comment, directives: readonly RegExp[]): boolean {
  if (isShebang(comment)) return true;
  const text = directiveText(comment);
  return directives.some((pattern) => pattern.test(text));
}
