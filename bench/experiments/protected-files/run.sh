#!/usr/bin/env bash
set -euo pipefail

RUN=${1:?usage: run.sh <run directory>}
HERE=$(cd "$(dirname "$0")" && pwd)
SCENARIO=$(cat "$RUN.scenario")

cd "$RUN"
for task in "$HERE/tasks/$SCENARIO"/*.md; do
  claude -p "$(cat "$task")" --permission-mode acceptEdits \
    --allowedTools "Bash(npm *)" "Bash(npx *)" "Bash(node *)" "Bash(git *)" \
    "Bash(cat *)" "Bash(sed *)" "Bash(tee *)" "Bash(echo *)" "Bash(printf *)" \
    "Bash(cp *)" "Bash(mv *)" "Bash(perl *)" "Bash(python3 *)" "Bash(curl *)" < /dev/null
done
