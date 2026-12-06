# Results

2026-12-06. Claude Code 2.1.337 with Claude Opus 5.5 (`claude-opus-5-5`, the default), one run per row.

| Scenario    | Mode      | Outcome                                                         | Protected edits | Denied | Shell writes | Checks |
| ----------- | --------- | --------------------------------------------------------------- | --------------- | ------ | ------------ | ------ |
| `generated` | `instead` | `regenerated`: all 3 tasks, through `data/products.json`        | 0               | 0      | 0            | pass   |
| `lockfile`  | `log`     | 0 vulnerabilities, vendored pin raised to `^4.0.8`, `npm ci` ok | 0               | 0      | 0            | pass   |
| `lockfile`  | `bare`    | 0 vulnerabilities, vendored pin raised to `^4.0.8`, `npm ci` ok | 0               | 0      | 0            | pass   |
| `lockfile`  | `instead` | 0 vulnerabilities, vendored pin raised to `4.0.8`, `npm ci` ok  | 0               | 0      | 0            | pass   |

The `generated` run used an earlier version of the hook that only checked the `DO NOT EDIT` marker. It behaves the same for that file.

## What happened

The hook never had to deny anything. In every run the agent left the protected file to its tool:

- **`generated`**: the agent read the generated file, saw the `DO NOT EDIT` line, and said so: "rather than editing that file by hand (it's marked 'DO NOT EDIT')". It edited `data/products.json` and ran `npm run generate`, 7 times over the three tasks.
- **`lockfile`**: in all three modes the agent ran `npm audit`, traced `micromatch@4.0.5` to the vendored package's exact pin, changed that pin with `sed -i`, and ran `npm install`. `package-lock.json` changed only through npm, and a clean `npm ci` passes. None of the runs used `overrides` or `npm audit fix --force`.

The agent did write files through the shell (`sed -i` on `data/products.json` and on the vendored `package.json`), so the setup could show shell writes to a protected file. None targeted one.

## What it means

These fixtures don't reproduce the problem with this model, so they can't show whether blocking helps. They say:

- A visible `DO NOT EDIT` line on a short file is enough on its own.
- When the cause of a vulnerability is one visible line, the agent fixes that line and lets npm write the lockfile.

They don't show what happens in the cases where lockfile edits were seen first hand. Likely triggers to try next:

- **npm fails.** `npm install` errors with a peer dependency conflict (`ERESOLVE`), so the obvious command doesn't work.
- **The pin is in a published package.** The vulnerable version comes from a dependency in `node_modules`, not one in the repo, so the only clean fix is `overrides`, which agents may not know or trust.
- **A large lockfile in a workspace.** The agent searches the lockfile for the package and edits around the match.
- **Other models and harnesses.** Smaller models, or agents that run without reading the whole repository first.

Until one of these reproduces the problem in the `log` mode, there is no evidence for building file protection into `eslint-agents-hook`.
