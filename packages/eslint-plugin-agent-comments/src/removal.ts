import { AST_NODE_TYPES, type TSESLint, type TSESTree } from "@typescript-eslint/utils";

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

const lineOf = (sourceCode: SourceCode, line: number): string | undefined =>
  sourceCode.lines[line - 1];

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

const hasText = (node: TSESTree.Node | undefined): boolean =>
  node?.type === AST_NODE_TYPES.JSXText && node.value.trim() !== "";

const siblingsHaveText = (container: TSESTree.JSXExpressionContainer): boolean => {
  const { parent } = container;
  if (parent.type !== AST_NODE_TYPES.JSXElement && parent.type !== AST_NODE_TYPES.JSXFragment) {
    return true;
  }
  const index = parent.children.indexOf(container);
  return hasText(parent.children[index - 1]) || hasText(parent.children[index + 1]);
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

export function removalOf(sourceCode: SourceCode, comment: TSESTree.Comment): Removal | undefined {
  const container = emptyJsxContainer(sourceCode, comment);
  if (container) {
    if (siblingsHaveText(container)) return undefined;
    return isInlineWithCode(sourceCode.lines, container)
      ? { range: container.range, text: "", automatic: false }
      : wholeLines(sourceCode, container, false);
  }
  return isInlineWithCode(sourceCode.lines, comment)
    ? inline(sourceCode, comment)
    : wholeLines(sourceCode, comment, true);
}
