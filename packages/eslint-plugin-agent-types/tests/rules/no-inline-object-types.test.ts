import { noInlineObjectTypes } from "../../src/rules/no-inline-object-types.js";
import { ruleTester } from "eslint-agents-kit/testing";

const inline = { messageId: "inline" } as const;

ruleTester.run("no-inline-object-types", noInlineObjectTypes, {
  valid: [
    "interface Point { x: number; y: number }",
    "type Point = { x: number; y: number };",
    "type Result = { ok: true; value: string } | { ok: false; error: string };",
    "interface Shape { size: { width: number; height: number } }",
    "type Handler = (event: { name: string }) => void;",
    "type Box<T = { value: string }> = T;",
    "interface Options { onChange(value: { next: string }): void }",
    "function move(point: Point): Point { return point; }",
    "const sizes: Map<string, Size> = new Map();",
    "type Keys = { [K in Name]: string };",
    "function first(values: readonly string[]): string | undefined { return values[0]; }",
  ],
  invalid: [
    {
      code: "function move(point: { x: number; y: number }) {}",
      errors: [{ ...inline, line: 1, column: 22 }],
    },
    {
      code: "const move = (point: { x: number }): void => {};",
      errors: [inline],
    },
    {
      code: "function size(): { width: number; height: number } { return { width: 1, height: 1 }; }",
      errors: [inline],
    },
    {
      code: "const origin: { x: number; y: number } = { x: 0, y: 0 };",
      errors: [inline],
    },
    {
      code: "class Store { state: { count: number } = { count: 0 }; }",
      errors: [inline],
    },
    {
      code: "const sizes = new Map<string, { width: number }>();",
      errors: [inline],
    },
    {
      code: "async function load(): Promise<{ data: string }> { return { data: '' }; }",
      errors: [inline],
    },
    {
      code: "function all(points: { x: number }[]) {}",
      errors: [inline],
    },
    {
      code: "function parse(input: string): { ok: true } | { ok: false } { return { ok: true }; }",
      errors: [inline, inline],
    },
    {
      code: "const value = input as { name: string };",
      errors: [inline],
    },
    {
      code: "function render(props: { user: { name: string } }) {}",
      errors: [{ ...inline, column: 24 }],
    },
    {
      code: "function empty(options: {}) {}",
      errors: [inline],
    },
    {
      code: "function move(point: { x: number }) {}",
      options: [{ message: "Declare an interface in types.ts." }],
      errors: [{ messageId: "custom", data: { message: "Declare an interface in types.ts." } }],
    },
  ],
});
