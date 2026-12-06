"""Serve one local interview and store explicitly shared answers."""
import argparse
import json
import os
import secrets
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path


def serve(page, directory):
    directory.mkdir(parents=True, exist_ok=True)
    token = secrets.token_urlsafe(24)
    answer_file = directory / f"{page.stem}-{token[:8]}-answers.txt"
    html = page.read_bytes()

    class Interview(BaseHTTPRequestHandler):
        def log_message(self, *_):
            pass

        def do_GET(self):
            if self.headers.get("Host") != host or self.path != f"/{token}/":
                self.send_error(404)
                return
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Referrer-Policy", "no-referrer")
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Frame-Options", "DENY")
            self.end_headers()
            self.wfile.write(html.replace(b'<button id="save">', b'<button id="share">Share answers with Codex</button> <button id="save">', 1))

        def do_POST(self):
            if (self.path != f"/{token}/answers" or self.headers.get("Host") != host
                    or self.headers.get("Origin") != f"http://{host}"):
                self.send_error(403)
                return
            try:
                size = int(self.headers.get("Content-Length", "0"))
                if not 0 < size <= 1024 * 1024:
                    raise ValueError()
                answer = json.loads(self.rfile.read(size))["brief"]
                if not isinstance(answer, str) or not answer.strip():
                    raise ValueError()
            except (ValueError, KeyError, TypeError):
                self.send_error(400)
                return
            tmp = answer_file.with_suffix(".tmp")
            tmp.write_text(answer + "\n", encoding="utf-8")
            os.replace(tmp, answer_file)
            self.send_response(204)
            self.end_headers()

    with HTTPServer(("127.0.0.1", 0), Interview) as server:
        host = f"127.0.0.1:{server.server_port}"
        print(f"http://{host}/{token}/", flush=True)
        print(f"Shared answers: {answer_file.resolve()}", flush=True)
        server.serve_forever()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("page", type=Path)
    parser.add_argument("directory", type=Path)
    args = parser.parse_args()
    serve(args.page, args.directory)
