# Principles

These decide what this repository builds, and what it doesn't.

1. **Enforce the team's rules, not ours.** The hook lints with the project's own ESLint config and suppressions. The rules in this repository are options to add, not a baseline to adopt.

2. **Evidence before rules.** A rule exists because teams report the problem: in agent instruction files, code review, issue trackers or research. Its proposal links to that evidence.

3. **Don't reinvent.** If a maintained package already has the rule, depend on it or point to it. Don't copy it. Build only for real gaps.

4. **Measure, don't assert.** A rule or hook earns its place by changing what agents write in the [bench](bench). Measure the side effects too: whether the task still passes, extra turns, and whether the agent works around the rule.

5. **Precision over coverage.** A noisy rule teaches agents to suppress it. Prefer narrow rules with almost no false positives. The comment rules ban comments by where they are, not by guessing what they mean.

6. **Tell the agent what to do instead.** An error message is an instruction. It names the fix, or the command to run, not only the problem.

7. **Catch it at the edit.** Feedback after each edit beats feedback at the end of a task. Preventing an edit beats asking for it to be undone.

8. **One setup for every agent.** Configure once and get the same behaviour in every harness a team uses.

9. **Strict on new code, patient with old.** A rule should be adoptable today without fixing everything first: suppress what exists and burn it down over time.

10. **Make dodging visible.** An inline `eslint-disable` needs a reason. A rule or hook that pushes agents towards disabling it has failed, and the bench should show it.
