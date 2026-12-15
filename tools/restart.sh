#!/usr/bin/env bash
# ——— tools/restart.sh ———
# Restart the :8123 dev server.
#
# Content edits never need this: serve.py reads from disk on every request
# and sends Cache-Control: no-store, so a browser refresh always shows the
# current build. Run this only when serve.py itself changed or the server
# has died.
set -u
cd "$(dirname "$0")/.."

PY="$(command -v python3 || true)"
if [ -z "$PY" ]; then
  # no python3 on PATH (plain NixOS): fall back to the store binary
  PY="$(ls -d /nix/store/*python3-3*/bin/python3.* 2>/dev/null | head -1)"
fi
if [ -z "$PY" ]; then
  echo "no python3 found on PATH or in /nix/store" >&2
  exit 1
fi

# kill whatever is serving :8123 (match the script path, not the port)
for pid in $(pgrep -f 'tools/serve\.py' || true); do
  kill "$pid" 2>/dev/null || true
done
sleep 0.5

# detached: survives the shell that launched it
setsid nohup "$PY" tools/serve.py >> "${TMPDIR:-/tmp}/justdew-serve.log" 2>&1 < /dev/null &
sleep 0.7

if curl -s --max-time 3 -o /dev/null http://localhost:8123/; then
  echo "server up on :8123 (pid $(pgrep -f 'tools/serve\.py' | head -1))"
else
  echo "server failed to start — check the log under /tmp" >&2
  exit 1
fi
