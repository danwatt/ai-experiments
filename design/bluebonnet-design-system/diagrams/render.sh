#!/bin/sh
# Render D2 diagrams in Bluebonnet's colors and fonts. Needs Docker and nothing else.
#
#   diagrams/render.sh flow.d2                               writes flow.svg, which follows the page's palette
#   diagrams/render.sh --palette crude --theme dark flow.d2  writes flow.crude-dark.svg, with the colors fixed
#
# Run it from any folder that holds the .d2 files (or a folder above them).
set -e
BB="$(cd "$(dirname "$0")/.." && pwd)"
docker build -q -t bluebonnet-d2 "$BB/diagrams" >/dev/null
exec docker run --rm --network none --user "$(id -u):$(id -g)" -v "$BB:/bluebonnet:ro" -v "$PWD:/work" bluebonnet-d2 "$@"
