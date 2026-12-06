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

const NON_DECLARATION_TARGETS: ReadonlySet<Target> = new Set([
  Targets.FileHeader,
  Targets.Trailing,
  Targets.Statement,
]);

export const isDeclarationTarget = (target: Target): boolean =>
  !NON_DECLARATION_TARGETS.has(target);

export const Accessibilities = {
  Public: "public",
  Protected: "protected",
  Private: "private",
} as const;

export type Accessibility = (typeof Accessibilities)[keyof typeof Accessibilities];

export interface Classification {
  target: Target;
  exported?: boolean;
  kind?: string;
  implements?: boolean;
  accessibility?: Accessibility;
  static?: boolean;
}
