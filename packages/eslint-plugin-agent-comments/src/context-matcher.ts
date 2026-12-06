import { AST_NODE_TYPES, type TSESTree } from "@typescript-eslint/utils";

import { attachedComments } from "./attachment.js";
import type { NoCommentsContext } from "./options.js";
import type { SourceCode } from "./source-code.js";

export interface ContextEntry {
  context: string;
  message?: string;
}

export type Listener = (node: TSESTree.Node) => void;

export interface ContextMatcher {
  listeners: Record<string, Listener>;
  entryCovering(comment: TSESTree.Comment): ContextEntry | undefined;
}

interface Match {
  node: TSESTree.Node;
  entry: number;
  attached: readonly TSESTree.Comment[];
}

const WHOLE_PROGRAM: readonly ContextEntry[] = [{ context: AST_NODE_TYPES.Program }];

export const contextEntries = (
  contexts: readonly NoCommentsContext[] | undefined,
): readonly ContextEntry[] =>
  contexts === undefined || contexts.length === 0
    ? WHOLE_PROGRAM
    : contexts.map((entry) => (typeof entry === "string" ? { context: entry } : entry));

const within = (node: TSESTree.Node, comment: TSESTree.Comment): boolean =>
  comment.range[0] >= node.range[0] && comment.range[1] <= node.range[1];

const covers = (match: Match, comment: TSESTree.Comment): boolean =>
  match.node.type === AST_NODE_TYPES.Program ||
  within(match.node, comment) ||
  match.attached.includes(comment);

export function createContextMatcher(
  sourceCode: SourceCode,
  entries: readonly ContextEntry[],
): ContextMatcher {
  const matches: Match[] = [];
  let ordered: readonly Match[] | undefined;

  const recordMatches =
    (selector: string): Listener =>
    (node) => {
      entries.forEach((entry, index) => {
        if (entry.context === selector) {
          matches.push({ node, entry: index, attached: attachedComments(sourceCode, node) });
        }
      });
    };

  const selectors = [...new Set(entries.map((entry) => entry.context))];
  return {
    listeners: Object.fromEntries(selectors.map((selector) => [selector, recordMatches(selector)])),
    entryCovering(comment) {
      ordered ??= matches.toSorted((a, b) => a.entry - b.entry);
      const match = ordered.find((candidate) => covers(candidate, comment));
      return match === undefined ? undefined : entries[match.entry];
    },
  };
}
