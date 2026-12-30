"""Vorschau-Server: wie python3 -m http.server, aber der Browser fragt bei jeder Datei nach, ob es eine neuere gibt.
Sonst mischt er nach Änderungen alte Seiten aus dem Zwischenspeicher mit neuen Stildateien."""
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer


class Vorschau(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


ThreadingHTTPServer(("", int(sys.argv[1]) if len(sys.argv) > 1 else 8123), Vorschau).serve_forever()
