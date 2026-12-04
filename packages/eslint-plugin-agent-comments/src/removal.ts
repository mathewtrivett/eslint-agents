import { AST_NODE_TYPES, type TSESLint, type TSESTree } from "@typescript-eslint/utils";

import { isInlineWithCode, surroundingText, type SourceCode } from "./source-code.js";

export interface Removal {
  range: TSESLint.AST.Range;
  text: string;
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

const lineOf = (sourceCode: SourceCode, line: number): string | undefined =>
  sourceCode.lines[line - 1];

const leadingSpace = (text: string): number => text.length - text.trimStart().length;

const trailingSpace = (text: string): number => text.length - text.trimEnd().length;

const wholeLines = (sourceCode: SourceCode, span: TSESTree.NodeOrTokenData): Removal => {
  const firstLine = span.loc.start.line;
  const lastLine = span.loc.end.line;
  const previous = lineOf(sourceCode, firstLine - 1);
  const next = lineOf(sourceCode, lastLine + 1);
  if (isBlank(next) && (isBlank(previous) || opensBlock(previous))) {
    return {
      range: [lineStartIndex(sourceCode, firstLine), lineStartIndex(sourceCode, lastLine + 2)],
      text: "",
    };
  }
  if (isBlank(previous) && closesBlock(next)) {
    return {
      range: [lineStartIndex(sourceCode, firstLine - 1), lineStartIndex(sourceCode, lastLine + 1)],
      text: "",
    };
  }
  return {
    range: [lineStartIndex(sourceCode, firstLine), lineStartIndex(sourceCode, lastLine + 1)],
    text: "",
  };
};

const inline = (sourceCode: SourceCode, comment: TSESTree.Comment): Removal => {
  const [start, end] = comment.range;
  const { before, after } = surroundingText(sourceCode.lines, comment);
  const spaceBefore = trailingSpace(before);
  const spaceAfter = leadingSpace(after);
  if (after.trim() === "") return { range: [start - spaceBefore, end], text: "" };
  if (before.trim() === "") return { range: [start, end + spaceAfter], text: "" };
  if (comment.loc.start.line !== comment.loc.end.line) {
    return { range: [start - spaceBefore, end], text: "\n" };
  }
  if (spaceAfter > 0) return { range: [start, end + spaceAfter], text: "" };
  if (spaceBefore > 0) return { range: [start - spaceBefore, end], text: "" };
  return { range: [start, end], text: " " };
};

const emptyJsxContainer = (
  sourceCode: SourceCode,
  comment: TSESTree.Comment,
): TSESTree.JSXExpressionContainer | undefined => {
  const node = sourceCode.getNodeByRangeIndex(comment.range[0]);
  const container = node?.type === AST_NODE_TYPES.JSXEmptyExpression ? node.parent : node;
  if (
    container?.type !== AST_NODE_TYPES.JSXExpressionContainer ||
    container.expression.type !== AST_NODE_TYPES.JSXEmptyExpression ||
    sourceCode.getCommentsInside(container).length !== 1
  ) {
    return undefined;
  }
  return container;
};

export function removalOf(sourceCode: SourceCode, comment: TSESTree.Comment): Removal {
  const container = emptyJsxContainer(sourceCode, comment);
  if (container) {
    return isInlineWithCode(sourceCode.lines, container)
      ? { range: container.range, text: "" }
      : wholeLines(sourceCode, container);
  }
  return isInlineWithCode(sourceCode.lines, comment)
    ? inline(sourceCode, comment)
    : wholeLines(sourceCode, comment);
}
