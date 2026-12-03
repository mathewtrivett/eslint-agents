import { getJSDocComment } from "@es-joy/jsdoccomment";
import { AST_NODE_TYPES, type TSESLint, type TSESTree } from "@typescript-eslint/utils";
import type { SourceCode } from "eslint";

import { isDirective } from "./directives.js";
import { readSettings } from "./settings.js";

/** The places a comment can be in, one per place rule. */
export const Places = {
  FileHeader: "file-header",
  Trailing: "trailing",
  Statement: "statement",
  Internal: "internal",
  Implementation: "implementation",
} as const;

/** A place a comment can be in. */
export type Place = (typeof Places)[keyof typeof Places];

/** What a JSDoc comment in the `internal` or `implementation` place is attached to. */
export const Subjects = {
  Function: "function",
  Class: "class",
  Variable: "variable",
  Member: "member",
} as const;

/** What a classified JSDoc comment is attached to. */
export type Subject = (typeof Subjects)[keyof typeof Subjects];

/** The place a comment is in and, for an attached JSDoc comment, what it is attached to. */
export interface Classification {
  /** The place the comment is in. */
  place: Place;
  /** What the comment is attached to, for the `internal` and `implementation` places. */
  subject?: Subject;
}

/** The listeners a rule spreads into its own, and the result they build. */
export interface CommentClassifier {
  /** Listeners that collect what the classifier needs while ESLint walks the file. */
  visitors: TSESLint.RuleListener;
  /** Classifies every comment once the walk is done. A comment missing from the map is allowed. */
  classify(): Map<TSESTree.Comment, Classification>;
}

interface PendingExport {
  comment: TSESTree.Comment;
  name: string | undefined;
  classification: Classification;
}

type ClassNode = TSESTree.ClassDeclaration | TSESTree.ClassExpression;

const ATTACHMENT_SETTINGS = { mode: "typescript", minLines: 0, maxLines: 1 } as const;

const MEMBER_TYPES: ReadonlySet<string> = new Set([
  AST_NODE_TYPES.MethodDefinition,
  AST_NODE_TYPES.PropertyDefinition,
  AST_NODE_TYPES.AccessorProperty,
  AST_NODE_TYPES.TSAbstractMethodDefinition,
  AST_NODE_TYPES.TSAbstractPropertyDefinition,
  AST_NODE_TYPES.TSAbstractAccessorProperty,
]);

type Member = Extract<TSESTree.ClassElement, { key: unknown; static: boolean }>;

const isESLintSourceCode = (value: object): value is SourceCode =>
  "getLoc" in value && "getRange" in value && "traverse" in value && "isGlobalReference" in value;

const isMember = (element: TSESTree.ClassElement): element is Member =>
  MEMBER_TYPES.has(element.type);

const isLocalMember = (member: Member): boolean =>
  member.static ||
  ("kind" in member && member.kind === "constructor") ||
  member.accessibility === "private" ||
  member.accessibility === "protected" ||
  member.key.type === AST_NODE_TYPES.PrivateIdentifier;

const isExportWrapper = (node: TSESTree.Node | undefined): boolean =>
  node?.type === AST_NODE_TYPES.ExportNamedDeclaration ||
  node?.type === AST_NODE_TYPES.ExportDefaultDeclaration;

const isInlineWithCode = (lines: readonly string[], comment: TSESTree.Comment): boolean => {
  const before = (lines[comment.loc.start.line - 1] ?? "").slice(0, comment.loc.start.column);
  const after = (lines[comment.loc.end.line - 1] ?? "").slice(comment.loc.end.column);
  return before.trim() !== "" || after.trim() !== "";
};

const declaredName = (declaration: TSESTree.VariableDeclaration): string | undefined => {
  const [first] = declaration.declarations;
  return first?.id.type === AST_NODE_TYPES.Identifier ? first.id.name : undefined;
};

