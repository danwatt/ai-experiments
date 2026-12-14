#!/usr/bin/env bash
# Add the GoatCounter tag to every .html page under <dir> (the assembled Pages site).
# Inserted before the last </body>, or appended when a page has none.
# Pages that already load GoatCounter are left alone. Run after render-md.sh.
#
# Usage: scripts/goatcounter.sh <dir>
set -euo pipefail

root=${1:?usage: scripts/goatcounter.sh <dir>}
export GC_TAG='<script data-goatcounter="https://danwatt.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>'

find "$root" -name node_modules -prune -o -name '*.html' -type f -print0 |
  xargs -0 perl -0777 -i -pe '
    next if /data-goatcounter/;
    s{(.*)(</body>)}{$1$ENV{GC_TAG}\n$2}is or $_ .= "\n$ENV{GC_TAG}\n";
  '

echo "goatcounter: $(grep -rl --include='*.html' 'data-goatcounter' "$root" | wc -l | tr -d ' ') pages tagged"
