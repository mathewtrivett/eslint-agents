import type { TSESTree } from "@typescript-eslint/utils";

import { isDirective } from "./directives.js";
import type { ResolvedSettings } from "./settings.js";
import { hasTypeTag } from "./type-tags.js";

export const isExempt = (comment: TSESTree.Comment, settings: ResolvedSettings): boolean =>
  isDirective(comment, settings.directives) || (settings.keepJSDocTypes && hasTypeTag(comment));
