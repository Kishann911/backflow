#!/bin/sh
# Installs Backflow: downloads its source, builds it with your Blood compiler and puts it in ~/.local/bin.
# Usage: curl -fsSL https://raw.githubusercontent.com/Kishann911/backflow/main/install.sh | sh
set -eu
to="${BACKFLOW_DIR:-$HOME/.local/bin}"
say() { printf '%s\n' "$*"; }

case "$(uname -s)" in
  Darwin | Linux) ;;
  *) say "Backflow works on macOS and Linux. On Windows, you can try it inside WSL."; exit 1 ;;
esac
command -v git >/dev/null 2>&1 || { say "Backflow needs git. Install it, then run this again."; exit 1; }
blood=$(command -v blood || true)
[ -n "$blood" ] || { [ -x "$HOME/.blood/bin/blood" ] && blood="$HOME/.blood/bin/blood"; } || true
[ -n "$blood" ] || { say "Backflow needs Blood. Install it first:"; say "  curl -fsSL https://blood-lang.org/install.sh | sh -s -- --version 0.0.28"; exit 1; }

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
say "Downloading Backflow..."
git clone -q --depth 1 https://github.com/Kishann911/backflow.git "$tmp/backflow"
say "Building it with $("$blood" --version 2>/dev/null | head -n 1)..."
(cd "$tmp/backflow" && "$blood" build -o "$tmp/built") >"$tmp/log" 2>&1 || { cat "$tmp/log"; say "The build failed. Backflow needs Blood 0.0.28."; exit 1; }
mkdir -p "$to"
mv "$tmp/built" "$to/backflow"
say "Installed $to/backflow"
case ":$PATH:" in
  *":$to:"*) say "Try it: open a Blood project and run  backflow test" ;;
  *) say "One more step. Add this line to ~/.zshrc or ~/.bashrc, then open a new terminal:"; say "  export PATH=\"$to:\$PATH\"" ;;
esac
