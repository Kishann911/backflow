#!/bin/sh
# Tests the extension in a separate VS Code, with a profile of its own. Usage: sh test/run.sh PATH/TO/backflow
set -eu
here=$(cd "$(dirname "$0")/.." && pwd)
BACKFLOW_BIN=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
home=$(mktemp -d /tmp/bf-code.XXXXXX)
BACKFLOW_LOG=$home/log
export BACKFLOW_BIN BACKFLOW_LOG
"${CODE:-code}" --user-data-dir "$home/user" --extensions-dir "$home/extensions" --skip-welcome --skip-release-notes --disable-workspace-trust --disable-telemetry \
    --extensionDevelopmentPath="$here" --extensionTestsPath="$here/test/index.js" "$here/../../examples/refund" >"$home/out" 2>&1 || true
# The command may return before the window has closed.
n=0
while ! grep -qE '^(passed|FAIL)' "$BACKFLOW_LOG" 2>/dev/null && [ $n -lt 120 ]; do sleep 0.5; n=$((n + 1)); done
cat "$BACKFLOW_LOG" 2>/dev/null || tail -20 "$home/out"
grep -q '^passed$' "$BACKFLOW_LOG"
