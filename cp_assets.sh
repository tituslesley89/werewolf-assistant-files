#!/bin/bash
set -euo pipefail
shopt -s nullglob

cd "$(dirname "${BASH_SOURCE[0]}")"
site="../werewolf-assistant"

fail() {
  echo "Nothing was copied: $1" >&2
  exit 1
}

[[ -e "$site/.git" ]] || fail "$site is missing or not a git repository."

npm run build || fail "the build failed."

scripts=(dist/js/*)
styles=(dist/css/*)
[[ -f dist/index.html && -f dist/favicon.ico && ${#scripts[@]} -gt 0 && ${#styles[@]} -gt 0 ]] \
  || fail "the build in dist is incomplete."

mkdir -p "$site/js" "$site/css"
rm -rf "$site"/js/* "$site"/css/*
cp "${scripts[@]}" "$site/js/"
cp "${styles[@]}" "$site/css/"
cp dist/index.html dist/favicon.ico "$site/"

echo "Copied the new build to $site. Review, commit and push it there to publish."
