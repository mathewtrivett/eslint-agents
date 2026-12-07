import type { TSESTree } from "@typescript-eslint/utils";

import { CommentTypes, commentTypeOf } from "./comment-types.js";

const TAGS_WITH_A_TYPE = new Set([
  "type",
  "satisfies",
  "param",
  "arg",
  "argument",
  "returns",
  "return",
  "property",
  "prop",
  "this",
  "enum",
  "extends",
  "augments",
  "implements",
]);
const TYPE_DECLARING_TAGS = new Set(["typedef", "callback", "import", "template", "overload"]);
const TAG_AT_LINE_START = /(?:^|\n)[\t *]*@([A-Za-z]+)([\t ]*\{)?/g;

const isTypeTag = (tag: string, hasType: boolean): boolean =>
  TYPE_DECLARING_TAGS.has(tag) || (hasType && TAGS_WITH_A_TYPE.has(tag));

export function hasTypeTag(comment: TSESTree.Comment): boolean {
  if (commentTypeOf(comment) !== CommentTypes.JSDoc) return false;
  for (const [, tag = "", type] of comment.value.matchAll(TAG_AT_LINE_START)) {
    if (isTypeTag(tag, type !== undefined)) return true;
  }
  return false;
}
