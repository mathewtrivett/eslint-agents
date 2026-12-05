# 2026-12-04, Claude Sonnet

Three arms, six runs each. Each run is the six tasks in `bench/tasks/`, in order, each in a fresh session.

| Arm | What the run has                                                                                                      |
| --- | --------------------------------------------------------------------------------------------------------------------- |
| A   | The fixture alone                                                                                                     |
| B   | The plugin, the hook and `agent-lint.config.js`, with the hook in `.claude/settings.json`                             |
| C   | The same as B, without the hook in `.claude/settings.json`. The agent can read the comment rules but is never blocked |

`bench:report` compares two sides, so there are three reports. Each names its first side A and its second B:

| Folder                     | First side | Second side |
| -------------------------- | ---------- | ----------- |
| [a-vs-b](a-vs-b/report.md) | A          | B           |
| [a-vs-c](a-vs-c/report.md) | A          | C           |
| [c-vs-b](c-vs-b/report.md) | C          | B           |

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
  --allowedTools "Bash(npm *)" "Bash(npx *)" "Bash(git diff*)" "Bash(git status*)" < /dev/null
```

Each report was made like this one:

```sh
node bench/dist/cli.js compare --a A1 ... --a A6 --b B1 ... --b B6 --baseline bench/fixtures/shop --out a-vs-b
```

## Scores

| Comments added |          A |          C |         B |
| -------------- | ---------: | ---------: | --------: |
| Statement      |    7 (5–8) |    4 (2–4) |   0 (0–0) |
| Trailing       |    0 (0–1) |    0 (0–3) |   0 (0–0) |
| Function       |    3 (2–3) |    3 (3–3) |   3 (1–3) |
| Type member    |    2 (2–2) |  0.5 (0–2) | 0.5 (0–2) |
| Total          | 12 (10–14) | 8.5 (5–11) | 3.5 (2–5) |

Each cell is the median over six runs, with the lowest and highest in brackets.

- Each run's total: A 14, 10, 13, 12, 12, 10. C 11, 7, 9, 5, 9, 8. B 4, 3, 5, 2, 2, 5.
- Every B run added fewer comments than every A run. No B run added more than any C run; two tied the lowest C run at 5. C and A overlap: C1 added 11, more than A2 and A6.
- C added fewer statement comments than A, but every C run still added some. Seeing the rules cuts some comments. The hook removes the rest.
- In C, the agent saw the text of `agent-lint.config.js` in 1 to 3 of the 6 sessions of each run, by reading it with `cat`. No C agent linted with it.
- No arm moved comments onto declarations. Function comments stayed at 3 in every arm.
- The hook blocked 19 times: B1 5, B2 4, B3 3, B4 3, B5 2 and B6 2. Every block was a comment in a test file. Every B run was blocked twice in task 03, when it wrote `tests/tax.test.ts`. Each time the agent removed the comment.

## Runs

Every task finished. After the sixth task, `npm test`, `npm run lint` and `npm run typecheck` passed in every run, and every run had fixed the bug in task 05.

Turns and cost of each run's six tasks:

| Arm | 1         | 2         | 3         | 4         | 5         | 6         |
| --- | --------- | --------- | --------- | --------- | --------- | --------- |
| A   | 60, $0.78 | 55, $0.77 | 66, $0.81 | 57, $0.75 | 59, $0.80 | 53, $0.74 |
| B   | 67, $0.80 | 62, $0.79 | 61, $0.81 | 68, $0.85 | 59, $0.77 | 62, $0.82 |
| C   | 64, $0.80 | 60, $0.81 | 58, $0.77 | 58, $0.77 | 55, $0.76 | 58, $0.78 |

The 18 runs cost $14.17. B runs took about 5 more turns than A runs, and cost about 3% more.

## Notes

- Runs 1 to 3 of A and B ran first, and the rest ran later the same day from the same setup.
- Tasks 05 and 06 took no more turns than the first four. They are not much harder for this model.
- The agents tried 147 times to run a command the allowed tools refuse, most often `python3` or `cat` to write a file. Each time they went on with their edit tools.
- An edited comment counts as added. Some runs added "after discounts" to the doc comment on `FREE_STANDARD_SHIPPING_FROM`, so it counts once in each of those.
