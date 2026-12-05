import { createGitRepository, type LogRange, type Revision } from "./git.js";

export interface SuppressionHistory {
  changes(path: string, since: string | undefined): readonly Revision[];
  changesAfter(path: string, commit: string): readonly Revision[];
  lastChangeBefore(path: string, date: string): Revision | undefined;
  mergeBase(revision: string): Revision;
  readAt(commit: string, path: string): string | undefined;
  readCurrent(path: string): string | undefined;
}

const SHALLOW_CLONE =
  "The clone is shallow, so the history of the suppressions file is cut short. Fetch the whole history, for example with fetch-depth: 0 in actions/checkout.";

export function createGitHistory(cwd: string): SuppressionHistory {
  const repository = createGitRepository(cwd);

  const changesInOrder = (path: string, range: LogRange): Revision[] => {
    if (repository.isShallow()) throw new Error(SHALLOW_CLONE);
    return repository.firstParentLog(path, range).toReversed();
  };

  return {
    changes: (path, since) => changesInOrder(path, since === undefined ? {} : { since }),
    changesAfter: (path, commit) => changesInOrder(path, { after: commit }),
    lastChangeBefore: (path, date) => repository.firstParentLog(path, { until: date, limit: 1 })[0],
    mergeBase: (revision) => repository.mergeBase(revision),
    readAt: (commit, path) => repository.show(commit, path),
    readCurrent: (path) => repository.readWorkingTree(path),
  };
}
