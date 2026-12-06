import { AST_NODE_TYPES, type TSESLint, type TSESTree } from "@typescript-eslint/utils";

import { enclosingNodeOf } from "./enclosing-node.js";
import { isInlineWithCode, surroundingText, type SourceCode } from "./source-code.js";

export interface Removal {
  range: TSESLint.AST.Range;
  text: string;
  automatic: boolean;
}

const isBlank = (line: string | undefined): boolean => line !== undefined && line.trim() === "";

const opensBlock = (line: string | undefined): boolean =>
  line === undefined || /[{[(]\s*$/.test(line);

const closesBlock = (line: string | undefined): boolean =>
  line === undefined || /^\s*[}\])]/.test(line);

const lineStartIndex = (sourceCode: SourceCode, line: number): number =>
  line > sourceCode.lines.length
    ? sourceCode.text.length
    : sourceCode.getIndexFromLoc({ line, column: 0 });

const lineOf = (sourceCode: SourceCode, line: number): string | undefined => {
  const endsFile = line === sourceCode.lines.length && sourceCode.lines[line - 1] === "";
  return endsFile ? undefined : sourceCode.lines[line - 1];
};

const leadingSpace = (text: string): number => text.length - text.trimStart().length;

const trailingSpace = (text: string): number => text.length - text.trimEnd().length;

const wholeLines = (
  sourceCode: SourceCode,
  span: TSESTree.NodeOrTokenData,
  automatic: boolean,
): Removal => {
  const firstLine = span.loc.start.line;
  const lastLine = span.loc.end.line;
  const previous = lineOf(sourceCode, firstLine - 1);
  const next = lineOf(sourceCode, lastLine + 1);
  if (isBlank(next) && (isBlank(previous) || opensBlock(previous))) {
    return {
      range: [lineStartIndex(sourceCode, firstLine), lineStartIndex(sourceCode, lastLine + 2)],
      text: "",
      automatic,
    };
  }
  if (isBlank(previous) && closesBlock(next)) {
    return {
      range: [lineStartIndex(sourceCode, firstLine - 1), lineStartIndex(sourceCode, lastLine + 1)],
      text: "",
      automatic,
    };
  }
  return {
    range: [lineStartIndex(sourceCode, firstLine), lineStartIndex(sourceCode, lastLine + 1)],
    text: "",
    automatic,
  };
};

const LINE_BREAK = /\r\n|[\r\n\u2028\u2029]/;

const inline = (sourceCode: SourceCode, comment: TSESTree.Comment): Removal => {
  const [start, end] = comment.range;
  const { before, after } = surroundingText(sourceCode.lines, comment);
  if (after.trim() === "") {
    return { range: [start - trailingSpace(before), end], text: "", automatic: true };
  }
  const lineBreak = LINE_BREAK.exec(comment.value)?.[0];
  if (lineBreak !== undefined && before.trim() !== "") {
    return { range: [start, end], text: lineBreak, automatic: false };
  }
  const spaced = trailingSpace(before) > 0 || leadingSpace(after) > 0 || before === "";
  return { range: [start, end], text: spaced ? "" : " ", automatic: false };
};

const rendersText = (node: TSESTree.Node | undefined): boolean =>
  node?.type === AST_NODE_TYPES.JSXText && (node.value.trim() !== "" || !/[\r\n]/.test(node.value));

const jsxChildren = (
  container: TSESTree.JSXExpressionContainer,
): readonly TSESTree.JSXChild[] | undefined => {
  const { parent } = container;
  return parent.type === AST_NODE_TYPES.JSXElement || parent.type === AST_NODE_TYPES.JSXFragment
    ? parent.children
    : undefined;
};

const siblingsRenderText = (container: TSESTree.JSXExpressionContainer): boolean => {
  const children = jsxChildren(container);
  if (children === undefined) return true;
  const index = children.indexOf(container);
  return rendersText(children[index - 1]) || rendersText(children[index + 1]);
};

export const jsxChildrenBefore = (
  container: TSESTree.JSXExpressionContainer,
): readonly TSESTree.JSXChild[] => {
  const children = jsxChildren(container) ?? [];
  return children.slice(0, children.indexOf(container)).toReversed();
};

export const isEmptyJsxContainer = (
  node: TSESTree.Node | null | undefined,
): node is TSESTree.JSXExpressionContainer =>
  node?.type === AST_NODE_TYPES.JSXExpressionContainer &&
  node.expression.type === AST_NODE_TYPES.JSXEmptyExpression;

export const emptyJsxContainer = (
  sourceCode: SourceCode,
  comment: TSESTree.Comment,
): TSESTree.JSXExpressionContainer | undefined => {
  const node = enclosingNodeOf(sourceCode, comment);
  const container = node?.type === AST_NODE_TYPES.JSXEmptyExpression ? node.parent : node;
  return isEmptyJsxContainer(container) && sourceCode.getCommentsInside(container).length === 1
    ? container
    : undefined;
};

const contentOf = (node: TSESTree.Node | undefined): readonly unknown[] | undefined => {
  switch (node?.type) {
    case AST_NODE_TYPES.BlockStatement:
    case AST_NODE_TYPES.StaticBlock:
    case AST_NODE_TYPES.ClassBody:
    case AST_NODE_TYPES.TSModuleBlock:
      return node.body;
    case AST_NODE_TYPES.ObjectExpression:
      return node.properties;
    case AST_NODE_TYPES.ArrayExpression:
      return node.elements;
    case AST_NODE_TYPES.SwitchStatement:
      return node.cases;
    default:
      return undefined;
  }
};

const isOnlyContent = (sourceCode: SourceCode, comment: TSESTree.Comment): boolean =>
  contentOf(enclosingNodeOf(sourceCode, comment))?.length === 0;

const commentRemoval = (sourceCode: SourceCode, comment: TSESTree.Comment): Removal =>
  isInlineWithCode(sourceCode.lines, comment)
    ? inline(sourceCode, comment)
    : wholeLines(sourceCode, comment, true);

export function removalOf(sourceCode: SourceCode, comment: TSESTree.Comment): Removal | undefined {
  const container = emptyJsxContainer(sourceCode, comment);
  if (container) {
    if (siblingsRenderText(container)) return undefined;
    return isInlineWithCode(sourceCode.lines, container)
      ? { range: container.range, text: "", automatic: false }
      : wholeLines(sourceCode, container, false);
  }
  const removal = commentRemoval(sourceCode, comment);
  return isOnlyContent(sourceCode, comment) ? { ...removal, automatic: false } : removal;
}
