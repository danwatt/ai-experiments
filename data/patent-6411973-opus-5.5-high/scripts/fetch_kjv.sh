#!/usr/bin/env sh
# King James Version, verse per line, from eBible.org (public domain).
set -eu
cd "$(dirname "$0")/.."
mkdir -p raw/kjv
curl -sSL -o raw/kjv/eng-kjv2006_vpl.zip https://ebible.org/Scriptures/eng-kjv2006_vpl.zip
unzip -o -q raw/kjv/eng-kjv2006_vpl.zip -d raw/kjv/vpl
wc -l raw/kjv/vpl/eng-kjv2006_vpl.txt
