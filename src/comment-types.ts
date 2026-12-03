import type { JSONSchema4 } from "@typescript-eslint/utils/json-schema";
import type { TSESTree } from "@typescript-eslint/utils";

/** The comment types a rule can be limited to, named after ESLint's `Line` and `Block` comment types. */
export const CommentTypes = {
  Line: "line",
  Block: "block",
  JSDoc: "jsdoc",
} as const;

/** A comment type: `line` (`//`), `block` (`/* *\/`, not JSDoc) or `jsdoc` (`/** *\/`). */
export type CommentType = (typeof CommentTypes)[keyof typeof CommentTypes];

/** Every comment type, the default for the `commentTypes` option. */
export const ALL_COMMENT_TYPES: readonly CommentType[] = Object.values(CommentTypes);

/** The JSON schema of the `commentTypes` option. */
export const commentTypesSchema: JSONSchema4 = {
  type: "array",
  items: { type: "string", enum: [...ALL_COMMENT_TYPES] },
  uniqueItems: true,
  minItems: 1,
  description: "The comment types the rule reports. Defaults to every type.",
};

/** Returns the comment type of a comment. A block comment is JSDoc when it opens with exactly `/**`. */
export function commentTypeOf(comment: TSESTree.Comment): CommentType {
  if (comment.type === "Line") return CommentTypes.Line;
  return /^\*(?!\*)/.test(comment.value) ? CommentTypes.JSDoc : CommentTypes.Block;
}
