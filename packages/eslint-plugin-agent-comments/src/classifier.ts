import { AST_NODE_TYPES, type TSESLint, type TSESTree } from "@typescript-eslint/utils";

import { attachedComments } from "./attachment.js";
import { isDirective } from "./directives.js";
import { readSettings } from "./settings.js";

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

export interface CommentClassifier {
  visit(node: TSESTree.Node): void;
  classify(): Map<TSESTree.Comment, Classification>;
}

interface Claim {
  classification: Classification;
  name: string | undefined;
}

type ClassNode = TSESTree.ClassDeclaration | TSESTree.ClassExpression;
type ClassMember =
  | TSESTree.MethodDefinition
  | TSESTree.PropertyDefinition
  | TSESTree.AccessorProperty
  | TSESTree.TSAbstractMethodDefinition
  | TSESTree.TSAbstractPropertyDefinition
  | TSESTree.TSAbstractAccessorProperty;
type TypeMember =
  | TSESTree.TSPropertySignature
  | TSESTree.TSMethodSignature
  | TSESTree.TSCallSignatureDeclaration
  | TSESTree.TSConstructSignatureDeclaration
  | TSESTree.TSIndexSignature;

const isExportWrapper = (node: TSESTree.Node | undefined): boolean =>
  node?.type === AST_NODE_TYPES.ExportNamedDeclaration ||
  node?.type === AST_NODE_TYPES.ExportDefaultDeclaration;

const outermost = (node: TSESTree.Node): TSESTree.Node =>
  isExportWrapper(node.parent) && node.parent ? node.parent : node;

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

const implementsInterface = (node: ClassNode): boolean => (node.implements?.length ?? 0) > 0;

const accessibilityOf = (member: ClassMember): Accessibility => {
  if (member.key.type === AST_NODE_TYPES.PrivateIdentifier) return Accessibilities.Private;
  return member.accessibility ?? Accessibilities.Public;
};

const memberKind = (member: ClassMember): string =>
  member.type === AST_NODE_TYPES.MethodDefinition ||
  member.type === AST_NODE_TYPES.TSAbstractMethodDefinition
    ? member.kind
    : "property";

