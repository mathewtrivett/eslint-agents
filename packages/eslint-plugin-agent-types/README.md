# eslint-plugin-agent-types

ESLint rules for the types coding agents write.

Agents often write object types inline, on a parameter or return type, instead of naming them. `no-inline-object-types` reports those, so each shape gets a name as an interface or type alias.

## Quick start

```sh
npm install --save-dev eslint eslint-plugin-agent-types
```

Requires ESLint 9 or 10 with flat config, a TypeScript parser such as `typescript-eslint`, and Node `^22.13.0 || >=24`.

```js
// eslint.config.js
import agentTypes from "eslint-plugin-agent-types";
import tseslint from "typescript-eslint";

export default [...tseslint.configs.recommended, agentTypes.configs.recommended];
```

The `recommended` configuration registers the plugin and turns on every rule.

## Rules

<!-- begin auto-generated rules list -->

💼 Configurations enabled in.\
✅ Set in the `recommended` configuration.

| Name                                                           | Description                                                                   | 💼  |
| :------------------------------------------------------------- | :---------------------------------------------------------------------------- | :-- |
| [no-inline-object-types](docs/rules/no-inline-object-types.md) | Disallow object types written inline, outside a named interface or type alias | ✅  |

<!-- end auto-generated rules list -->

## License

[MIT](LICENSE)
