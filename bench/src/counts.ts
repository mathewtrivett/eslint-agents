export type Counts<Key extends string> = Record<Key, number>;

export function addCounts<Key extends string>(
  keys: readonly Key[],
  a: Counts<Key>,
  b: Counts<Key>,
): Counts<Key> {
  const sum = { ...a };
  for (const key of keys) sum[key] = a[key] + b[key];
  return sum;
}

export const sumCounts = <Key extends string>(
  keys: readonly Key[],
  zero: Counts<Key>,
  counts: readonly Counts<Key>[],
): Counts<Key> => counts.reduce((total, each) => addCounts(keys, total, each), zero);
