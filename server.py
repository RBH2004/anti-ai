"""
Lightweight Python stdlib HTTP server exposing the scikit-learn ML pipeline.
Run with: python server.py
"""

import json
import os
import threading
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from ml_engine import (
    SAMPLE_DATASET,
    parse_dataset_payload,
    predict_with_sklearn,
    run_sklearn_pipeline,
)

PORT = int(os.environ.get("ML_PORT", "8000"))

# In-memory cache of fitted scikit-learn models keyed by modelId
_MODEL_LOCK = threading.Lock()
_MODEL_STORE = {}
_MAX_MODELS = 20


def _store_model(fitted_state):
    model_id = uuid.uuid4().hex
    with _MODEL_LOCK:
        if len(_MODEL_STORE) >= _MAX_MODELS:
            oldest_key = next(iter(_MODEL_STORE))
            del _MODEL_STORE[oldest_key]
        _MODEL_STORE[model_id] = fitted_state
    return model_id


def _get_model(model_id):
    with _MODEL_LOCK:
        return _MODEL_STORE.get(model_id)


class MLRequestHandler(BaseHTTPRequestHandler):
    def _send_json(self, status_code, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
        self.wfile.write(body)

    def _read_json_body(self):
        length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(length) if length > 0 else b"{}"
        return json.loads(raw.decode("utf-8"))

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_GET(self):
        if self.path == "/api/health":
            self._send_json(200, {"status": "ok", "engine": "scikit-learn"})
            return

        if self.path == "/api/sample":
            self._send_json(
                200,
                {
                    "headers": ["prompt", "pattern_hint"],
                    "records": SAMPLE_DATASET,
                    "defaultColumn": "prompt",
                },
            )
            return

        self._send_json(404, {"error": f"Unknown endpoint: {self.path}"})

    def do_POST(self):
        try:
            data = self._read_json_body()

            if self.path == "/api/parse":
                file_name = data.get("fileName", "dataset.csv")
                content = data.get("content", "")
                parsed = parse_dataset_payload(file_name, content)
                self._send_json(200, parsed)
                return

            if self.path == "/api/cluster":
                prompts = data.get("prompts", [])
                k = data.get("k", 4)
                max_features = data.get("maxFeatures", 250)
                seed = data.get("seed", 1337)

                result, fitted_state = run_sklearn_pipeline(
                    prompts, k=k, max_features=max_features, seed=seed
                )
                model_id = _store_model(fitted_state)
                result["modelId"] = model_id
                self._send_json(200, result)
                return

            if self.path == "/api/predict":
                model_id = data.get("modelId")
                text = data.get("text", "")
                fitted_state = _get_model(model_id)
                if not fitted_state:
                    self._send_json(
                        404, {"error": "Model session expired; re-running clustering."}
                    )
                    return
                prediction = predict_with_sklearn(text, fitted_state)
                self._send_json(200, {"prediction": prediction})
                return

            self._send_json(404, {"error": f"Unknown endpoint: {self.path}"})
        except ValueError as exc:
            self._send_json(400, {"error": str(exc)})
        except Exception as exc:
            self._send_json(500, {"error": f"Internal server error: {exc}"})

    def log_message(self, format, *args):
        # Keep stdout clean while still logging requests concisely
        print(f"[sklearn-api] {self.address_string()} - {format % args}")


def main():
    server = ThreadingHTTPServer(("127.0.0.1", PORT), MLRequestHandler)
    print(f"scikit-learn API server listening on http://127.0.0.1:{PORT}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down scikit-learn API server.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
