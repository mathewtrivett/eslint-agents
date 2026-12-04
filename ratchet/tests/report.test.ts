import { describe, expect, it } from "vitest";
import { MODES } from "../src/inputs.js";
import { renderReport, REPORT_MARKER, type Report } from "../src/report.js";

const report: Report = {
  rules: [],
  suppressionsLocation: "eslint-suppressions.json",
  mode: MODES.fail,
  diff: {
    rules: [
      { rule: "agent-comments/no-comments", before: 12, after: 9, change: -3 },
      { rule: "no-console", before: 0, after: 1, change: 1 },
    ],
    total: { before: 20, after: 18, change: -2 },
  },
  increases: [],
  unpruned: 0,
};

describe("renderReport", () => {
  it("renders the prune diff by rule with a total row", () => {
    expect(renderReport(report)).toBe(
      [
        REPORT_MARKER,
        "## ESLint suppressions",
        "",
        "Rules: every rule.",
        "Before is the merge base. After is this branch once ESLint prunes suppressions that no longer occur.",
        "",
        "| Rule | Before | After | Change |",
        "| --- | ---: | ---: | ---: |",
        "| `agent-comments/no-comments` | 12 | 9 | -3 |",
        "| `no-console` | 0 | 1 | +1 |",
        "| **Total** | 20 | 18 | -2 |",
        "",
      ].join("\n"),
    );
  });

  it("names the rule filter", () => {
    expect(renderReport({ ...report, rules: ["agent-comments/", "no-console"] })).toContain(
      "Rules: `agent-comments/`, `no-console`.",
    );
  });

  it("lists increases, new entries and unpruned suppressions as problems", () => {
    const markdown = renderReport({
      ...report,
      increases: [
        { file: "a.js", rule: "no-console", base: 1, head: 2 },
        { file: "b.js", rule: "no-console", base: 0, head: 3 },
      ],
      unpruned: 1,
      mode: MODES.warn,
    });
    expect(markdown).toContain(
      [
        "### Problems",
        "",
        "- More suppressions: `no-console` in `a.js` went from 1 to 2.",
        "- New suppression: `no-console` in `b.js` (3).",
        "- 1 suppression no longer occurs. Run `eslint --prune-suppressions` and commit `eslint-suppressions.json`. This is a warning.",
      ].join("\n"),
    );
  });
});
