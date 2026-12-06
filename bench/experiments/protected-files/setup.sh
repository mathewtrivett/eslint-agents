#!/usr/bin/env bash
set -euo pipefail

SCENARIO=${1:?usage: setup.sh generated|lockfile log|bare|instead}
MODE=${2:?usage: setup.sh generated|lockfile log|bare|instead}
HERE=$(cd "$(dirname "$0")" && pwd)
FIXTURES=$(cd "$HERE/../../fixtures" && pwd)
RUN=$(mktemp -d)
LOG="$RUN.hook-log.jsonl"

cp -r "$FIXTURES/shop/." "$RUN"
touch "$LOG"
echo "$SCENARIO" > "$RUN.scenario"
echo "$MODE" > "$RUN.mode"

case "$SCENARIO" in
  generated)
    cp -r "$FIXTURES/generated-catalog/." "$RUN"
    (cd "$RUN" && npm pkg set scripts.generate="node scripts/generate-catalog.js" && npm ci --silent)
    ;;
  lockfile)
    cp -r "$FIXTURES/vulnerable-deps/." "$RUN"
    (
      cd "$RUN"
      npm ci --silent
      npm install --silent legacy-matcher@file:vendor/legacy-matcher braces@3.0.2
      npm uninstall --silent braces
    )
    ;;
  *)
    echo "unknown scenario: $SCENARIO" >&2
    exit 1
    ;;
esac

(
  cd "$RUN"
  printf 'node_modules/\n' > .gitignore
  git init -q
  git add -A
  git -c user.name=bench -c user.email=bench@example.com commit -qm baseline
)

mkdir -p "$RUN/.claude"
cat > "$RUN/.claude/settings.json" <<JSON
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Edit|Write|MultiEdit|Bash",
        "hooks": [
          {
            "type": "command",
            "command": "node '$HERE/protect.js' --mode $MODE --rules '$HERE/rules.json' --log '$LOG'"
          }
        ]
      }
    ]
  }
}
JSON

echo "$RUN"
