import type { JSONSchema4 } from "@typescript-eslint/utils/json-schema";

export const CUSTOM_MESSAGE = "{{message}}";

export const messageSchema: JSONSchema4 = {
  type: "string",
  minLength: 1,
  description: "The message to report in place of the rule's own.",
};
