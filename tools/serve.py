#!/usr/bin/env python3
"""Dev server for justdew.me on :8123.

Plain http.server sends no Cache-Control, so browsers heuristically cache
and show stale bytes after edits. This wrapper adds `no-store` so every
load revalidates against disk — edit, refresh, see it.
"""
import functools
import http.server


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


if __name__ == "__main__":
    handler = functools.partial(NoCacheHandler, directory=".")
    http.server.ThreadingHTTPServer(("0.0.0.0", 8123), handler).serve_forever()