import { AST_NODE_TYPES, type TSESTree } from "@typescript-eslint/utils";

import { isExportWrapper, outermost } from "./attachment.js";
import {
  Accessibilities,
  Targets,
  VariableKinds,
  type Accessibility,
  type Classification,
  type ClassMemberKind,
  type Target,
  type TypeMemberKind,
} from "./classification.js";

export interface Claim {
  classification: Classification;
  name: string | undefined;
}

type NodeOf<T extends AST_NODE_TYPES> = Extract<TSESTree.Node, { type: T }>;

type NodeTable<Result> = {
  [T in AST_NODE_TYPES]?: (node: NodeOf<T>) => Result;
};

type TypedNode<T extends AST_NODE_TYPES> = NodeOf<T> & { type: T };

interface TableEntry<Result> {
  value: Result;
}

type ClassNode = TSESTree.ClassDeclaration | TSESTree.ClassExpression;
type ClassMember = NodeOf<
  | AST_NODE_TYPES.MethodDefinition
  | AST_NODE_TYPES.PropertyDefinition
  | AST_NODE_TYPES.AccessorProperty
  | AST_NODE_TYPES.TSAbstractMethodDefinition
  | AST_NODE_TYPES.TSAbstractPropertyDefinition
  | AST_NODE_TYPES.TSAbstractAccessorProperty
>;
type TypeMember = NodeOf<
  | AST_NODE_TYPES.TSPropertySignature
  | AST_NODE_TYPES.TSMethodSignature
  | AST_NODE_TYPES.TSCallSignatureDeclaration
  | AST_NODE_TYPES.TSConstructSignatureDeclaration
  | AST_NODE_TYPES.TSIndexSignature
>;

interface Owner {
  exported: boolean;
  name: string | undefined;
}

const identifierName = (node: TSESTree.Node | null | undefined): string | undefined =>
  node?.type === AST_NODE_TYPES.Identifier ? node.name : undefined;

const isModuleLevel = (node: TSESTree.Node): boolean => {
  const container = outermost(node).parent;
  return (
    container?.type === AST_NODE_TYPES.Program || container?.type === AST_NODE_TYPES.TSModuleBlock
  );
};

const unwrapExpression = (node: TSESTree.Expression | null): TSESTree.Expression | null =>
  node?.type === AST_NODE_TYPES.TSAsExpression ||
  node?.type === AST_NODE_TYPES.TSSatisfiesExpression ||
  node?.type === AST_NODE_TYPES.TSNonNullExpression
    ? unwrapExpression(node.expression)
    : node;

const isFunctionValue = (node: TSESTree.Expression | null): boolean =>
  node?.type === AST_NODE_TYPES.ArrowFunctionExpression ||
  node?.type === AST_NODE_TYPES.FunctionExpression;

const implementedInterfaces = (
  node: ClassNode,
): readonly TSESTree.TSClassImplements[] | undefined => node.implements;

const implementsInterface = (node: ClassNode): boolean =>
  (implementedInterfaces(node)?.length ?? 0) > 0;

const accessibilityOf = (member: ClassMember): Accessibility =>
  member.key.type === AST_NODE_TYPES.PrivateIdentifier
    ? Accessibilities.Private
    : (member.accessibility ?? Accessibilities.Public);

const memberKind = (member: ClassMember): ClassMemberKind =>
  member.type === AST_NODE_TYPES.MethodDefinition ||
  member.type === AST_NODE_TYPES.TSAbstractMethodDefinition
    ? member.kind
    : "property";

const typeMemberKind = (member: TypeMember): TypeMemberKind => {
  switch (member.type) {
    case AST_NODE_TYPES.TSPropertySignature:
      return "property";
    case AST_NODE_TYPES.TSMethodSignature:
      return member.kind;
    case AST_NODE_TYPES.TSCallSignatureDeclaration:
      return "call";
    case AST_NODE_TYPES.TSConstructSignatureDeclaration:
      return "construct";
    case AST_NODE_TYPES.TSIndexSignature:
      return "index";
  }
};

const ownerOfClass = (node: ClassNode): Owner => {
  if (node.parent.type !== AST_NODE_TYPES.VariableDeclarator) {
    return { exported: isExportWrapper(node.parent), name: node.id?.name };
  }
  const declarator = node.parent;
  return {
    exported: isExportWrapper(declarator.parent.parent),
    name: identifierName(declarator.id),
  };
};

const OWNING_DECLARATION_NAMES: NodeTable<string | undefined> = {
  [AST_NODE_TYPES.FunctionDeclaration]: (node) => node.id?.name,
  [AST_NODE_TYPES.TSDeclareFunction]: (node) => node.id?.name,
  [AST_NODE_TYPES.ClassDeclaration]: (node) => node.id?.name,
  [AST_NODE_TYPES.VariableDeclaration]: (node) => identifierName(node.declarations[0].id),
};

const lookUp = <T extends AST_NODE_TYPES, Result>(
  table: NodeTable<Result>,
  node: TypedNode<T>,
): TableEntry<Result> | undefined => {
  const entry = table[node.type];
  return entry ? { value: entry(node) } : undefined;
};

const parentOf = (node: TSESTree.Node): TSESTree.Node | undefined => node.parent;

const ownerOfTypeMember = (member: TypeMember): Owner | undefined => {
  for (let node = parentOf(member); node; node = parentOf(node)) {
    if (
      node.type === AST_NODE_TYPES.TSInterfaceDeclaration ||
      node.type === AST_NODE_TYPES.TSTypeAliasDeclaration
    ) {
      return { exported: isExportWrapper(node.parent), name: node.id.name };
    }
    const owning = lookUp(OWNING_DECLARATION_NAMES, node);
    if (owning) {
      return isModuleLevel(node)
        ? { exported: isExportWrapper(node.parent), name: owning.value }
        : undefined;
    }
  }
  return undefined;
};

