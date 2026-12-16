#!/usr/bin/env python3
"""Slice the hand-cut hero banner into the two-tier hero mark.

tools/hero-banner.txt is the source of truth: a hand-cut figlet-style
banner ("Larp The World") shipped verbatim. This slicer finds interior
column runs that are blank in *every* row (the word gaps), keeps every
word but the last on tier one — gaps between them intact — and puts the
last word on tier two, one blank row apart. Output: the hero-text slot
that inline-ascii.py fills into index.html.

Row count in = row count out per tier; nothing is redrawn, only cut and
restacked, so the mark is pixel-identical to the paste.
"""
import pathlib

root = pathlib.Path(__file__).resolve().parent.parent
src = root / "tools" / "hero-banner.txt"
out = root / "assets" / "ascii" / "hero-text.txt"

lines = [ln.rstrip() for ln in src.read_text(encoding="utf-8").splitlines()]
while lines and lines[-1] == "":  # drop paste-artifact blank rows
    lines.pop()
rows = len(lines)
width = max((len(ln) for ln in lines), default=0)
grid = [ln.ljust(width) for ln in lines]  # equal-width rows make column slicing safe


def solid(c: int) -> bool:
    """True if any row has ink at column c."""
    return any(grid[r][c] != " " for r in range(rows))


first = next((c for c in range(width) if solid(c)), 0)
last = next((c for c in range(width - 1, -1, -1) if solid(c)), width - 1)

# interior blank column runs, [start, end) — the word gaps
gaps = []
c = first
while c <= last:
    if not solid(c):
        start = c
        while c <= last and not solid(c):
            c += 1
        gaps.append((start, c))
    c += 1

if gaps:
    g0, g1 = gaps[-1]  # cut at the final gap: tier two = last word
    tier_one = [ln[:g0] for ln in grid]
    tier_two = [ln[g1:] for ln in grid]
else:  # no gaps: nothing to stack, ship the banner as-is
    tier_one, tier_two = grid, []

out.parent.mkdir(parents=True, exist_ok=True)
block = [ln.rstrip() for ln in tier_one]
if tier_two:
    # tier two is a narrower slice of the same banner: centre it on tier
    # one's ink so the two tiers stack as one lockup instead of drifting
    t2 = [ln.rstrip() for ln in tier_two]
    f1 = min(next((i for i, ch in enumerate(ln) if ch != " "), len(ln)) for ln in block)
    l1 = max(next((i for i in range(len(ln) - 1, -1, -1) if ln[i] != " "), 0) for ln in block)
    f2 = min(next((i for i, ch in enumerate(ln) if ch != " "), len(ln)) for ln in t2)
    l2 = max(next((i for i in range(len(ln) - 1, -1, -1) if ln[i] != " "), 0) for ln in t2)
    # centre tier two on tier one's ink, then nudge it left (design tweak)
    NUDGE = -12
    shift = ((f1 + l1) - (f2 + l2)) // 2 + NUDGE
    if shift > 0:
        t2 = [" " * shift + ln for ln in t2]
    elif shift < 0:
        # WORLD hangs left of tier one's edge. Pad tier one SYMMETRICALLY:
        # the block is centred by its own width, so equal padding on both
        # sides keeps tier one's page position while WORLD moves left.
        pad = -shift
        block = [" " * pad + ln + " " * pad for ln in block]
    block += [""] + t2
out.write_text("\n".join(block) + "\n", encoding="utf-8")

print(f"banner: {rows} rows x {width} cols, gaps at {gaps}")
print(f"wrote {out.relative_to(root)}: {len(block)} rows x {max(len(ln) for ln in block)} cols")