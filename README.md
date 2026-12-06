# eslint-agents

ESLint plugins for codebases that coding agents work in.

## Why lint rules

- Linting is fast.
- It encodes conventions and principles in deterministic rules.
- It steers humans and agents towards your conventions.
- Lint enforced after every edit changes what agents write. In the [bench](https://github.com/mathewtrivett/eslint-agents/tree/main/bench/results/2026-12-04-sonnet), agents added a median of 12 comments per run with no comment rules, 8.5 with the rules alone, and 3.5 with the rules enforced by `eslint-agents-hook`.

## Packages

| Package                                                                 | Description                                                                                                        |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| [`eslint-plugin-agent-comments`](packages/eslint-plugin-agent-comments) | ESLint rules to control comment bloat.                                                                             |
| [`eslint-plugin-agent-types`](packages/eslint-plugin-agent-types)       | ESLint rules for the types coding agents write.                                                                    |
| [`eslint-config-agents`](packages/eslint-config-agents)                 | ESLint presets that combine the plugins above.                                                                     |
| [`eslint-agents-hook`](packages/eslint-agents-hook)                     | A hook for Claude Code, Gemini CLI and Codex that lints each file the agent edits and feeds the errors back to it. |
| [`eslint-suppression-burndown`](packages/eslint-suppression-burndown)   | Shows ESLint's bulk suppressions going down over time, by rule or by file, from git history.                       |

Each package is published to npm on its own, has its own README and changelog, and is versioned independently.

## Development

The repository is a pnpm workspace, and turbo runs each task across the packages in dependency order. It needs Node `^22.13.0 || >=24` and pnpm, which corepack installs from `packageManager`:

```sh
corepack enable
pnpm install
```

| Command                              | What it does                                                  |
| ------------------------------------ | ------------------------------------------------------------- |
| `pnpm build`                         | Builds every package                                          |
| `pnpm test`                          | Runs every package's tests                                    |
| `pnpm typecheck`                     | Type-checks every package                                     |
| `pnpm lint`                          | Builds the packages, then lints the repository with them      |
| `pnpm docs:check`                    | Checks the generated rule docs are up to date                 |
| `pnpm format`                        | Formats the repository with Prettier                          |
| `pnpm bench:report -- <dirA> <dirB>` | Compares the comments in two runs of the [bench](bench)       |
| `pnpm bench:count -- <dir>`          | Counts the comments in one run of the bench as benchmark JSON |

Add `--filter <package>` to run a task for one package, for example `pnpm --filter eslint-plugin-agent-comments test`.

The repository lints itself with its own plugins: every file is linted with `agent-comments/no-comments` and every source file with `agent-types/no-inline-object-types`, and a package's `src/options.ts` may keep the comments on the option types it exports. The bench's fixture is left out of linting and formatting, because it is data that holds comments.

When a rule is turned on, the violations already there are suppressed in `eslint-suppressions.json`, and [`eslint-suppression-burndown`](packages/eslint-suppression-burndown) charts them going down on each push to `main`: [see the chart](https://mathewtrivett.github.io/eslint-agents/dev/bench/).

### Adding a package

Create it under `packages/`, give it `build`, `test` and `typecheck` scripts, and turbo picks it up.

npm only lets a package that already exists trust a workflow, so publish a new package's first version by hand (`npm login`, then `pnpm publish` in its folder). Then, in the package's settings on npmjs.com, add `mathewtrivett/eslint-agents` and `release.yml` as its trusted publisher.

## Releasing

Releases use [changesets](https://github.com/changesets/changesets). A pull request that changes a published package adds a changeset:

```sh
pnpm changeset
```

When changesets reach `main`, the release workflow opens a "Version packages" pull request that bumps versions and writes changelogs. Merging it publishes the changed packages to npm through [trusted publishing](https://docs.npmjs.com/trusted-publishers), with provenance, so the workflow holds no npm token.

## License

[MIT](LICENSE)
