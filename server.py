"""
Lightweight Python stdlib HTTP server exposing the scikit-learn ML pipeline locally.
Run with: python server.py
"""

import os
from http.server import ThreadingHTTPServer

from api_common import (
    JsonHandlerBase,
    handle_cluster,
    handle_health,
    handle_parse,
    handle_predict,
    handle_sample,
)

PORT = int(os.environ.get("ML_PORT", "8000"))


class MLRequestHandler(JsonHandlerBase):
    def do_GET(self):
        if self.path == "/api/health":
            self.run_json_action(handle_health)
            return

        if self.path == "/api/sample":
            self.run_json_action(handle_sample)
            return

        self.send_json(404, {"error": f"Unknown endpoint: {self.path}"})

    def do_POST(self):
        if self.path == "/api/parse":
            self.run_json_action(lambda: handle_parse(self.read_json_body()))
            return

        if self.path == "/api/cluster":
            self.run_json_action(lambda: handle_cluster(self.read_json_body()))
            return

        if self.path == "/api/predict":
            self.run_json_action(lambda: handle_predict(self.read_json_body()))
            return

        self.send_json(404, {"error": f"Unknown endpoint: {self.path}"})

    def log_message(self, format, *args):
        print(f"[sklearn-api] {self.address_string()} - {format % args}")


def main():
    server = ThreadingHTTPServer(("127.0.0.1", PORT), MLRequestHandler)
    print(f"scikit-learn API server listening on http://127.0.0.1:{PORT}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down scikit-learn API server.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
