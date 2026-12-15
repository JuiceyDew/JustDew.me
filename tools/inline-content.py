#!/usr/bin/env python3
"""Fill every data-copy slot in index.html from content.txt.

content.txt (repo root) is the source of truth for editable copy.
Three slot kinds, all idempotent — safe to re-run:

  data-copy="key"              -> element textContent
  data-copy-attr="key|attr"    -> attribute value (href, content, alt, ...)
  data-copy-marquee="key"      -> marquee track cells, the value duplicated
                                  into two identical halves so the -50%
                                  translateX loop stays seamless.
"""
import html as html_mod
import math
import pathlib
import re
import sys

root = pathlib.Path(__file__).resolve().parent.parent
html_path = root / "index.html"
content_path = root / "content.txt"

# — parse content.txt: "key = value", '#' comments —
values: dict[str, str] = {}
for lineno, raw in enumerate(content_path.read_text(encoding="utf-8").splitlines(), 1):
    line = raw.strip()
    if not line or line.startswith("#"):
        continue
    if "=" not in line:
        sys.exit(f"content.txt:{lineno}: expected 'key = value', got: {line}")
    key, _, value = line.partition("=")
    key, value = key.strip(), value.strip()
    if not key or not value:
        sys.exit(f"content.txt:{lineno}: empty key or value")
    if key in values:
        sys.exit(f"content.txt:{lineno}: duplicate key '{key}'")
    values[key] = value

html = html_path.read_text(encoding="utf-8")
used: set[str] = set()
missing: list[str] = []


def lookup(key: str, where: str) -> str | None:
    if key not in values:
        missing.append(f"{key} ({where})")
        return None
    used.add(key)
    return values[key]


# — data-copy: replace element text —
pattern_text = re.compile(
    r'(<([a-zA-Z][\w-]*)\b[^>]*?\bdata-copy="([^"]+)"[^>]*>).*?(</\2>)',
    re.DOTALL,
)


def fill_text(match: re.Match) -> str:
    open_tag, key, _ = match.group(1), match.group(3), match.group(4)
    value = lookup(key, "data-copy")
    if value is None:
        return match.group(0)
    return f"{open_tag}{value}{match.group(4)}"


html = pattern_text.sub(fill_text, html)

# — data-copy-attr: replace one attribute inside the open tag —
pattern_attr = re.compile(r'<[^>]*?\bdata-copy-attr="([^"]+)"[^>]*?>')


def fill_attr(match: re.Match) -> str:
    tag = match.group(0)
    spec = re.search(r'\bdata-copy-attr="([^"]+)"', tag).group(1)
    key, _, attr = spec.partition("|")
    if not attr:
        sys.exit(f"data-copy-attr slot '{spec}': missing |attr")
    value = lookup(key, f"data-copy-attr:{attr}")
    if value is None:
        return tag
    escaped = html_mod.escape(value, quote=True)
    return re.sub(rf'\b{re.escape(attr)}="[^"]*"', f'{attr}="{escaped}"', tag, count=1)


html = pattern_attr.sub(fill_attr, html)

# — data-copy-marquee: rebuild the track with two identical halves —
# Cell width: 12px mono (~7.2px/char) + 61px padding/border. Each half
# must cover the widest viewport (1920px) so the -50% loop never gaps.
pattern_mq = re.compile(
    r'(<([a-zA-Z][\w-]*)\b[^>]*?\bdata-copy-marquee="([^"]+)"[^>]*>).*?(</\2>)',
    re.DOTALL,
)


def fill_marquee(match: re.Match) -> str:
    open_tag, key, _ = match.group(1), match.group(3), match.group(4)
    half = lookup(key, "data-copy-marquee")
    if half is None:
        return match.group(0)
    cell_w = len(html_mod.escape(half)) * 7.2 + 61
    per_half = max(2, math.ceil(1920 / cell_w))
    cells = f'<span class="mq-cell">{html_mod.escape(half)}</span>' * (per_half * 2)
    return f"{open_tag}{cells}{match.group(4)}"


html = pattern_mq.sub(fill_marquee, html)

html_path.write_text(html, encoding="utf-8")

unused = sorted(set(values) - used)
print(f"inline-content: {len(values)} key(s) from content.txt")
if missing:
    print("missing from content.txt:", ", ".join(missing), file=sys.stderr)
    sys.exit(1)
if unused:
    print("note: unused keys (no slot uses them):", ", ".join(unused), file=sys.stderr)
