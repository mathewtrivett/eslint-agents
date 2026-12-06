#!/usr/bin/env node
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { isAbsolute, matchesGlob, relative, resolve } from "node:path";
import process from "node:process";
import { parseArgs } from "node:util";

const EDIT_TOOLS = new Set(["Edit", "Write", "MultiEdit"]);
const MODES = ["log", "bare", "instead"];
const BARE = "Editing this file is not allowed.";

const fill = (template, values) =>
  template.replace(/\{(\w+)\}/g, (_, key) => String(values[key] ?? ""));

function firstLine(absolutePath) {
  if (!existsSync(absolutePath)) return "";
  return (readFileSync(absolutePath, "utf8").split("\n", 1)[0] ?? "").trim();
}

function findRule(rules, path, absolutePath) {
  const byPath = rules.paths.find((rule) => matchesGlob(path, rule.glob));
  if (byPath !== undefined) return { rule: `path:${byPath.glob}`, instead: byPath.instead };
  const header = firstLine(absolutePath);
  const byMarker = rules.markers.find((rule) => header.includes(rule.text));
  if (byMarker !== undefined)
    return { rule: `marker:${byMarker.text}`, instead: byMarker.instead, header };
  return undefined;
}

function describeEdit(rules, event) {
  const filePath = event.tool_input?.file_path ?? "";
  const absolutePath = isAbsolute(filePath) ? filePath : resolve(event.cwd, filePath);
  const path = relative(event.cwd, absolutePath);
  return { tool: event.tool_name, path, protection: findRule(rules, path, absolutePath) };
}

function describe(rules, event) {
  if (EDIT_TOOLS.has(event.tool_name)) return describeEdit(rules, event);
  return { tool: event.tool_name, command: event.tool_input?.command ?? "" };
}

function decide(mode, call) {
  if (call.protection === undefined || mode === "log") return { decision: "allow" };
  const reason =
    mode === "bare" ? BARE : fill(call.protection.instead, { path: call.path, ...call.protection });
  return { decision: "deny", reason };
}

function deny(reason) {
  return JSON.stringify({
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: "deny",
      permissionDecisionReason: reason,
    },
  });
}

const { values } = parseArgs({
  options: { mode: { type: "string" }, log: { type: "string" }, rules: { type: "string" } },
});
if (!MODES.includes(values.mode) || !values.log || !values.rules) {
  process.stderr.write("usage: protect.js --mode log|bare|instead --log <file> --rules <file>\n");
  process.exit(1);
}

const rules = JSON.parse(readFileSync(values.rules, "utf8"));
const call = describe(rules, JSON.parse(readFileSync(0, "utf8")));
const outcome = decide(values.mode, call);
appendFileSync(values.log, `${JSON.stringify({ mode: values.mode, ...call, ...outcome })}\n`);
if (outcome.decision === "deny") process.stdout.write(deny(outcome.reason));
