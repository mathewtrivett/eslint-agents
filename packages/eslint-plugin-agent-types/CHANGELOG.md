# eslint-plugin-agent-types

## 0.1.1

### Patch Changes

- 9af5608: Rules set their default options only in `meta.defaultOptions`. The deprecated top-level `defaultOptions`, which only ESLint 8 read, is gone.

## 0.1.0

### Minor Changes

- c4eba9b: Add `eslint-plugin-agent-types`, with `no-inline-object-types`: it reports an object type written inline on a parameter, return type, variable, class field, type argument or type assertion, so it gets a name as an interface or type alias. The `recommended` configuration turns it on.
