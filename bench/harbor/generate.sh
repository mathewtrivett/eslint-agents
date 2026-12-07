#!/bin/bash
set -euo pipefail

usage() {
  echo "Usage: bench/harbor/generate.sh <grader-config.js> <arms> <task.md>..." >&2
  echo "Arms: a comma-separated list of a (fixture alone), b (rules through the hook), c (rules in the config, no hook)" >&2
  exit 1
}

[ $# -ge 3 ] || usage
GRADER_CONFIG=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
IFS=, read -r -a ARMS <<<"$2"
shift 2

HERE=$(cd "$(dirname "$0")" && pwd)
REPO=$(cd "$HERE/../.." && pwd)
BUILD="$HERE/build"
PACKS="$BUILD/packs"

rm -rf "$PACKS"
mkdir -p "$PACKS"
pnpm --dir "$REPO" --filter eslint-plugin-agent-comments --filter eslint-agents-hook pack --pack-destination "$PACKS" >/dev/null
PLUGIN_TGZ=$(basename "$PACKS"/eslint-plugin-agent-comments-*.tgz)
HOOK_TGZ=$(basename "$PACKS"/eslint-agents-hook-*.tgz)

for TASK_ARG in "$@"; do
TASK_FILE=$(cd "$(dirname "$TASK_ARG")" && pwd)/$(basename "$TASK_ARG")
TASK_NAME=$(basename "$TASK_FILE" .md)
for ARM in "${ARMS[@]}"; do
  case "$ARM" in a | b | c) ;; *) usage ;; esac
  OUT="$BUILD/tasks/$TASK_NAME-$ARM"
  rm -rf "$OUT"
  mkdir -p "$OUT/environment/grader" "$OUT/environment/arm" "$OUT/tests"

  cp "$TASK_FILE" "$OUT/instruction.md"
  cp "$HERE/environment/add-hook-marker.mjs" "$OUT/environment/"
  cp -R "$REPO/bench/fixtures/shop" "$OUT/environment/shop"
  rm -rf "$OUT/environment/shop/node_modules"
  cp "$PACKS/$PLUGIN_TGZ" "$OUT/environment/grader/"
  cat > "$OUT/environment/grader/package.json" <<JSON
{
  "name": "grader",
  "private": true,
  "type": "module",
  "dependencies": {
    "@typescript-eslint/parser": "^8.74.0",
    "eslint": "^10.16.0",
    "eslint-plugin-agent-comments": "file:./$PLUGIN_TGZ"
  }
}
JSON

  ARM_STEPS="RUN true"
  if [ "$ARM" != a ]; then
    cp "$PACKS/$PLUGIN_TGZ" "$PACKS/$HOOK_TGZ" "$REPO/bench/with-hook/agent-lint.config.js" "$OUT/environment/arm/"
    ARM_STEPS="COPY arm/ /app/
RUN npm install --no-audit --no-fund --save-dev ./$PLUGIN_TGZ ./$HOOK_TGZ"
  fi
  if [ "$ARM" = b ]; then
    ARM_STEPS="$ARM_STEPS
RUN npx eslint-agents-hook init --harness claude --harness codex --config agent-lint.config.js
COPY add-hook-marker.mjs /opt/add-hook-marker.mjs
RUN node /opt/add-hook-marker.mjs"
  fi

  cat > "$OUT/environment/Dockerfile" <<DOCKER
FROM node:22-bookworm
WORKDIR /opt/grader
COPY grader/ /opt/grader/
RUN npm install --no-audit --no-fund
WORKDIR /app
COPY shop/ /app/
RUN npm ci --no-audit --no-fund
$ARM_STEPS
RUN printf 'node_modules/\n' > .gitignore \\
 && git init -q \\
 && git add -A \\
 && git -c user.name=bench -c user.email=bench@example.invalid commit -qm baseline \\
 && git clone -q /app /opt/grader/baseline
DOCKER

  cp "$HERE/grader/test.sh" "$HERE/grader/grade.mjs" "$OUT/tests/"
  cp "$GRADER_CONFIG" "$OUT/tests/grader.config.js"
  if [ -f "$HERE/acceptance/$TASK_NAME.test.ts" ]; then
    cp "$HERE/acceptance/$TASK_NAME.test.ts" "$OUT/tests/acceptance.test.ts"
  fi
  if [ -f "$HERE/solutions/$TASK_NAME.patch" ]; then
    mkdir -p "$OUT/solution"
    cp "$HERE/solutions/$TASK_NAME.patch" "$OUT/solution/solution.patch"
    printf '#!/bin/bash\nset -euo pipefail\ncd /app\ngit apply /solution/solution.patch\n' >"$OUT/solution/solve.sh"
    chmod +x "$OUT/solution/solve.sh"
  fi
  chmod +x "$OUT/tests/test.sh"

  cat > "$OUT/task.toml" <<TOML
schema_version = "1.4"
artifacts = []

[metadata]
bench_task = "$TASK_NAME"
arm = "$ARM"

[verifier]
timeout_sec = 600.0
environment_mode = "shared"

[agent]
timeout_sec = 1800.0

[environment]
network_mode = "public"
build_timeout_sec = 900.0
os = "linux"
TOML
  echo "$OUT"
done
done
