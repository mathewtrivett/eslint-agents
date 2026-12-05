# agent-types/no-inline-object-types

📝 Disallow object types written inline, outside a named interface or type alias.

💼 This rule is enabled in the ✅ `recommended` config.

<!-- end auto-generated rule header -->

An object type written where a value is typed has no name, so it can't be imported, reused or documented, and errors and hovers show its whole shape. Declare it as an interface or type alias instead.

The rule reports an object type on a parameter, return type, variable, class field, type argument or type assertion, including one inside a union, array or generic. An object type inside a named interface or type alias is allowed. Of nested object types, only the outermost is reported, so naming it fixes both.

Only object types are reported. Unions, function types, tuples and generics such as `Record<string, number>` are not.

## Rule details

Examples of **incorrect** code:

```ts
function move(point: { x: number; y: number }) {}
```

```ts
async function load(): Promise<{ data: string }> {}
```

```ts
const sizes = new Map<string, { width: number }>();
```

Examples of **correct** code:

```ts
interface Point {
  x: number;
  y: number;
}

function move(point: Point) {}
```

```ts
type Result = { ok: true; value: string } | { ok: false; error: string };
```

```ts
function align(side: "left" | "right") {}
```

## Options

### `message`

Agents read the message in their tool output and people in their editor, so use it to say where your codebase keeps its types.

The message to report in place of the rule's own, which is:

> Name this object type. Declare it as an interface or type alias that says what it is, and use that name here.

```js
"agent-types/no-inline-object-types": ["error", { message: "Declare this type in the module's types.ts." }]
```
