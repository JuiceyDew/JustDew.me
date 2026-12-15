# ascii-skill (vendored)

`ascii.py` copied unmodified from
[rasabaq/ascii-skill](https://github.com/rasabaq/ascii-skill) (`skills/ascii-art`),
MIT license — see `LICENSE` next to this file.

Used by `tools/gen-ascii.sh` to turn the magick-rendered hero text image
into ASCII with a two-level ramp (`-c '# '`), which is what gives the hero
mark its solid, high-contrast letters.

Run it as:

    nix-shell -p python3 python3Packages.pillow --run \
      "python3 tools/ascii-skill/ascii.py IMAGE -w COLS -c '# ' --aspect 0.52 --bg black"

`--aspect 0.52` matches the hero's on-screen character cell
(IBM Plex Mono: 0.6em advance, 1.15 line-height), so the art keeps its
proportions when rendered in the page.