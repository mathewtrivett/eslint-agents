import { Accessibilities, type Classification } from "./classifier.js";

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

export type IgnoredTrait = Trait | `!${Trait}`;

const NEGATION = "!";

export const negatable = (traits: readonly Trait[]): IgnoredTrait[] => [
  ...traits,
  ...traits.map((trait): IgnoredTrait => `${NEGATION}${trait}`),
];

const when = (fact: boolean | undefined, trait: Trait): Trait[] => (fact ? [trait] : []);

export const traitsOf = (classification: Classification): ReadonlySet<string> =>
  new Set<string>([
    ...when(classification.exported, Traits.Exported),
    ...when(classification.implements, Traits.Implements),
    ...when(classification.static, Traits.Static),
    ...(classification.accessibility === undefined ? [] : [classification.accessibility]),
    ...(classification.kind === undefined ? [] : [classification.kind]),
  ]);

export const matchesIgnored = (traits: ReadonlySet<string>, ignored: string): boolean =>
  ignored.startsWith(NEGATION) ? !traits.has(ignored.slice(NEGATION.length)) : traits.has(ignored);
