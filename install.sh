#!/bin/sh
# Installs Backflow into ~/.local/bin. It downloads a ready-made program and checks it. If there isn't one for your
# computer, it builds Backflow from source with your Blood compiler.
# Usage: curl -fsSL https://raw.githubusercontent.com/Kishann911/backflow/main/install.sh | sh
#   BACKFLOW_DIR=DIR       put it somewhere else
#   BACKFLOW_VERSION=TAG   install that release, such as v0.2.0
#   BACKFLOW_SOURCE=1      always build from source
set -eu
repo=https://github.com/Kishann911/backflow
to="${BACKFLOW_DIR:-$HOME/.local/bin}"
version="${BACKFLOW_VERSION:-}"
say() { printf '%s\n' "$*"; }

case "$(uname -s) $(uname -m)" in
  "Darwin arm64") name=macos-arm64 ;;
  "Linux x86_64") name=linux-x86_64 ;;
  "Linux aarch64" | "Linux arm64") name=linux-arm64 ;;
  Darwin* | Linux*) name= ;;
  *) say "Backflow works on macOS and Linux. On Windows, you can use it inside WSL."; exit 1 ;;
esac
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

sum() { if command -v sha256sum >/dev/null 2>&1; then sha256sum "$1"; else shasum -a 256 "$1"; fi | cut -d ' ' -f 1; }

ready_made() {
  [ -n "$name" ] && [ -z "${BACKFLOW_SOURCE:-}" ] || return 1
  file=backflow-$name.tar.gz
  if [ -n "$version" ]; then from=$repo/releases/download/$version; else from=$repo/releases/latest/download; fi
  say "Downloading Backflow for $name..."
  curl -fsSL "$from/$file" -o "$tmp/$file" 2>/dev/null && curl -fsSL "$from/$file.sha256" -o "$tmp/$file.sha256" 2>/dev/null || { say "There's no ready-made one to download."; return 1; }
  [ "$(sum "$tmp/$file")" = "$(cut -d ' ' -f 1 "$tmp/$file.sha256")" ] || { say "The download doesn't match its checksum, so it wasn't installed. Please try again."; exit 1; }
  tar -xzf "$tmp/$file" -C "$tmp"
  "$tmp/backflow" --version >/dev/null 2>&1 || { say "The ready-made one doesn't start on this computer."; return 1; }
  mv "$tmp/backflow" "$tmp/built"
}

from_source() {
  command -v git >/dev/null 2>&1 || { say "Building Backflow needs git. Install it, then run this again."; exit 1; }
  [ -n "$blood" ] || { say "Building Backflow needs Blood. Install it first:"; say "  curl -fsSL https://blood-lang.org/install.sh | sh -s -- --version 0.0.28"; exit 1; }
  say "Building Backflow from source with $("$blood" --version 2>/dev/null | head -n 1)..."
  git clone -q --depth 1 ${version:+--branch "$version"} "$repo.git" "$tmp/source"
  (cd "$tmp/source" && "$blood" build --release -o "$tmp/built") >"$tmp/log" 2>&1 || { cat "$tmp/log"; say "The build failed. Backflow needs Blood 0.0.28."; exit 1; }
}

blood=$(command -v blood || true)
[ -n "$blood" ] || { [ -x "$HOME/.blood/bin/blood" ] && blood="$HOME/.blood/bin/blood"; } || true
ready_made || from_source
mkdir -p "$to"
mv "$tmp/built" "$to/backflow"
say "Installed $to/backflow"
[ -n "$blood" ] || { say "It works together with Blood, which isn't installed yet:"; say "  curl -fsSL https://blood-lang.org/install.sh | sh -s -- --version 0.0.28"; }
case ":$PATH:" in
  *":$to:"*) say "Try it: open a Blood project and run  backflow test" ;;
  *) say "One more step. Add this line to ~/.zshrc or ~/.bashrc, then open a new terminal:"; say "  export PATH=\"$to:\$PATH\"" ;;
esac
