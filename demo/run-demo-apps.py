#!/usr/bin/env python3
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread


ROOT = Path(__file__).resolve().parent
APPS = [
    ("SSO App One", 3011, ROOT / "sso-app-one"),
    ("SSO App Two", 3012, ROOT / "sso-app-two"),
]


class SpaHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_GET(self):
        path = self.translate_path(self.path)
        if not Path(path).exists():
            self.path = "/"
        super().do_GET()


def serve(name, port, directory):
    handler = partial(SpaHandler, directory=str(directory))
    server = ThreadingHTTPServer(("0.0.0.0", port), handler)
    print(f"{name}: http://localhost:{port}", flush=True)
    server.serve_forever()


def main():
    threads = []
    for app in APPS:
        thread = Thread(target=serve, args=app, daemon=True)
        thread.start()
        threads.append(thread)

    print("Press Ctrl+C to stop.", flush=True)
    for thread in threads:
        thread.join()


if __name__ == "__main__":
    main()
