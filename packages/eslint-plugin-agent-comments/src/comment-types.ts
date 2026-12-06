import type { JSONSchema4 } from "@typescript-eslint/utils/json-schema";
import { AST_TOKEN_TYPES, type TSESTree } from "@typescript-eslint/utils";

export const CommentTypes = {
  Line: "line",
  Block: "block",
  JSDoc: "jsdoc",
} as const;

export type CommentType = (typeof CommentTypes)[keyof typeof CommentTypes];

export const ALL_COMMENT_TYPES: readonly CommentType[] = Object.values(CommentTypes);

export const commentTypesSchema: JSONSchema4 = {
  type: "array",
  items: { type: "string", enum: [...ALL_COMMENT_TYPES] },
  uniqueItems: true,
  minItems: 1,
  description: "The comment types the rule reports. Defaults to every type.",
};

export function commentTypeOf(comment: TSESTree.Comment): CommentType {
  if (comment.type === AST_TOKEN_TYPES.Line) return CommentTypes.Line;
  return /^\*(?!\*)/.test(comment.value) ? CommentTypes.JSDoc : CommentTypes.Block;
}
