export type Result<T> =
  { readonly ok: true; readonly value: T } | { readonly ok: false; readonly reason: string };

export const succeed = <T>(value: T): Result<T> => ({ ok: true, value });

export const fail = <T>(reason: string): Result<T> => ({ ok: false, reason });
