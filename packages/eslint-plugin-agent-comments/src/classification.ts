export const Targets = {
  FileHeader: "file-header",
  Trailing: "trailing",
  Statement: "statement",
  Function: "function",
  Variable: "variable",
  Class: "class",
  ClassMember: "class-member",
  Enum: "enum",
  EnumMember: "enum-member",
  Type: "type",
  TypeMember: "type-member",
  Namespace: "namespace",
} as const;

export type Target = (typeof Targets)[keyof typeof Targets];

export const Accessibilities = {
  Public: "public",
  Protected: "protected",
  Private: "private",
} as const;

export type Accessibility = (typeof Accessibilities)[keyof typeof Accessibilities];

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

export type VariableKind = (typeof VariableKinds)[number];
export type TypeKind = (typeof TypeKinds)[number];
export type ClassMemberKind = (typeof ClassMemberKinds)[number];
export type TypeMemberKind = (typeof TypeMemberKinds)[number];
export type Kind = VariableKind | TypeKind | ClassMemberKind | TypeMemberKind;

export const Traits = {
  Exported: "exported",
  Implements: "implements",
  Static: "static",
} as const;

export const AccessibilityTraits = Object.values(Accessibilities);

export type Trait = (typeof Traits)[keyof typeof Traits] | Accessibility | Kind;

export interface Classification {
  target: Target;
  exported?: boolean;
  kind?: Kind;
  implements?: boolean;
  accessibility?: Accessibility;
  static?: boolean;
}