const exportable = (
  node: TSESTree.Node,
  target: Target,
  name: string | undefined,
  facts: Omit<Classification, "target" | "exported"> = {},
): Claim => ({
  classification: { target, exported: isExportWrapper(node.parent), ...facts },
  name,
});

const classClaim = (node: ClassNode): Claim | undefined =>
  node.parent.type === AST_NODE_TYPES.VariableDeclarator
    ? undefined
    : exportable(node, Targets.Class, node.id?.name, { implements: implementsInterface(node) });

const classMemberClaim = (member: ClassMember): Claim => {
  const owningClass = member.parent.parent;
  const owner = ownerOfClass(owningClass);
  return {
    classification: {
      target: Targets.ClassMember,
      exported: owner.exported,
      kind: memberKind(member),
      implements: implementsInterface(owningClass),
      accessibility: accessibilityOf(member),
      static: member.static,
    },
    name: owner.name,
  };
};

const typeMemberClaim = (member: TypeMember): Claim | undefined => {
  if (
    member.parent.type !== AST_NODE_TYPES.TSInterfaceBody &&
    member.parent.type !== AST_NODE_TYPES.TSTypeLiteral
  ) {
    return undefined;
  }
  const owner = ownerOfTypeMember(member);
  const kind = typeMemberKind(member);
  return owner
    ? {
        classification: { target: Targets.TypeMember, exported: owner.exported, kind },
        name: owner.name,
      }
    : { classification: { target: Targets.TypeMember, kind }, name: undefined };
};

const variableClaim = (node: TSESTree.VariableDeclaration): Claim | undefined => {
  const [first] = node.declarations;
  const name = identifierName(first.id);
  const value = unwrapExpression(first.init);
  if (isFunctionValue(value)) return exportable(node, Targets.Function, name);
  if (value?.type === AST_NODE_TYPES.ClassExpression) {
    return exportable(node, Targets.Class, name, { implements: implementsInterface(value) });
  }
  if (!isModuleLevel(node)) return undefined;
  const kind = VariableKinds.find((variableKind) => variableKind === node.kind);
  return exportable(node, Targets.Variable, name, kind === undefined ? {} : { kind });
};

const enumMemberClaim = (node: TSESTree.TSEnumMember): Claim => {
  const enumDeclaration = node.parent.parent;
  return {
    classification: {
      target: Targets.EnumMember,
      exported: isExportWrapper(enumDeclaration.parent),
    },
    name: enumDeclaration.id.name,
  };
};

const CLAIMS: NodeTable<Claim | undefined> = {
  [AST_NODE_TYPES.FunctionDeclaration]: (node) => exportable(node, Targets.Function, node.id?.name),
  [AST_NODE_TYPES.TSDeclareFunction]: (node) => exportable(node, Targets.Function, node.id?.name),
  [AST_NODE_TYPES.VariableDeclaration]: variableClaim,
  [AST_NODE_TYPES.ClassDeclaration]: classClaim,
  [AST_NODE_TYPES.ClassExpression]: classClaim,
  [AST_NODE_TYPES.MethodDefinition]: classMemberClaim,
  [AST_NODE_TYPES.PropertyDefinition]: classMemberClaim,
  [AST_NODE_TYPES.AccessorProperty]: classMemberClaim,
  [AST_NODE_TYPES.TSAbstractMethodDefinition]: classMemberClaim,
  [AST_NODE_TYPES.TSAbstractPropertyDefinition]: classMemberClaim,
  [AST_NODE_TYPES.TSAbstractAccessorProperty]: classMemberClaim,
  [AST_NODE_TYPES.TSEnumDeclaration]: (node) => exportable(node, Targets.Enum, node.id.name),
  [AST_NODE_TYPES.TSEnumMember]: enumMemberClaim,
  [AST_NODE_TYPES.TSInterfaceDeclaration]: (node) =>
    exportable(node, Targets.Type, node.id.name, { kind: "interface" }),
  [AST_NODE_TYPES.TSTypeAliasDeclaration]: (node) =>
    exportable(node, Targets.Type, node.id.name, { kind: "typeAlias" }),
  [AST_NODE_TYPES.TSPropertySignature]: typeMemberClaim,
  [AST_NODE_TYPES.TSMethodSignature]: typeMemberClaim,
  [AST_NODE_TYPES.TSCallSignatureDeclaration]: typeMemberClaim,
  [AST_NODE_TYPES.TSConstructSignatureDeclaration]: typeMemberClaim,
  [AST_NODE_TYPES.TSIndexSignature]: typeMemberClaim,
  [AST_NODE_TYPES.TSModuleDeclaration]: (node) =>
    exportable(node, Targets.Namespace, identifierName(node.id)),
};

const EXPORTED_NAMES: NodeTable<readonly string[]> = {
  [AST_NODE_TYPES.ExportNamedDeclaration]: (node) =>
    node.source === null
      ? node.specifiers.flatMap((specifier) => identifierName(specifier.local) ?? [])
      : [],
  [AST_NODE_TYPES.ExportDefaultDeclaration]: (node) =>
    [identifierName(node.declaration) ?? []].flat(),
  [AST_NODE_TYPES.TSExportAssignment]: (node) => [identifierName(node.expression) ?? []].flat(),
};

export const claimOf = (node: TSESTree.Node): Claim | undefined => lookUp(CLAIMS, node)?.value;

export const exportedNamesOf = (node: TSESTree.Node): readonly string[] =>
  lookUp(EXPORTED_NAMES, node)?.value ?? [];
