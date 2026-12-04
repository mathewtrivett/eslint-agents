import type { SourceHistory } from "../src/source-history.js";
import type { PruneResult, SuppressionLinter } from "../src/suppression-linter.js";
import type { WorkingTree } from "../src/working-tree.js";

export interface InMemorySourceHistory extends SourceHistory {
  commits: Map<string, Map<string, string>>;
  renamed: Map<string, string>;
}

export function createInMemorySourceHistory(mergeBaseSha: string): InMemorySourceHistory {
  const commits = new Map<string, Map<string, string>>();
  const renamed = new Map<string, string>();
  return {
    commits,
    renamed,
    mergeBase: () => mergeBaseSha,
    readFile: (commit, path) => commits.get(commit)?.get(path),
    renames: () => renamed,
    blobSha: (commit, path) => `blob:${commit}:${path}`,
    repositoryPath: (path) => path,
  };
}

export interface InMemoryWorkingTree extends WorkingTree {
  files: Map<string, string>;
}

export function createInMemoryWorkingTree(): InMemoryWorkingTree {
  const files = new Map<string, string>();
  return { files, read: (path) => files.get(path) };
}

export const createStubSuppressionLinter = (
  version: string,
  result: Omit<PruneResult, "prunedText"> & { prunedText?: string },
): SuppressionLinter => ({
  version,
  lintAndPrune: (suppressionsText) => ({
    ...result,
    prunedText: result.prunedText ?? suppressionsText,
  }),
});
