#!/usr/bin/env python3
"""Fill every data-ascii slot in index.html from assets/ascii/*.txt.

The .txt files (produced by tools/gen-ascii.sh) are the source of truth;
this script rewrites the marked elements in index.html so the page shows
the generated art without JavaScript. Idempotent — safe to re-run.
"""
import pathlib
import re
import sys

root = pathlib.Path(__file__).resolve().parent.parent
html_path = root / "index.html"
html = html_path.read_text(encoding="utf-8")

pattern = re.compile(
    r'(<(pre|div)\b[^>]*?data-ascii="([^"]+)"[^>]*?>).*?(</\2>)',
    re.DOTALL,
)

filled = 0
missing = []


def fill(match: re.Match) -> str:
    global filled
    open_tag, path, _ = match.group(1), match.group(3), match.group(4)
    src = root / path
    if not src.exists():
        missing.append(path)
        return match.group(0)
    content = src.read_text(encoding="utf-8").strip("\n")
    filled += 1
    return f"{open_tag}{content}{match.group(4)}"


html = pattern.sub(fill, html)
html_path.write_text(html, encoding="utf-8")

# Anything carrying data-ascii on an element the pattern cannot reach would
# be skipped in silence, so name it instead.
skipped = sorted({
    m.group(1) for m in re.finditer(r'<([a-zA-Z][\w-]*)\b[^>]*?\bdata-ascii="[^"]+"', html)
    if m.group(1) not in ("pre", "div")
})

print(f"inline-ascii: filled {filled} slot(s)")
if skipped:
    print("skipped (only pre/div are filled):", ", ".join(skipped), file=sys.stderr)
    sys.exit(1)
if missing:
    print("missing:", ", ".join(missing), file=sys.stderr)
    sys.exit(1)
