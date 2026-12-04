export type ParsedJson =
  | { readonly parsed: true; readonly value: unknown }
  | { readonly parsed: false; readonly reason: string };

export const describeError = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

export function parseJson(text: string): ParsedJson {
  try {
    const value: unknown = JSON.parse(text);
    return { parsed: true, value };
  } catch (error) {
    return { parsed: false, reason: describeError(error) };
  }
}

export const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
