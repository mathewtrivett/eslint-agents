# Contributing

Before you propose a new rule, hook feature or package, read the [principles](PRINCIPLES.md).

## Setup

The repository is a pnpm workspace. It needs Node `^22.13.0 || >=24`:

```sh
corepack enable
pnpm install
```

The commands are in the [README](README.md#development). Before you open a pull request, run what CI runs:

```sh
pnpm format:check && pnpm build && pnpm lint && pnpm typecheck && pnpm test && pnpm docs:check
```

A pull request that changes a published package adds a changeset with `pnpm changeset`.

The repository lints itself with `agent-comments/no-comments`, so source and tests have no comments. Names carry the meaning.

It also limits file and function size and complexity, lints TypeScript with typescript-eslint's `strictTypeChecked` and `stylisticTypeChecked` configs, and requires `toStrictEqual` in tests. The violations that were already there are in `eslint-suppressions.json`. Fix them rather than adding more, and run `npx eslint . --prune-suppressions` after a fix. The [Lint debt](.github/workflows/lint-debt.yml) workflow reports the burndown with `eslint-suppression-burndown`.

`.claude/settings.json` runs `eslint-agents-hook` after each edit, so Claude Code gets the lint errors for the file it changed. The hook runs the workspace's build, so run `pnpm build` first.

## Releasing

Merging a pull request with a changeset updates the "chore: version packages" pull request. Merging that publishes the new versions to npm from the release workflow, with trusted publishing.

npm only takes a trusted publisher for a package that is already on npm, so a new package is published once by hand first:

```sh
npm login
pnpm publish:new            # lists the public packages not on npm yet
pnpm publish:new --publish  # builds and publishes them
```

Then, on npmjs.com, add a trusted publisher to each new package: GitHub Actions, `mathewtrivett/eslint-agents` and `release.yml`. The script prints the links.

## Tests

Each package's tests are in its `tests` folder and run with vitest:

```sh
pnpm --filter eslint-plugin-agent-comments test
pnpm --filter eslint-plugin-agent-comments exec vitest run tests/rules/no-trailing-comments.test.ts
```

Rule tests use `ruleTester` from `tests/rule-tester.ts`. Every invalid case lists its `suggestions`. In a rule that can fix, each invalid case also gives its `output`, which is `null` when the comment is not fixed.

## Adding a rule

In `packages/eslint-plugin-agent-comments`:

1. Read [docs/design.md](packages/eslint-plugin-agent-comments/docs/design.md). A new idea that cuts across declarations is a trait, not a rule.
2. Add `src/rules/<name>.ts`. A rule for one target uses `createTargetRule` with its `target`, `description`, `message` and the `traits` its `ignores` accepts. The message says what to do instead of the comment, starts with "Remove this" and stays under 200 characters.
3. Register it in `src/rules/index.ts`.
4. Add `tests/rules/<name>.test.ts`.
5. Add `docs/rules/<name>.md` in the shape of the other rule pages, then run `pnpm --filter eslint-plugin-agent-comments docs` to generate its header and the README's rule list.

## Adding a harness

In `packages/eslint-agents-hook`:

1. Read the harness's official hook docs: the event that runs after a file edit, its stdin payload, and how a hook's output reaches the model. Cite them in the pull request.
2. Add `src/harnesses/<harness>.ts` exporting a `Harness`: an `adapter` that reads the event and reports the errors, and an `installation` that `init` merges into the harness's settings file.
3. Register it in `supportedHarnesses` in `src/harnesses/index.ts`.
4. Add a fixture event payload in `tests/fixtures/` and cases to `tests/run-hook.test.ts` and `tests/init.test.ts`.
5. Add an example to `examples/` and a row to the README's harness table.
