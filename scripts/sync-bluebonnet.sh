#!/usr/bin/env bash
# Refresh this repo's copy of Bluebonnet's dist/ folder, which the demos link by relative path.
# Bluebonnet lives in https://github.com/danwatt/bluebonnet-design-system; don't edit the copy.
#
# Usage: scripts/sync-bluebonnet.sh            copy what is on GitHub
#        scripts/sync-bluebonnet.sh <folder>   copy a local checkout, to try a change before pushing it
set -euo pipefail

dest="$(cd "$(dirname "$0")/.." && pwd)/design/bluebonnet-design-system/dist"
src=${1:-}
if [ -z "$src" ]; then
  tmp=$(mktemp -d)
  trap 'rm -rf "$tmp"' EXIT
  git clone -q --depth 1 https://github.com/danwatt/bluebonnet-design-system.git "$tmp/bluebonnet"
  src="$tmp/bluebonnet"
fi
[ -f "$src/tokens.json" ] && [ -d "$src/dist/1.2" ] || { echo "not a Bluebonnet checkout: $src" >&2; exit 1; }

rsync -a --delete --exclude='.DS_Store' "$src/dist/" "$dest/"
release=$(sed -n 's/.*"release": "\([^"]*\)".*/\1/p' "$src/tokens.json" | head -1)
echo "Bluebonnet $release copied to ${dest#"$PWD"/}"
