import { describe, expect, it } from "vitest";
import { UNPRUNED_POLICIES } from "../src/inputs.js";
import { renderReport, reportMarker, type Report } from "../src/report.js";

const report: Report = {
  workingDirectory: ".",
  suppressionsLocation: "eslint-suppressions.json",
  rules: [],
  unprunedPolicy: UNPRUNED_POLICIES.fail,
  baseHasFile: true,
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

describe("reportMarker", () => {
  it("is a hidden comment with a short stable hash", () => {
    expect(reportMarker(report)).toMatch(/^<!-- eslint-suppression-burndown:[0-9a-f]{12} -->$/);
    expect(reportMarker({ ...report })).toBe(reportMarker(report));
  });

  it("differs by working directory, suppressions file and rule filter", () => {
    const markers = new Set([
      reportMarker(report),
      reportMarker({ ...report, workingDirectory: "apps/web" }),
      reportMarker({ ...report, suppressionsLocation: "config/suppressions.json" }),
      reportMarker({ ...report, rules: ["agent-comments/"] }),
    ]);
    expect(markers.size).toBe(4);
  });

  it("ignores the order of the rule filter", () => {
    expect(reportMarker({ ...report, rules: ["a/", "b"] })).toBe(
      reportMarker({ ...report, rules: ["b", "a/"] }),
    );
  });
});

describe("renderReport", () => {
  it("renders the prune diff by rule with a total row", () => {
    expect(renderReport(report)).toBe(
      [
        reportMarker(report),
        "## ESLint suppressions",
        "",
        "File: `eslint-suppressions.json`. Rules: every rule.",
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

  it("names the file in its working directory and the rule filter", () => {
    expect(
      renderReport({
        ...report,
        workingDirectory: "apps/web",
        rules: ["agent-comments/", "no-console"],
      }),
    ).toContain(
      "File: `apps/web/eslint-suppressions.json`. Rules: `agent-comments/`, `no-console`.",
    );
  });

  it("calls the counts a starting point when the merge base has no file", () => {
    expect(renderReport({ ...report, baseHasFile: false })).toContain(
      "The merge base has no suppressions file, so these counts are the starting point.",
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
      unprunedPolicy: UNPRUNED_POLICIES.warn,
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
