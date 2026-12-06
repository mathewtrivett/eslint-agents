import type { JSONSchema4 } from "@typescript-eslint/utils/json-schema";

import { Accessibilities, isDeclarationTarget, type Classification } from "./classification.js";

export const Traits = {
  Exported: "exported",
  Implements: "implements",
  Static: "static",
} as const;

export const AccessibilityTraits = Object.values(Accessibilities);

export const VariableKinds = ["const", "let", "var"] as const;
export const TypeKinds = ["interface", "typeAlias"] as const;
export const ClassMemberKinds = ["constructor", "method", "get", "set", "property"] as const;
export const TypeMemberKinds = [
  "property",
  "method",
  "get",
  "set",
  "call",
  "construct",
  "index",
] as const;

export type Trait =
  | (typeof Traits)[keyof typeof Traits]
  | (typeof AccessibilityTraits)[number]
  | (typeof VariableKinds)[number]
  | (typeof TypeKinds)[number]
  | (typeof ClassMemberKinds)[number]
  | (typeof TypeMemberKinds)[number];

export const ALL_TRAITS: readonly Trait[] = [
  ...new Set<Trait>([
    ...Object.values(Traits),
    ...AccessibilityTraits,
    ...VariableKinds,
    ...TypeKinds,
    ...ClassMemberKinds,
    ...TypeMemberKinds,
  ]),
];

export type IgnoredTrait = Trait | `!${Trait}`;

const NEGATION = "!";

const negatable = (traits: readonly Trait[]): IgnoredTrait[] => [
  ...traits,
  ...traits.map((trait): IgnoredTrait => `${NEGATION}${trait}`),
];

const when = (fact: boolean | undefined, trait: Trait): Trait[] => (fact ? [trait] : []);

const traitsOf = (classification: Classification): ReadonlySet<string> =>
  new Set<string>([
    ...when(classification.exported, Traits.Exported),
    ...when(classification.implements, Traits.Implements),
    ...when(classification.static, Traits.Static),
    ...(classification.accessibility === undefined ? [] : [classification.accessibility]),
    ...(classification.kind === undefined ? [] : [classification.kind]),
  ]);

const matchesIgnored = (traits: ReadonlySet<string>, ignored: string): boolean =>
  ignored.startsWith(NEGATION) ? !traits.has(ignored.slice(NEGATION.length)) : traits.has(ignored);

export const ignoresSchema = (traits: readonly Trait[]): JSONSchema4 => ({
  type: "array",
  items: { type: "string", enum: negatable(traits) },
  uniqueItems: true,
  minItems: 1,
  description:
    "Ignore comments on declarations with any of these traits. A trait prefixed with ! matches declarations without it.",
});

export const isIgnored = (classification: Classification, ignores: readonly string[]): boolean => {
  if (!isDeclarationTarget(classification.target)) return false;
  const traits = traitsOf(classification);
  return ignores.some((ignored) => matchesIgnored(traits, ignored));
};
