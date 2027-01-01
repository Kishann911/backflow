#!/bin/sh
# What the GitHub Action runs. It reads DIRECTORY, COVERAGE and MIN_COVERAGE, and writes to the job's summary.
set -u
export NO_COLOR=1
dir=${DIRECTORY:-.}
out=$(mktemp -d "${RUNNER_TEMP:-${TMPDIR:-/tmp}}/backflow.XXXXXX")
cd "$dir" || exit 1
block() { printf '```text\n'; sed '/./,$!d' "$1"; printf '```\n'; }

backflow dev --once >"$out/test" 2>&1
code=$?
cat "$out/test"
if [ $code -ne 0 ]; then
  { echo "### A Blood test fails"; echo; block "$out/test"; } >>"$GITHUB_STEP_SUMMARY"
  # Puts the failure on its line in the pull request.
  at=$(sed -n 's/^ *\(.*\) at \([^ ]*\.blood\):\([0-9][0-9]*\)$/\1|\2|\3/p' "$out/test" | head -n 1)
  if [ -n "$at" ]; then
    what=${at%%|*} rest=${at#*|}
    file=${rest%|*} line=${rest##*|}
    [ "$dir" = . ] || file=${dir%/}/$file
    echo "::error file=$file,line=$line,title=Backflow::$what"
    if backflow view --out "$out/recording.html" >/dev/null 2>&1; then
      echo "recording=$out/recording.html" >>"$GITHUB_OUTPUT"
      { echo; echo "Download **backflow-recording** from this run and open it in a browser to step through what happened."; } >>"$GITHUB_STEP_SUMMARY"
    fi
  fi
else
  echo "### Every Blood test passes" >>"$GITHUB_STEP_SUMMARY"
fi

if [ "${COVERAGE:-false}" = true ] || [ -n "${MIN_COVERAGE:-}" ]; then
  backflow cover --lcov coverage.lcov ${MIN_COVERAGE:+--min "$MIN_COVERAGE"} >"$out/cover" 2>&1
  covered=$?
  cat "$out/cover"
  { echo; echo "### Lines the tests run"; echo; block "$out/cover"; } >>"$GITHUB_STEP_SUMMARY"
  [ ! -f coverage.lcov ] || echo "lcov=${dir%/}/coverage.lcov" >>"$GITHUB_OUTPUT"
  [ $covered -eq 0 ] || code=1
fi
exit $code
