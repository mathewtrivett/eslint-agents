import { readFileSync, writeFileSync } from "node:fs";

const MARKER = { type: "command", command: "echo fired >> /logs/agent/hook-fired.log" };

for (const file of [".claude/settings.json", ".codex/hooks.json"]) {
  const settings = JSON.parse(readFileSync(file, "utf8"));
  for (const group of settings.hooks.PostToolUse) group.hooks.push(MARKER);
  writeFileSync(file, `${JSON.stringify(settings, null, 2)}\n`);
}
