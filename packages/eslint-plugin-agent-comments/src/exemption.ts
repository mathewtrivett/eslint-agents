import type { TSESTree } from "@typescript-eslint/utils";

import { isDirective } from "./directives.js";
import type { ResolvedSettings } from "./settings.js";
import { hasTypeTag, isJavaScriptFile } from "./type-tags.js";

export type Exemption = (comment: TSESTree.Comment) => boolean;

export function exemptionFor(settings: ResolvedSettings, filename: string): Exemption {
  const checksTypeTags = isJavaScriptFile(filename) && settings.typeTags.size > 0;
  return (comment) =>
    isDirective(comment, settings.directives) ||
    (checksTypeTags && hasTypeTag(comment, settings.typeTags));
}
