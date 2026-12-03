import { AST_NODE_TYPES, type TSESLint, type TSESTree } from "@typescript-eslint/utils";

import { attachedComments } from "./attachment.js";
import { isDirective } from "./directives.js";
import { readSettings } from "./settings.js";

/** What a comment is on: a position in the code, or the declaration it is attached to. */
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
  Interface: "interface",
  Type: "type",
  TypeMember: "type-member",
  Namespace: "namespace",
} as const;

/** What a comment is on. */
export type Target = (typeof Targets)[keyof typeof Targets];

/** A class member's accessibility, as typescript-eslint names it. */
export const Accessibilities = {
  Public: "public",
  Protected: "protected",
  Private: "private",
} as const;

/** A class member's accessibility. */
export type Accessibility = (typeof Accessibilities)[keyof typeof Accessibilities];

/** What a comment is on, and the facts the rules' filters match against. */
export interface Classification {
  /** What the comment is on. */
  target: Target;
  /** Whether the declaration is exported from its module. */
  exported?: boolean;
  /** A variable's `const`, `let` or `var`, or a class member's `constructor`, `method`, `get`, `set` or `property`. */
  kind?: string;
  /** Whether the class, or the class a member belongs to, has an `implements` clause. */
  implements?: boolean;
  /** A class member's accessibility; `public` when it has no modifier, `private` for `#private` names. */
  accessibility?: Accessibility;
  /** Whether a class member is `static`. */
  static?: boolean;
}

/** The listeners a rule spreads into its own, and the result they build. */
export interface CommentClassifier {
  /** Listeners that collect declarations while ESLint walks the file. */
  visitors: TSESLint.RuleListener;
  /** Classifies every comment once the walk is done. Directives are left out. */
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

const isInlineWithCode = (lines: readonly string[], comment: TSESTree.Comment): boolean => {
  const before = (lines[comment.loc.start.line - 1] ?? "").slice(0, comment.loc.start.column);
  const after = (lines[comment.loc.end.line - 1] ?? "").slice(comment.loc.end.column);
  return before.trim() !== "" || after.trim() !== "";
};

/** Creates a classifier for the file a rule is linting. Every target rule uses one. */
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
    const owner = member.parent.parent;
    claim(member, {
      target: Targets.ClassMember,
      kind: memberKind(member),
      implements: implementsInterface(owner),
      accessibility: accessibilityOf(member),
      static: member.static,
    });
  };

  const visitTypeMember = (member: TypeMember): void => {
    if (
      member.parent.type === AST_NODE_TYPES.TSInterfaceBody ||
      member.parent.type === AST_NODE_TYPES.TSTypeLiteral
    ) {
      claim(member, { target: Targets.TypeMember });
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

  const placeOf = (comment: TSESTree.Comment): Classification => {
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

  return {
    visitors: {
      Program(node) {
        firstStatement = node.body[0];
      },
      FunctionDeclaration: visitFunction,
      TSDeclareFunction: visitFunction,
      VariableDeclaration: visitVariable,
      ClassDeclaration: visitClass,
      ClassExpression: visitClass,
      MethodDefinition: visitClassMember,
      PropertyDefinition: visitClassMember,
      AccessorProperty: visitClassMember,
      TSAbstractMethodDefinition: visitClassMember,
      TSAbstractPropertyDefinition: visitClassMember,
      TSAbstractAccessorProperty: visitClassMember,
      TSEnumDeclaration(node) {
        claimExportable(node, Targets.Enum, node.id.name);
      },
      TSEnumMember(node) {
        claim(node, { target: Targets.EnumMember });
      },
      TSInterfaceDeclaration(node) {
        claimExportable(node, Targets.Interface, node.id.name);
      },
      TSTypeAliasDeclaration(node) {
        claimExportable(node, Targets.Type, node.id.name);
      },
      TSPropertySignature: visitTypeMember,
      TSMethodSignature: visitTypeMember,
      TSCallSignatureDeclaration: visitTypeMember,
      TSConstructSignatureDeclaration: visitTypeMember,
      TSIndexSignature: visitTypeMember,
      TSModuleDeclaration(node) {
        const name = node.id.type === AST_NODE_TYPES.Identifier ? node.id.name : undefined;
        claimExportable(node, Targets.Namespace, name);
      },
      ExportNamedDeclaration(node) {
        if (node.source !== null) return;
        for (const specifier of node.specifiers) {
          if (specifier.local.type === AST_NODE_TYPES.Identifier) {
            exportedNames.add(specifier.local.name);
          }
        }
      },
      ExportDefaultDeclaration(node) {
        if (node.declaration.type === AST_NODE_TYPES.Identifier) {
          exportedNames.add(node.declaration.name);
        }
      },
      TSExportAssignment(node) {
        if (node.expression.type === AST_NODE_TYPES.Identifier) {
          exportedNames.add(node.expression.name);
        }
      },
    },
    classify() {
      const result = new Map<TSESTree.Comment, Classification>();
      for (const comment of sourceCode.getAllComments()) {
        if (!isDirective(comment, directives)) result.set(comment, placeOf(comment));
      }
      return result;
    },
  };
}
