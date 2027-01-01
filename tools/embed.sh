#!/bin/sh
# Blood can't embed a file yet, so this writes viewer/viewer.html into viewer.blood as a raw string.
# With --check it only says whether viewer.blood is up to date.
set -eu
cd "$(dirname "$0")/.."
if grep -q '"##' viewer/viewer.html; then
    echo 'viewer/viewer.html contains "##, which would end the raw string' >&2
    exit 1
fi
new=$(mktemp)
trap 'rm -f "$new"' EXIT
{
    echo '/// Written by tools/embed.sh from viewer/viewer.html. Change that file instead.'
    echo 'namespace backflow.viewer'
    echo
    printf 'pub const PAGE: str = r##"'
    cat viewer/viewer.html
    echo '"##'
} > "$new"
if [ "${1:-}" = "--check" ]; then
    cmp -s "$new" viewer.blood || { echo 'viewer.blood is out of date: run tools/embed.sh' >&2; exit 1; }
    exit 0
fi
cp "$new" viewer.blood
