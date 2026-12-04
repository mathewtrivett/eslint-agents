import { Accessibilities, type Classification } from "./classifier.js";

export const Traits = {
  Exported: "exported",
  NotExported: "notExported",
  WithInterface: "withInterface",
  WithoutInterface: "withoutInterface",
  Static: "static",
  Instance: "instance",
} as const;

export const ExportTraits = [Traits.Exported, Traits.NotExported] as const;
export const InterfaceTraits = [Traits.WithInterface, Traits.WithoutInterface] as const;
export const StaticTraits = [Traits.Static, Traits.Instance] as const;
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

const either = (fact: boolean | undefined, yes: Trait, no: Trait): Trait[] =>
  fact === undefined ? [] : [fact ? yes : no];

export const traitsOf = (classification: Classification): ReadonlySet<string> =>
  new Set<string>([
    ...either(classification.exported, Traits.Exported, Traits.NotExported),
    ...either(classification.implements, Traits.WithInterface, Traits.WithoutInterface),
    ...either(classification.static, Traits.Static, Traits.Instance),
    ...(classification.accessibility === undefined ? [] : [classification.accessibility]),
    ...(classification.kind === undefined ? [] : [classification.kind]),
  ]);
