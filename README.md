# Jailbreak Pattern Discovery Lab

A browser-based tool for exploring patterns in prompt datasets. It groups text with TF-IDF and K-Means++, visualizes the groups with a 2D PCA projection, and lets you test new text against the resulting clusters.

[Live demo](https://anti-ai-6qq2.vercel.app/)

The analysis runs in the browser; the app does not send dataset contents to an external AI service.

## Features

- Start with the included 60-row sample dataset or upload your own CSV, JSON, or JSONL file.
- Choose the text column and adjust the number of clusters and TF-IDF vocabulary size.
- Explore cluster keywords, representative prompts, an elbow chart, and a PCA scatter plot.
- Search and filter prompts, rename clusters, and classify new text against the current clusters.
- Use the interface in dark or light mode.

## Run locally

Requirements: Node.js 18 or later and npm.

```bash
npm ci
npm run dev
```

Open the local URL printed by Vite. To create and preview a production build:

```bash
npm run build
npm run preview
```

## Uploading data

CSV files should have a header row. The app selects a prompt column automatically when it finds a column named `prompt`, `text`, `goal`, or `query`; otherwise it selects the column with the longest average text. You can change the selected column in the sidebar.

JSON files may contain an array of objects, an array of strings, or an object containing an array such as `records`, `data`, `rows`, `prompts`, `items`, or `examples`. JSONL files should contain one JSON value per line.

For example:

```json
[
  { "prompt": "Example text one", "category": "A" },
  { "prompt": "Example text two", "category": "B" }
]
```

## Deploy to Vercel

Import the repository into Vercel and deploy. The project configuration builds the Vite app into `dist`. Vercel deploys the static frontend; the Python API files and their dependencies are excluded from the deployment. The frontend’s clustering, prediction, and file parsing work without those API functions.

## Optional Python API

The repository also contains a standalone Python API for local use. It is not required by the frontend or Vercel deployment.

```bash
pip install -r requirements.txt
python server.py
```

By default, the server listens on `http://127.0.0.1:8000` (override the port with `ML_PORT`). It provides `/api/health`, `/api/sample`, `/api/parse`, `/api/cluster`, and `/api/predict` endpoints.
