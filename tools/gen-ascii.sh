#!/usr/bin/env bash
# ————————————————————————————————————————————————
# gen-ascii.sh — regenerate every piece of ASCII art on justdew.me.
#
# Every data-ascii slot in index.html is filled verbatim from
# assets/ascii/ by tools/inline-ascii.py, and every data-copy /
# data-copy-attr / data-copy-marquee slot from content.txt by
# tools/inline-content.py. Regenerate → re-inline →
# done. Edit content.txt for copy, plant.js for the sprout.
#
# Generators (all via nix, pinned to nixpkgs):
#   figlet      — text -> big ASCII (footer wordmark)
#   jp2a        — image -> ASCII      (divider band)
#   magick      — builds the divider source image
#   node        — grows the finished plant frame (tools/write-plant.mjs)
#   python      — hero banner slicer (tools/slice-hero.py) and the
#                 box-drawing rule band (tools/gen-rule.py)
#
# Hand-cut and shipped verbatim (nothing redrawn):
#   tools/hero-banner.txt — the "Larp The World" mark; slice-hero.py only
#     cuts it at the word gaps and re-stacks the last word onto tier two.
#   plant.js              — the about-section sprout, hand-cut stamps grown
#                           frame by frame; write-plant.mjs writes its last
#                           frame to assets/ascii/plant.txt for no-JS readers.
#
# jp2a note: keep the default --chars palette. It special-cases fully
# transparent pixels to spaces, which is what lets the divider band fade
# out at the edges. A custom ramp maps transparency to the darkest glyph
# and floods the whole plate.
#
# Divider styling inspired by asciiart.eu's ASCII dividers/patterns
# (http://asciiart.eu/) — reproduced here from a generated gradient
# band, per their "respect the ASCII artists" spirit.
# ————————————————————————————————————————————————
set -euo pipefail

cd "$(dirname "$0")/.."

OUT="assets/ascii"
TMP="$OUT/tmp"
mkdir -p "$OUT" "$TMP"

# Trim trailing whitespace per line (keeps all meaningful leading spaces).
tidy() { sed 's/[[:space:]]*$//'; }

echo "▸ plant: grow the finished frame (plant.js)"
nix run nixpkgs#nodejs -- tools/write-plant.mjs

echo "▸ divider: radial-gradient band -> ASCII (width 56)"
nix run nixpkgs#imagemagick -- -size 480x480 radial-gradient:white-black \
  -crop 480x12+0+233 +repage "$TMP/band.png" 2>/dev/null
nix run nixpkgs#jp2a -- --width=56 "$TMP/band.png" 2>/dev/null | tidy > "$OUT/divider.txt"

echo "▸ hero mark: slice tools/hero-banner.txt at the word gaps -> two tiers"
nix run nixpkgs#python3 -- "$(dirname "$0")/slice-hero.py"

echo "▸ footer wordmark: figlet slant"
nix run nixpkgs#figlet -- -f slant "justdew.me" 2>/dev/null | tidy > "$OUT/footer-wordmark.txt"

echo "▸ rule band: box-drawing"
nix run nixpkgs#python3 -- "$(dirname "$0")/gen-rule.py"

rm -f "$TMP/band.png"

echo "▸ inlining ASCII + content.txt into index.html"
nix run nixpkgs#python3 -- "$(dirname "$0")/inline-ascii.py"
nix run nixpkgs#python3 -- "$(dirname "$0")/inline-content.py"

echo ""
echo "done. files written:"
wc -l "$OUT"/*.txt