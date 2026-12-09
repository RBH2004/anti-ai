const API_BASE = import.meta.env.VITE_API_URL || '';

async function requestJson(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload.error || `Request failed with status ${res.status}`);
  }
  return payload;
}

export async function fetchSampleDataset() {
  return requestJson('/api/sample');
}

export async function parseDatasetWithPython(file) {
  const content = await file.text();
  return requestJson('/api/parse', {
    method: 'POST',
    body: JSON.stringify({ fileName: file.name || 'dataset.csv', content }),
  });
}

export async function runSklearnClustering({ prompts, k, maxFeatures, seed, signal }) {
  return requestJson('/api/cluster', {
    method: 'POST',
    signal,
    body: JSON.stringify({ prompts, k, maxFeatures, seed }),
  });
}

export async function predictPromptWithSklearn({
  modelId,
  text,
  prompts,
  k,
  maxFeatures,
  seed,
  signal,
}) {
  return requestJson('/api/predict', {
    method: 'POST',
    signal,
    body: JSON.stringify({ modelId, text, prompts, k, maxFeatures, seed }),
  });
}
