"""
Shared HTTP JSON request/response helpers and stateful/stateless ML handlers
for both local development (server.py) and Vercel Python serverless functions (api/*.py).
"""

import json
import threading
import uuid
from http.server import BaseHTTPRequestHandler

from ml_engine import (
    SAMPLE_DATASET,
    parse_dataset_payload,
    predict_with_sklearn,
    run_sklearn_pipeline,
)

_MODEL_LOCK = threading.Lock()
_MODEL_STORE = {}
_MAX_MODELS = 20


def store_model(fitted_state):
    model_id = uuid.uuid4().hex
    with _MODEL_LOCK:
        if len(_MODEL_STORE) >= _MAX_MODELS:
            oldest_key = next(iter(_MODEL_STORE))
            del _MODEL_STORE[oldest_key]
        _MODEL_STORE[model_id] = fitted_state
    return model_id


def get_model(model_id):
    if not model_id:
        return None
    with _MODEL_LOCK:
        return _MODEL_STORE.get(model_id)


def handle_health():
    return 200, {"status": "ok", "engine": "scikit-learn"}


def handle_sample():
    return 200, {
        "headers": ["prompt", "pattern_hint"],
        "records": SAMPLE_DATASET,
        "defaultColumn": "prompt",
    }


def handle_parse(data):
    file_name = data.get("fileName", "dataset.csv")
    content = data.get("content", "")
    return 200, parse_dataset_payload(file_name, content)


def handle_cluster(data):
    prompts = data.get("prompts", [])
    k = data.get("k", 4)
    max_features = data.get("maxFeatures", 250)
    seed = data.get("seed", 1337)

    result, fitted_state = run_sklearn_pipeline(
        prompts, k=k, max_features=max_features, seed=seed
    )
    result["modelId"] = store_model(fitted_state)
    return 200, result


def handle_predict(data):
    model_id = data.get("modelId")
    text = data.get("text", "")
    fitted_state = get_model(model_id)

    # Stateless fallback for serverless environments (e.g., Vercel cold starts)
    if not fitted_state:
        prompts = data.get("prompts")
        if prompts and len(prompts) >= 2:
            k = data.get("k", 4)
            max_features = data.get("maxFeatures", 250)
            seed = data.get("seed", 1337)
            _, fitted_state = run_sklearn_pipeline(
                prompts, k=k, max_features=max_features, seed=seed
            )
            store_model(fitted_state)
        else:
            return 404, {"error": "Model session not found; please re-run clustering."}

    prediction = predict_with_sklearn(text, fitted_state)
    return 200, {"prediction": prediction}


class JsonHandlerBase(BaseHTTPRequestHandler):
    def send_json(self, status_code, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
        self.wfile.write(body)

    def read_json_body(self):
        length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(length) if length > 0 else b"{}"
        return json.loads(raw.decode("utf-8"))

    def run_json_action(self, fn):
        try:
            status_code, payload = fn()
            self.send_json(status_code, payload)
        except ValueError as exc:
            self.send_json(400, {"error": str(exc)})
        except Exception as exc:
            self.send_json(500, {"error": f"Internal server error: {exc}"})

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
