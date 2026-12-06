import { noInlineObjectTypes } from "./no-inline-object-types.js";

export const rules = {
  "no-inline-object-types": noInlineObjectTypes,
};

export type RuleName = keyof typeof rules;
