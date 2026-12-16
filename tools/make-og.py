#!/usr/bin/env python3
"""Build tools/og-card.html — the 1200x630 link-preview card.

Pulls the live copy from content.txt, the hero mark from
assets/ascii/hero-text.txt, and the palette from styles.css, so the card
never drifts from the site. tools/make-og.sh screenshots it to
assets/og.png.
"""
import html as html_mod
import pathlib
import re

root = pathlib.Path(__file__).resolve().parent.parent


def read_copy():
    values = {}
    for line in (root / "content.txt").read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, _, value = line.partition("=")
        values[key.strip()] = value.strip()
    return values


def palette_var(name, fallback):
    css = (root / "styles.css").read_text(encoding="utf-8")
    m = re.search(rf"--{name}:\s*(#[0-9a-fA-F]{{3,8}})", css)
    return m.group(1) if m else fallback


copy = read_copy()
paper = palette_var("paper", "#11100e")
ink = palette_var("ink", "#f4f2ee")
muted = palette_var("muted", "#a9a49d")
accent = palette_var("accent", "#6c96e0")

mark = (root / "assets/ascii/hero-text.txt").read_text(encoding="utf-8").strip("\n")
title = html_mod.escape(copy.get("meta.title", "justdew.me"))
description = html_mod.escape(copy.get("meta.description", ""))

card = f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@200;300;400&display=swap" rel="stylesheet" />
  <style>
    * {{ margin: 0; padding: 0; box-sizing: border-box; }}
    html, body {{ width: 1200px; height: 630px; overflow: hidden; }}
    body {{
      background: {paper};
      color: {ink};
      font-family: "IBM Plex Sans", sans-serif;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 34px;
      padding: 48px 60px;
      position: relative;
    }}
    .corner {{
      position: absolute;
      top: 34px;
      left: 60px;
      font-family: "IBM Plex Mono", monospace;
      font-size: 15px;
      letter-spacing: 0.08em;
      color: {muted};
    }}
    .corner .flake {{ color: {accent}; }}
    .mark {{
      font-family: "IBM Plex Mono", monospace;
      font-size: 17px;
      line-height: 1.12;
      color: {ink};
      white-space: pre;
    }}
    h1 {{
      font-weight: 300;
      font-size: 34px;
      letter-spacing: -0.02em;
      text-align: center;
    }}
    .desc {{
      color: {muted};
      font-size: 17px;
      line-height: 1.5;
      text-align: center;
      max-width: 860px;
    }}
    .foot {{
      position: absolute;
      bottom: 34px;
      left: 60px;
      right: 60px;
      display: flex;
      justify-content: space-between;
      font-family: "IBM Plex Mono", monospace;
      font-size: 14px;
      color: {accent};
      letter-spacing: 0.06em;
    }}
  </style>
</head>
<body>
  <div class="corner">&#10052; justdew.me</div>
  <pre class="mark">{html_mod.escape(mark)}</pre>
  <h1>{title}</h1>
  <p class="desc">{html_mod.escape(description)}</p>
  <div class="foot"><span>@jus.tdewit</span><span>justdew.me</span></div>
</body>
</html>
"""

out = root / "tools/og-card.html"
out.write_text(card, encoding="utf-8")
print(f"make-og: wrote {out.relative_to(root)}")
