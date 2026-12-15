#!/usr/bin/env bash
# ————————————————————————————————————————————————
# make-og.sh — render the 1200x630 link-preview card.
#
# Builds tools/og-card.html from the live copy (content.txt), hero mark,
# and palette, then screenshots it with headless Chromium to
# assets/og.png (1200x630). Re-run after editing content.txt.
# ————————————————————————————————————————————————
set -euo pipefail

cd "$(dirname "$0")/.."

nix run nixpkgs#python3 -- tools/make-og.py

PROFILE="$(mktemp -d)"
trap 'rm -rf "$PROFILE"' EXIT
chromium --headless=new --no-sandbox --disable-gpu --disable-dev-shm-usage \
  --user-data-dir="$PROFILE" --hide-scrollbars \
  --force-device-scale-factor=1 --window-size=1200,630 \
  --virtual-time-budget=10000 \
  --screenshot=assets/og.png \
  "file://$(pwd)/tools/og-card.html" 2>/dev/null

SIZE="$(nix run nixpkgs#python3 -- -c 'import struct,sys; d=open(sys.argv[1],"rb").read(24); w,h=struct.unpack(">II",d[16:24]); print(f"{w}x{h}")' assets/og.png)"
echo "make-og: wrote assets/og.png ($SIZE)"
