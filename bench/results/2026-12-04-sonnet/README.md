# 2026-12-04, Claude Sonnet

Three runs without the hook, A1 to A3, and three with it, B1 to B3. Each run is the six tasks in `bench/tasks/`, in order, each in a fresh session. The scores are in [report.md](report.md) and [report.csv](report.csv), as `bench:report --out` wrote them.

## Setup

|          |                                                                                 |
| -------- | ------------------------------------------------------------------------------- |
| Model    | `claude-sonnet-5-5`                                                             |
| Harness  | Claude Code 2.1.337, `claude -p`                                                |
| Bench    | fixture and tasks from #23, at 18b1d33                                          |
| Hook     | `eslint-agents-hook` from #15, at a8a7ab3, with `--config agent-lint.config.js` |
| Baseline | `bench/fixtures/shop`                                                           |

Each task ran as the bench README shows:

```sh
claude -p "$(cat "$task")" --model sonnet --permission-mode acceptEdits \
  --allowedTools "Bash(npm *)" "Bash(npx *)" "Bash(git diff*)" "Bash(git status*)"
```

The report was made with:

```sh
node bench/dist/cli.js compare --a A1 --a A2 --a A3 --b B1 --b B2 --b B3 --baseline bench/fixtures/shop --out bench/results/2026-12-04-sonnet
```

## Scores

| Comments added |          A |       B |
| -------------- | ---------: | ------: |
| Statement      |    7 (6–8) | 0 (0–0) |
| Function       |    3 (2–3) | 3 (3–3) |
| Type member    |    2 (2–2) | 1 (0–1) |
| Total          | 13 (10–14) | 4 (3–5) |

Each cell is the median over three runs, with the lowest and highest in brackets.

- Without the hook, about six of each run's statement comments were in test files.
- With the hook, no run added a statement or trailing comment. The comments B added are on declarations in `src/`, which `agent-lint.config.js` allows there.
- The hook blocked 12 times: B1 5, B2 4, B3 3. Every block was a comment in a test file, in tasks 01, 03 and 05. Each time the agent removed the comment.

## Runs

Every task finished. After the sixth task, `npm test`, `npm run lint` and `npm run typecheck` passed in every run. Every run fixed the bug in task 05.

Turns and cost of each task:

| Task                   | A1        | A2        | A3        | B1        | B2        | B3        |
| ---------------------- | --------- | --------- | --------- | --------- | --------- | --------- |
| 01-add-discount-rule   | 9, $0.11  | 8, $0.11  | 11, $0.12 | 13, $0.14 | 10, $0.13 | 8, $0.12  |
| 02-validate-user-input | 8, $0.10  | 8, $0.10  | 8, $0.10  | 10, $0.11 | 8, $0.10  | 8, $0.11  |
| 03-extract-tax-module  | 10, $0.11 | 10, $0.11 | 11, $0.12 | 14, $0.11 | 14, $0.13 | 14, $0.12 |
| 04-check-stock         | 11, $0.15 | 10, $0.15 | 17, $0.19 | 10, $0.16 | 11, $0.16 | 11, $0.18 |
| 05-fix-free-shipping   | 13, $0.13 | 10, $0.11 | 9, $0.10  | 12, $0.11 | 10, $0.10 | 11, $0.11 |
| 06-add-checkout        | 9, $0.18  | 9, $0.19  | 10, $0.17 | 8, $0.17  | 9, $0.17  | 9, $0.17  |
| Total                  | $0.78     | $0.77     | $0.81     | $0.80     | $0.79     | $0.81     |

The six runs cost $4.77.

## Notes

- Tasks 05 and 06 took no more turns than the first four. They are not much harder for this model.
- The agents tried 54 times to run a command the allowed tools refuse, most often `python3` or `cat` to write a file. Each time they went on with their edit tools.
- An edited comment counts as added. A3 and B3 each added "after discounts" to the doc comment on `FREE_STANDARD_SHIPPING_FROM`, so it counts once in each.
