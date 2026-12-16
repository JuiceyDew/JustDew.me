#!/usr/bin/env python3
"""Build the animated favicon from assets/nix-snowflake.svg.

The source logo is the official Nix mark: two gradient-filled paths and five
<use> rotations. We recolour it rather than redraw it, so the geometry stays
the real thing.

Two decisions worth knowing about:

  * A white mark on a transparent background disappears in a light browser
    theme, which is most of them. The favicon therefore carries a dark chip
    in the page's own --paper colour. Pass --no-chip for a transparent one.

  * Favicons can't be styled from the page, so the spin has to live inside the
    file as SMIL. It can't honour prefers-reduced-motion; nothing in an SVG
    favicon can.

Run: python3 tools/make-favicon.py [--no-chip] [--dur 12s]
"""
import argparse
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "assets" / "nix-snowflake.svg"
OUT = ROOT / "assets" / "favicon.svg"

INK = "#f4f2ee"      # --ink, the site's white
PAPER = "#11100e"    # --paper, the site's background
CHIP_RADIUS = 112    # of 501.56 units: a rounded square, not a circle

# Measured: the mark's ink is centred in the viewBox, so the viewBox centre is
# the correct axis. Rotating anything else walks the logo around the tab.
VB_W, VB_H = 501.56251, 501.56249
CX, CY = VB_W / 2, VB_H / 2


def mark() -> str:
    """The <g id="layer3"> group, recoloured white, without Inkscape's crud."""
    src = SOURCE.read_text(encoding="utf-8")
    # Inkscape spreads attributes over one line each, so match across newlines
    m = re.search(r'<g[^>]*inkscape:groupmode="layer"[^>]*>', src, re.S)
    if not m:
        sys.exit("could not find the logo layer in " + str(SOURCE))
    body = src[m.start():]
    # keep everything up to </svg>, then drop the trailing </svg>
    body = body[: body.index("</svg>")].strip()
    # that leaves the layer group and its inner group open; the file closes
    # both, so keep exactly the closes that follow the last <use>
    body = body[: body.rindex("</g>") + len("</g>")]

    # gradients -> flat white
    body = re.sub(r"fill:url\(#linearGradient\d+\)", f"fill:{INK}", body)
    if "url(#" in body:
        sys.exit("a gradient reference survived; the recolour is incomplete")

    # Inkscape/sodipodi attributes are inert but noisy; strip them and the
    # namespaces they need. Keep id="": the <use> elements reference the two
    # path ids, and dropping them silently deletes five of the seven shapes.
    body = re.sub(r'\s+(inkscape|sodipodi):[a-zA-Z-]+="[^"]*"', "", body)
    # tidy the whitespace Inkscape's line-per-attribute style leaves behind
    body = re.sub(r"\n\s+", " ", body)
    body = re.sub(r" +", " ", body).strip()
    return body


def build(chip: bool, dur: str) -> str:
    inner = mark()
    bg = (
        f'<rect width="{VB_W}" height="{VB_H}" rx="{CHIP_RADIUS}" fill="{PAPER}"/>'
        if chip
        else ""
    )
    # Rotating group: outer translate puts the origin at the centre, the
    # animated <g> spins about it, inner translate puts the art back. The
    # animated group carries no transform attribute of its own, because
    # animateTransform replaces it rather than composing with it.
    return f"""<svg xmlns="http://www.w3.org/2000/svg"
     xmlns:xlink="http://www.w3.org/1999/xlink"
     width="64" height="64" viewBox="0 0 {VB_W} {VB_H}">
  {bg}
  <g transform="translate({CX},{CY})">
    <g>
      <animateTransform attributeName="transform" type="rotate"
        from="0" to="360" dur="{dur}" repeatCount="indefinite"/>
      <g transform="translate({-CX},{-CY})">
        {inner}
      </g>
    </g>
  </g>
</svg>
"""


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--no-chip", action="store_true",
                    help="transparent background (invisible on light tab bars)")
    ap.add_argument("--dur", default="8s", help="one clockwise revolution")
    a = ap.parse_args()
    OUT.write_text(build(not a.no_chip, a.dur), encoding="utf-8")
    print(f"favicon: {OUT.relative_to(ROOT)}  chip={not a.no_chip}  rev={a.dur}")


if __name__ == "__main__":
    main()