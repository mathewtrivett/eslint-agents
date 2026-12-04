import { describe, expect, it } from "vitest";
import { MODES } from "../src/inputs.js";
import { renderReport, REPORT_MARKER, type Report } from "../src/report.js";
import { SCOPES } from "../src/suppressions.js";

const report: Report = {
  scope: SCOPES.agentComments,
  suppressionsLocation: "eslint-suppressions.json",
  mode: MODES.fail,
  changes: [{ rule: "agent-comments/no-comments", base: 12, head: 9 }],
  increases: [],
  unpruned: 0,
  remaining: 9,
  commentCharactersRemoved: 480,
  tokens: 120,
};

describe("renderReport", () => {
  it("renders the delta, the remaining debt and the token estimate", () => {
    expect(renderReport(report)).toBe(
      [
        REPORT_MARKER,
        "## ESLint suppressions",
        "",
        "Scope: rules that start with `agent-comments/`.",
        "",
        "| Rule | Base | Head | Change |",
        "| --- | ---: | ---: | ---: |",
        "| `agent-comments/no-comments` | 12 | 9 | -3 |",
        "",
        "Remaining: 9 suppressed violations.",
        "Comment tokens removed: about 120 (480 characters / 4).",
        "",
      ].join("\n"),
    );
  });

  it("says when no count changed", () => {
    expect(renderReport({ ...report, changes: [], scope: SCOPES.all })).toContain(
      "Scope: every rule.\n\nNo suppression counts changed.",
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