const typeMemberKind = (member: TypeMember): string => {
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

interface Owner {
  exported: boolean;
  name: string | undefined;
}

const ownerOfClass = (node: ClassNode): Owner => {
  if (node.parent.type !== AST_NODE_TYPES.VariableDeclarator) {
    return { exported: isExportWrapper(node.parent), name: node.id?.name };
  }
  const declarator = node.parent;
  return {
    exported: isExportWrapper(declarator.parent.parent),
    name: declarator.id.type === AST_NODE_TYPES.Identifier ? declarator.id.name : undefined,
  };
};

const nameOfDeclaration = (node: TSESTree.Node): string | undefined => {
  switch (node.type) {
    case AST_NODE_TYPES.FunctionDeclaration:
    case AST_NODE_TYPES.TSDeclareFunction:
    case AST_NODE_TYPES.ClassDeclaration:
      return node.id?.name;
    case AST_NODE_TYPES.VariableDeclaration: {
      const [first] = node.declarations;
      return first?.id.type === AST_NODE_TYPES.Identifier ? first.id.name : undefined;
    }
    default:
      return undefined;
  }
};

const isOwningDeclaration = (node: TSESTree.Node): boolean =>
  node.type === AST_NODE_TYPES.FunctionDeclaration ||
  node.type === AST_NODE_TYPES.TSDeclareFunction ||
  node.type === AST_NODE_TYPES.ClassDeclaration ||
  node.type === AST_NODE_TYPES.VariableDeclaration;

const ownerOfTypeMember = (member: TypeMember): Owner | undefined => {
  for (let node: TSESTree.Node | undefined = member.parent; node; node = node.parent) {
    if (
      node.type === AST_NODE_TYPES.TSInterfaceDeclaration ||
      node.type === AST_NODE_TYPES.TSTypeAliasDeclaration
    ) {
      return { exported: isExportWrapper(node.parent), name: node.id.name };
    }
    if (isOwningDeclaration(node)) {
      return isModuleLevel(node)
        ? { exported: isExportWrapper(node.parent), name: nameOfDeclaration(node) }
        : undefined;
    }
  }
  return undefined;
};

const isInlineWithCode = (lines: readonly string[], comment: TSESTree.Comment): boolean => {
  const before = (lines[comment.loc.start.line - 1] ?? "").slice(0, comment.loc.start.column);
  const after = (lines[comment.loc.end.line - 1] ?? "").slice(comment.loc.end.column);
  return before.trim() !== "" || after.trim() !== "";
};

export function createCommentClassifier(
  sourceCode: Readonly<TSESLint.SourceCode>,
  sharedSettings: TSESLint.SharedConfigurationSettings,
): CommentClassifier {
  const { directives } = readSettings(sharedSettings);
  const claims = new Map<TSESTree.Comment, Claim>();
  const exportedNames = new Set<string>();
  let firstStatement: TSESTree.Node | undefined;

  const firstTokenOf = (node: TSESTree.Node): TSESTree.Token | null => {
    const outer = outermost(node);
    const decorator = "decorators" in node ? node.decorators[0] : undefined;
    const start = decorator && decorator.range[0] < outer.range[0] ? decorator : outer;
    return sourceCode.getFirstToken(start);
  };

  const claim = (
    node: TSESTree.Node,
    classification: Classification,
    name?: string | undefined,
  ): void => {
    const firstToken = firstTokenOf(node);
    if (!firstToken) return;
    for (const comment of attachedComments(sourceCode, firstToken)) {
      if (!claims.has(comment)) claims.set(comment, { classification, name });
    }
  };

  const claimExportable = (
    node: TSESTree.Node,
    target: Target,
    name: string | undefined,
    facts: Omit<Classification, "target" | "exported"> = {},
  ): void => {
    claim(node, { target, exported: isExportWrapper(node.parent), ...facts }, name);
  };

  const visitClass = (node: ClassNode): void => {
    if (node.parent.type === AST_NODE_TYPES.VariableDeclarator) return;
    claimExportable(node, Targets.Class, node.id?.name, { implements: implementsInterface(node) });
  };

  const visitClassMember = (member: ClassMember): void => {
    const owningClass = member.parent.parent;
    const owner = ownerOfClass(owningClass);
    claim(
      member,
      {
        target: Targets.ClassMember,
        exported: owner.exported,
        kind: memberKind(member),
        implements: implementsInterface(owningClass),
        accessibility: accessibilityOf(member),
        static: member.static,
      },
      owner.name,
    );
  };

  const visitTypeMember = (member: TypeMember): void => {
    if (
      member.parent.type !== AST_NODE_TYPES.TSInterfaceBody &&
      member.parent.type !== AST_NODE_TYPES.TSTypeLiteral
    ) {
      return;
    }
    const owner = ownerOfTypeMember(member);
    const kind = typeMemberKind(member);
    if (owner) {
      claim(member, { target: Targets.TypeMember, exported: owner.exported, kind }, owner.name);
    } else {
      claim(member, { target: Targets.TypeMember, kind });
    }
  };

  const visitVariable = (node: TSESTree.VariableDeclaration): void => {
    const [first] = node.declarations;
    const name = first?.id.type === AST_NODE_TYPES.Identifier ? first.id.name : undefined;
    const value = unwrapExpression(first?.init ?? null);
    if (
      value?.type === AST_NODE_TYPES.ArrowFunctionExpression ||
      value?.type === AST_NODE_TYPES.FunctionExpression
    ) {
      claimExportable(node, Targets.Function, name);
    } else if (value?.type === AST_NODE_TYPES.ClassExpression) {
      claimExportable(node, Targets.Class, name, { implements: implementsInterface(value) });
    } else if (isModuleLevel(node)) {
      claimExportable(node, Targets.Variable, name, { kind: node.kind });
    }
  };

  const visitFunction = (node: TSESTree.FunctionDeclaration | TSESTree.TSDeclareFunction): void => {
    claimExportable(node, Targets.Function, node.id?.name);
  };

  const targetOf = (comment: TSESTree.Comment): Classification => {
    const claimed = claims.get(comment);
    if (claimed) {
      const { classification, name } = claimed;
      const exportedLater = name !== undefined && exportedNames.has(name);
      return exportedLater ? { ...classification, exported: true } : classification;
    }
    if (isInlineWithCode(sourceCode.lines, comment)) return { target: Targets.Trailing };
    const beforeFirstStatement =
      firstStatement === undefined || comment.range[1] <= firstStatement.range[0];
    return { target: beforeFirstStatement ? Targets.FileHeader : Targets.Statement };
  };

  const visit = (node: TSESTree.Node): void => {
    switch (node.type) {
      case AST_NODE_TYPES.Program:
        firstStatement = node.body[0];
        return;
      case AST_NODE_TYPES.FunctionDeclaration:
      case AST_NODE_TYPES.TSDeclareFunction:
        visitFunction(node);
        return;
      case AST_NODE_TYPES.VariableDeclaration:
        visitVariable(node);
        return;
      case AST_NODE_TYPES.ClassDeclaration:
      case AST_NODE_TYPES.ClassExpression:
        visitClass(node);
        return;
      case AST_NODE_TYPES.MethodDefinition:
      case AST_NODE_TYPES.PropertyDefinition:
      case AST_NODE_TYPES.AccessorProperty:
      case AST_NODE_TYPES.TSAbstractMethodDefinition:
      case AST_NODE_TYPES.TSAbstractPropertyDefinition:
      case AST_NODE_TYPES.TSAbstractAccessorProperty:
        visitClassMember(node);
        return;
      case AST_NODE_TYPES.TSEnumDeclaration:
        claimExportable(node, Targets.Enum, node.id.name);
        return;
      case AST_NODE_TYPES.TSEnumMember: {
        const enumDeclaration = node.parent.parent;
        claim(
          node,
          { target: Targets.EnumMember, exported: isExportWrapper(enumDeclaration.parent) },
          enumDeclaration.id.name,
        );
        return;
      }
      case AST_NODE_TYPES.TSInterfaceDeclaration:
        claimExportable(node, Targets.Type, node.id.name, { kind: "interface" });
        return;
      case AST_NODE_TYPES.TSTypeAliasDeclaration:
        claimExportable(node, Targets.Type, node.id.name, { kind: "typeAlias" });
        return;
      case AST_NODE_TYPES.TSPropertySignature:
      case AST_NODE_TYPES.TSMethodSignature:
      case AST_NODE_TYPES.TSCallSignatureDeclaration:
      case AST_NODE_TYPES.TSConstructSignatureDeclaration:
      case AST_NODE_TYPES.TSIndexSignature:
        visitTypeMember(node);
        return;
      case AST_NODE_TYPES.TSModuleDeclaration: {
        const name = node.id.type === AST_NODE_TYPES.Identifier ? node.id.name : undefined;
        claimExportable(node, Targets.Namespace, name);
        return;
      }
      case AST_NODE_TYPES.ExportNamedDeclaration:
        if (node.source !== null) return;
        for (const specifier of node.specifiers) {
          if (specifier.local.type === AST_NODE_TYPES.Identifier) {
            exportedNames.add(specifier.local.name);
          }
        }
        return;
      case AST_NODE_TYPES.ExportDefaultDeclaration:
        if (node.declaration.type === AST_NODE_TYPES.Identifier) {
          exportedNames.add(node.declaration.name);
        }
        return;
      case AST_NODE_TYPES.TSExportAssignment:
        if (node.expression.type === AST_NODE_TYPES.Identifier) {
          exportedNames.add(node.expression.name);
        }
        return;
      default:
        return;
    }
  };

  return {
    visit,
    classify() {
      const result = new Map<TSESTree.Comment, Classification>();
      for (const comment of sourceCode.getAllComments()) {
        if (!isDirective(comment, directives)) result.set(comment, targetOf(comment));
      }
      return result;
    },
  };
}
