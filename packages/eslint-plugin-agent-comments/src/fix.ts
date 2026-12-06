import {
  AST_NODE_TYPES,
  AST_TOKEN_TYPES,
  type TSESLint,
  type TSESTree,
} from "@typescript-eslint/utils";

import { CommentTypes, commentTypeOf } from "./comment-types.js";
import { directiveText, isDirective } from "./directives.js";
import { memoize } from "./memoize.js";
import {
  emptyJsxContainer,
  isEmptyJsxContainer,
  jsxChildrenBefore,
  type Removal,
  removalOf,
} from "./removal.js";
import { LINE_COUNT_DIRECTIVE, readSettings } from "./settings.js";
import type { SourceCode } from "./source-code.js";

export const REMOVE_MESSAGE_ID = "remove";

export const REMOVE_MESSAGE = "Remove this comment.";

export type CommentMessageId = "comment" | "custom" | typeof REMOVE_MESSAGE_ID;

export const removalMeta = (
  fixable: boolean,
): Pick<TSESLint.RuleMetaData<CommentMessageId>, "fixable" | "hasSuggestions"> => ({
  ...(fixable ? { fixable: "code" } : {}),
  hasSuggestions: true,
});

export interface CommentReport {
  comment: TSESTree.Comment;
  message: string | undefined;
  fixable: boolean;
}

const isComment = (token: TSESTree.Token | null): token is TSESTree.Comment =>
  token?.type === AST_TOKEN_TYPES.Line || token?.type === AST_TOKEN_TYPES.Block;

const commentsBelowNextLineDirective = memoize((sourceCode: SourceCode) =>
  memoize((nextLineDirectives: readonly RegExp[]): ReadonlySet<TSESTree.Comment> => {
    const below = new Set<TSESTree.Comment>();
    let previous: TSESTree.Comment | undefined;
    let directiveAbove = false;
    for (const comment of sourceCode.getAllComments()) {
      const before = sourceCode.getTokenBefore(comment, { includeComments: true });
      if (!isComment(before) || before !== previous) directiveAbove = false;
      if (directiveAbove) below.add(comment);
      directiveAbove ||= isDirective(comment, nextLineDirectives);
      previous = comment;
    }
    return below;
  }),
);

const isBlankJsxText = (node: TSESTree.JSXChild): boolean =>
  node.type === AST_NODE_TYPES.JSXText && node.value.trim() === "";

const containersFollowNextLineDirective = (
  sourceCode: SourceCode,
  container: TSESTree.JSXExpressionContainer,
  nextLineDirectives: readonly RegExp[],
): boolean => {
  for (const sibling of jsxChildrenBefore(container)) {
    if (isBlankJsxText(sibling)) continue;
    if (!isEmptyJsxContainer(sibling)) return false;
    const comments = sourceCode.getCommentsInside(sibling);
    if (comments.some((inner) => isDirective(inner, nextLineDirectives))) return true;
  }
  return false;
};

const followsNextLineDirective = (
  sourceCode: SourceCode,
  comment: TSESTree.Comment,
  nextLineDirectives: readonly RegExp[],
): boolean => {
  if (commentsBelowNextLineDirective(sourceCode)(nextLineDirectives).has(comment)) return true;
  const container = emptyJsxContainer(sourceCode, comment);
  return (
    container !== undefined &&
    containersFollowNextLineDirective(sourceCode, container, nextLineDirectives)
  );
};

interface LineSpan {
  first: number;
  last: number;
}

const countedLineSpans = memoize((sourceCode: SourceCode): readonly LineSpan[] =>
  sourceCode.getAllComments().flatMap((comment) => {
    const count = LINE_COUNT_DIRECTIVE.exec(directiveText(comment))?.[1];
    if (count === undefined) return [];
    const first = comment.loc.end.line + 1;
    return [{ first, last: first + Number(count) - 1 }];
  }),
);

const touchesSpan = (comment: TSESTree.Comment, span: LineSpan): boolean =>
  comment.loc.start.line <= span.last + 1 && comment.loc.end.line >= span.first;

interface Remedy {
  suggest: TSESLint.ReportSuggestionArray<CommentMessageId>;
  fix?: TSESLint.ReportFixFunction;
}

const removalFix =
  (removal: Removal): TSESLint.ReportFixFunction =>
  (fixer) =>
    fixer.replaceTextRange(removal.range, removal.text);

const fixesAutomatically = (
  comment: TSESTree.Comment,
  removal: Removal,
  spans: readonly LineSpan[],
): boolean =>
  removal.automatic &&
  commentTypeOf(comment) !== CommentTypes.JSDoc &&
  !spans.some((span) => touchesSpan(comment, span));

const remedyOf = (removal: Removal | undefined, automatic: boolean): Remedy => {
  if (removal === undefined) return { suggest: [] };
  const fix = removalFix(removal);
  return { suggest: [{ messageId: REMOVE_MESSAGE_ID, fix }], ...(automatic ? { fix } : {}) };
};

const reportedMessage = (message: string | undefined) =>
  message === undefined
    ? { messageId: "comment" as const }
    : { messageId: "custom" as const, data: { message } };

export function createCommentReporter(
  context: Readonly<TSESLint.RuleContext<CommentMessageId, readonly unknown[]>>,
): (report: CommentReport) => void {
  const { sourceCode } = context;
  const { nextLineDirectives } = readSettings(context.settings);
  const spans = countedLineSpans(sourceCode);
  return ({ comment, message, fixable }) => {
    const removal = followsNextLineDirective(sourceCode, comment, nextLineDirectives)
      ? undefined
      : removalOf(sourceCode, comment);
    const automatic =
      fixable && removal !== undefined && fixesAutomatically(comment, removal, spans);
    context.report({
      loc: comment.loc,
      ...reportedMessage(message),
      ...remedyOf(removal, automatic),
    });
  };
}
