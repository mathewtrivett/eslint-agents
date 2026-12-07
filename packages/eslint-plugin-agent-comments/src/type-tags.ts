import type { TSESTree } from "@typescript-eslint/utils";

import { CommentTypes, commentTypeOf } from "./comment-types.js";

const JAVASCRIPT_FILE = /\.[cm]?jsx?$/;
const TAG_AT_LINE_START = /(?:^|\n)[\t *]*@([A-Za-z]+)([\t ]*\{)?/g;
const TYPE_DECLARING_TAGS = new Set(["typedef", "callback", "import", "template", "overload"]);

export const isJavaScriptFile = (filename: string): boolean => JAVASCRIPT_FILE.test(filename);

export function hasTypeTag(comment: TSESTree.Comment, typeTags: ReadonlySet<string>): boolean {
  if (commentTypeOf(comment) !== CommentTypes.JSDoc) return false;
  for (const [, tag = "", type] of comment.value.matchAll(TAG_AT_LINE_START)) {
    if (typeTags.has(tag) && (type !== undefined || TYPE_DECLARING_TAGS.has(tag))) return true;
  }
  return false;
}
