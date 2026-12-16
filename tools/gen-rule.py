#!/usr/bin/env python3
"""Draw the box-drawing rule band that introduces a section.

Same rule as everything else on the site: no hand-typed art. One line
of ─ with a ┤ label ├ window in the middle — generated here so the
whole page stays reproducible from tools/gen-ascii.sh.
"""
from pathlib import Path

LABEL = "justdew.me"
PAD = 16  # dashes on each side of the ┤ label ├ window

rule = "─" * PAD + f"┤ {LABEL} ├" + "─" * PAD

root = Path(__file__).resolve().parent.parent
out = root / "assets" / "ascii" / "rule.txt"
out.write_text(rule + "\n", encoding="utf-8")

print(f"rule: {len(rule)} cols -> {out.relative_to(root)}")
