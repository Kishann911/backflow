#!/bin/sh
# Records real programs with a built backflow and checks what it says. Usage: tests/e2e.sh PATH/TO/backflow
set -u
bf=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
top=$(cd "$(dirname "$0")/.." && pwd)
BACKFLOW_CACHE=$(mktemp -d)
export BACKFLOW_CACHE NO_COLOR=1
trap 'rm -rf "$BACKFLOW_CACHE"' EXIT
bad=0

# expect NAME EXIT TEXT ACTUAL_EXIT OUTPUT
expect() {
    if [ "$2" != "$4" ]; then echo "FAIL $1: exit $4, not $2"; echo "$5"; bad=1; return; fi
    case "$5" in *"$3"*) echo "ok   $1" ;; *) echo "FAIL $1: no \"$3\" in:"; echo "$5"; bad=1 ;; esac
}
try() { # NAME DIR EXIT TEXT ARGS...
    name=$1 dir=$2 code=$3 text=$4; shift 4
    out=$(cd "$top/$dir" && "$bf" "$@" 2>&1); expect "$name" "$code" "$text" "$?" "$out"
}

try "finds the failing test" examples/refund 1 "division_by_zero at main.blood:46" test
try "shows the calls" examples/refund 0 "main.blood:51" show
try "follows a value into another function" examples/refund 0 "count: 1 -> 0" why day
try "and says which line" examples/refund 0 "main.blood:33" why day
try "speaks JSON" examples/refund 0 '"was":"Day { count: 1,' why day --json
try "goes back to a step" examples/refund 0 "step 20 of 28" show 20
try "writes a page" examples/refund 0 "Wrote" view --out "$BACKFLOW_CACHE/page.html"
try "records a program that works" examples/refund 0 "Finished without a failure" run
try "records a hang" tests/cases/hang 1 "Still running: timed out after 2 s" run --timeout 2
try "ends where a failure began" tests/cases/oops 1 "oops.port" run
try "records a seeded test" tests/cases/prop 1 "assert failed at main.blood" test
try "passes arguments on" tests/cases/args 1 "args: 2, 14" run -- a b
try "keeps dbg's own lines" tests/cases/args 1 "main.blood:8: mine 0" run
try "hides secrets" tests/cases/args 0 "api_key is hidden" why api_key
try "names an unknown option" examples/refund 2 "there is no option --nope" test --nope 1
try "records all of itself" . 0 '"values"' check --json
try "is happy when every test passes" tests/cases/cover 0 "All 4 tests pass" test
try "says where the values came from" examples/refund 1 "day.count is 0: last changed at main.blood:33, from 1 to 0" test
try "explains a failure on save" examples/refund 1 "1 of 2 tests fails" dev --once
try "and says when there is none" tests/cases/cover 0 "All 4 tests pass" dev --once
try "finds the lines no test runs" tests/cases/cover 0 "18 of 24  10, 20, 32, 45-50" cover
try "fails below the coverage you ask for" tests/cases/cover 1 "--min asks for 90%" cover --min 90
try "writes LCOV" tests/cases/cover 0 "18 of 24" cover --lcov "$BACKFLOW_CACHE/lcov.info"
out=$(grep -c '^DA:[0-9]*,0$' "$BACKFLOW_CACHE/lcov.info"); expect "with the same lines in it" 0 "6" $? "$out"
# The whole conversations an editor and a coding agent have with it.
for who in editor agent; do
    out=$(python3 "$top/tests/tools/$who.py" "$bf" 2>&1); expect "talks to an $who" 0 "ok" $? "$out"
done
# What the GitHub Action does with a failing test.
mkdir "$BACKFLOW_CACHE/bin" && cp "$bf" "$BACKFLOW_CACHE/bin/backflow"
out=$(cd "$top" && PATH="$BACKFLOW_CACHE/bin:$PATH" RUNNER_TEMP="$BACKFLOW_CACHE" GITHUB_STEP_SUMMARY="$BACKFLOW_CACHE/summary" GITHUB_OUTPUT="$BACKFLOW_CACHE/output" DIRECTORY=examples/refund sh tools/action.sh 2>&1)
expect "marks the line in a pull request" 1 "::error file=examples/refund/main.blood,line=46,title=Backflow::division_by_zero" $? "$out"
out=$(cat "$BACKFLOW_CACHE/summary" "$BACKFLOW_CACHE/output"); expect "and keeps the recording" 0 "recording=" $? "$out"
# Its own tests have to pass with probes in every function, too.
out=$(cd "$BACKFLOW_CACHE"/backflow-*/copy && "${BACKFLOW_BLOOD:-blood}" test 2>&1 | tail -1); expect "probes don't change behaviour" 0 "failed=0 skipped=0 refused=0" $? "$out"
exit $bad
