const fileHeader = /^\*\*\* (Add|Update|Delete) File: (.+)$/;
const moveHeader = /^\*\*\* Move to: (.+)$/;

interface PatchedFiles {
  readonly paths: readonly string[];
  readonly lastUpdated: boolean;
}

function readHeader(files: PatchedFiles, line: string): PatchedFiles {
  const moved = moveHeader.exec(line);
  if (moved !== null && files.lastUpdated) {
    return { paths: [...files.paths.slice(0, -1), moved[1] ?? ""], lastUpdated: false };
  }
  const header = fileHeader.exec(line);
  if (header === null) return files;
  const [, kind, path = ""] = header;
  if (kind === "Delete") return { paths: files.paths, lastUpdated: false };
  return { paths: [...files.paths, path], lastUpdated: kind === "Update" };
}

export function patchedFilePaths(patch: string): readonly string[] {
  const files = patch
    .split(/\r?\n/)
    .map((line) => line.trimEnd())
    .reduce(readHeader, { paths: [], lastUpdated: false });
  return [...new Set(files.paths.map((path) => path.trim()).filter((path) => path !== ""))];
}
