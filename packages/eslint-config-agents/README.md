# eslint-config-agents

ESLint presets that combine the eslint-agents plugins.

It installs [`eslint-plugin-agent-comments`](https://github.com/mathewtrivett/eslint-agents/tree/main/packages/eslint-plugin-agent-comments#readme) and [`eslint-plugin-agent-types`](https://github.com/mathewtrivett/eslint-agents/tree/main/packages/eslint-plugin-agent-types#readme), and each preset turns on their configurations together. It has no rules of its own: each plugin is registered under its own namespace, so a rule has the same ID (for example `agent-comments/no-comments`) whether you install the plugin directly or through this package.

## Quick start

```sh
npm install --save-dev eslint eslint-config-agents
```

Requires ESLint 9 or 10 with flat config, a TypeScript parser such as `typescript-eslint`, and Node `^22.13.0 || >=24`.

```js
// eslint.config.js
import agents from "eslint-config-agents";
import tseslint from "typescript-eslint";

export default [...tseslint.configs.recommended, ...agents.recommended];
```

## Presets

Each preset is an array of configurations.

| Preset        | `agent-comments` | `agent-types` |
| ------------- | ---------------- | ------------- |
| `recommended` | `recommended`    | `recommended` |
| `strict`      | `strict`         | `recommended` |

To change a rule's options or settings, see each plugin's README.

## License

[MIT](LICENSE)