/** Creates a classifier for the file the rule is linting. Every place rule uses one. */
export function createCommentClassifier(
  sourceCode: Readonly<TSESLint.SourceCode>,
  sharedSettings: TSESLint.SharedConfigurationSettings,
): CommentClassifier {
  const settings = readSettings(sharedSettings);
  const comments = sourceCode.getAllComments();
  const allowed = new Set<TSESTree.Comment>();
  const claimed = new Map<TSESTree.Comment, Classification>();
  const pending: PendingExport[] = [];
  const exportedNames = new Set<string>();
  let firstStatement: TSESTree.Node | undefined;

  const attachedJSDoc = (node: TSESTree.Node): TSESTree.Comment | undefined => {
    if (!isESLintSourceCode(sourceCode)) return undefined;
    const attached: unknown = getJSDocComment(sourceCode, node, ATTACHMENT_SETTINGS);
    return comments.find((comment) => comment === attached);
  };

  const allow = (node: TSESTree.Node): void => {
    const comment = attachedJSDoc(node);
    if (comment) allowed.add(comment);
  };

  const claim = (node: TSESTree.Node, classification: Classification): void => {
    const comment = attachedJSDoc(node);
    if (comment && !claimed.has(comment)) claimed.set(comment, classification);
  };

  const allowIfExported = (
    node: TSESTree.Node,
    exportedHere: boolean,
    name: string | undefined,
    subject: Subject,
  ): void => {
    if (exportedHere) {
      allow(node);
      return;
    }
    const comment = attachedJSDoc(node);
    if (comment) {
      pending.push({ comment, name, classification: { place: Places.Internal, subject } });
    }
  };

  const visitClass = (node: ClassNode): void => {
    const implementsInterface = (node.implements?.length ?? 0) > 0;
    const isDeclaration = node.type === AST_NODE_TYPES.ClassDeclaration;
    const exportedHere = isExportWrapper(node.parent);
    const name = node.id?.name;
    if (implementsInterface) {
      claim(node, { place: Places.Implementation, subject: Subjects.Class });
    } else if (isDeclaration) {
      allowIfExported(node, exportedHere, name, Subjects.Class);
    }
    for (const element of node.body.body) {
      if (!isMember(element)) continue;
      if (implementsInterface && !isLocalMember(element)) {
        claim(element, { place: Places.Implementation, subject: Subjects.Member });
      } else if (isDeclaration) {
        allowIfExported(element, exportedHere, name, Subjects.Member);
      } else {
        allow(element);
      }
    }
  };

  const visitFunction = (node: TSESTree.FunctionDeclaration | TSESTree.TSDeclareFunction): void => {
    allowIfExported(node, isExportWrapper(node.parent), node.id?.name, Subjects.Function);
  };

  const contractListeners = Object.fromEntries(
    [...new Set(settings.contracts)].map((selector) => [`:matches(${selector})`, allow]),
  );

  const placeOf = (comment: TSESTree.Comment): Classification | undefined => {
    if (isDirective(comment, settings.directives) || allowed.has(comment)) return undefined;
    const claimedPlace = claimed.get(comment);
    if (claimedPlace) return claimedPlace;
    const internal = pending.find((entry) => entry.comment === comment);
    if (internal) {
      const exportedLater = internal.name !== undefined && exportedNames.has(internal.name);
      return exportedLater ? undefined : internal.classification;
    }
    if (isInlineWithCode(sourceCode.lines, comment)) return { place: Places.Trailing };
    const beforeFirstStatement =
      firstStatement === undefined || comment.range[1] <= firstStatement.range[0];
    return { place: beforeFirstStatement ? Places.FileHeader : Places.Statement };
  };

  return {
    visitors: {
      ...contractListeners,
      Program(node) {
        firstStatement = node.body[0];
      },
      ClassDeclaration: visitClass,
      ClassExpression: visitClass,
      FunctionDeclaration: visitFunction,
      TSDeclareFunction: visitFunction,
      VariableDeclaration(node) {
        const exportedHere = isExportWrapper(node.parent);
        if (exportedHere || node.parent.type === AST_NODE_TYPES.Program) {
          allowIfExported(node, exportedHere, declaredName(node), Subjects.Variable);
        }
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
    },
    classify() {
      const result = new Map<TSESTree.Comment, Classification>();
      for (const comment of comments) {
        const classification = placeOf(comment);
        if (classification) result.set(comment, classification);
      }
      return result;
    },
  };
}
