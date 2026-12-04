export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const readPath = (value: unknown, path: readonly string[]): unknown =>
  path.reduce<unknown>((current, key) => (isRecord(current) ? current[key] : undefined), value);

export function readString(value: unknown, path: readonly string[], source: string): string {
  const found = readPath(value, path);
  if (typeof found !== "string" || found === "") {
    throw new Error(`${source} has no "${path.join(".")}".`);
  }
  return found;
}

export function readNumber(value: unknown, path: readonly string[], source: string): number {
  const found = readPath(value, path);
  if (typeof found !== "number") {
    throw new Error(`${source} has no "${path.join(".")}".`);
  }
  return found;
}
