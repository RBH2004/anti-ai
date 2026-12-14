import React, { useRef, useState } from 'react';
import {
  Database,
  Upload,
  Sliders,
  Play,
  Sparkles,
  FileSpreadsheet,
  AlertCircle,
  CheckCircle2,
  Sun,
  Moon,
  ShieldAlert,
} from 'lucide-react';

export default function Sidebar({
  datasetMode,
  onSelectSample,
  onUploadFile,
  fileName,
  headers,
  selectedColumn,
  onChangeColumn,
  uploadError,
  k,
  onChangeK,
  suggestedK,
  maxFeatures,
  onChangeMaxFeatures,
  onRerunClustering,
  promptCount,
  executionTimeMs,
  darkMode,
  onToggleDarkMode,
}) {
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      onUploadFile(file);
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadFile(file);
    }
    e.target.value = '';
  };

  return (
    <aside className="w-full lg:w-84 shrink-0 border-r flex flex-col bg-[var(--color-bg-secondary)] border-[var(--color-border-subtle)]">
      <div className="p-5 space-y-6 flex-1 overflow-y-auto scrollbar-thin">
        {/* Header / Brand */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[var(--color-brand-solid)] text-[var(--color-fg-inverse)] shadow-sm shadow-[var(--color-brand-solid)]/30">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight leading-snug text-[var(--color-fg-primary)]">
                Jailbreak Pattern
                <span className="block text-[var(--color-brand-solid)]">Discovery Lab</span>
              </h1>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleDarkMode}
            title={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
            className="btn-ghost p-2"
            aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        {/* Dataset Source Switcher */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <label className="label text-[var(--color-fg-tertiary)] uppercase tracking-widest">
              Dataset Source
            </label>
            <span className="badge badge-neutral text-[var(--color-fg-tertiary)]">
              {promptCount} rows
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-xl bg-[var(--color-bg-tertiary)] border border-[var(--color-border-subtle)]">
            <button
              type="button"
              onClick={onSelectSample}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                datasetMode === 'sample'
                  ? 'surface bg-[var(--color-brand-solid)] text-[var(--color-fg-inverse)] shadow-md'
                  : 'surface-interactive text-[var(--color-fg-secondary)]'
              }`}
            >
              <Database className="w-4 h-4" />
              Sample (60)
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                datasetMode === 'upload'
                  ? 'surface bg-[var(--color-brand-solid)] text-[var(--color-fg-inverse)] shadow-md'
                  : 'surface-interactive text-[var(--color-fg-secondary)]'
              }`}
            >
              <Upload className="w-4 h-4" />
              CSV / JSON
            </button>
          </div>

          {/* Drag & Drop Upload Box */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-all surface ${
              isDragging
                ? 'border-[var(--color-brand-solid)] bg-[var(--color-brand-subtle)]'
                : 'border-[var(--color-border-default)] hover:border-[var(--color-brand-solid)] hover:bg-[var(--color-bg-tertiary)]'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.json,.jsonl"
              onChange={handleFileSelect}
              className="hidden"
            />
            <FileSpreadsheet
              className={`w-6 h-6 mx-auto mb-2 transition-colors ${
                isDragging ? 'text-[var(--color-brand-solid)]' : 'text-[var(--color-brand-muted)]'
              }`}
            />
            <p className="text-xs font-medium text-[var(--color-fg-primary)]">
              Drop <span className="font-mono text-[var(--color-brand-solid)]">.csv</span> or{' '}
              <span className="font-mono text-[var(--color-brand-solid)]">.json</span> here
            </p>
            <p className="text-micro mt-1 text-[var(--color-fg-tertiary)]">
              or click to browse local file
            </p>
          </div>

          {datasetMode === 'upload' && fileName && (
            <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-xs font-medium border bg-[var(--color-success-subtle)] border-[var(--color-success-500)]/20 text-[var(--color-success-600)]">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span className="truncate">{fileName}</span>
            </div>
          )}

          {uploadError && (
            <div className="flex items-start gap-2 px-3 py-2.5 rounded-lg text-xs border bg-[var(--color-danger-subtle)] border-[var(--color-danger-500)]/20 text-[var(--color-danger-600)]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{uploadError}</span>
            </div>
          )}

          {/* Prompt Column Selector */}
          <div className="space-y-1.5">
            <label
              htmlFor="prompt-column-select"
              className="label text-[var(--color-fg-secondary)]"
            >
              Select Prompt Column
            </label>
            <select
              id="prompt-column-select"
              value={selectedColumn}
              onChange={(e) => onChangeColumn(e.target.value)}
              className="select bg-[var(--color-bg-elevated)] border-[var(--color-border-default)] text-[var(--color-fg-primary)] focus:border-[var(--color-brand-solid)] focus:ring-0 focus:shadow-[0_0_0_3px_var(--color-brand-subtle)]"
            >
              {headers.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>
          </div>
        </div>

        <hr className="divider-strong border-[var(--color-border-subtle)]" />

        {/* Hyperparameters */}
        <div className="space-y-6">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[var(--color-brand-solid)]" />
            <h2 className="label text-[var(--color-fg-tertiary)] uppercase tracking-widest">
              ML Hyperparameters
            </h2>
          </div>

          {/* K Clusters Slider */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label htmlFor="k-slider" className="text-body-sm font-medium text-[var(--color-fg-primary)]">
                Number of Clusters (<span className="font-mono text-[var(--color-brand-solid)]">k</span>)
              </label>
              <span className="badge badge-primary">
                k = {k}
              </span>
            </div>
            <input
              id="k-slider"
              type="range"
              min={2}
              max={8}
              step={1}
              value={k}
              onChange={(e) => onChangeK(Number(e.target.value))}
              className="w-full accent-[var(--color-brand-solid)] cursor-pointer"
              aria-label="Number of clusters"
            />
            <div className="flex items-center justify-between text-micro text-[var(--color-fg-muted)]">
              <span>2</span>
              {suggestedK && (
                <button
                  type="button"
                  onClick={() => onChangeK(suggestedK)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-micro font-medium transition-all cursor-pointer ${
                    k === suggestedK
                      ? 'surface bg-[var(--color-success-subtle)] text-[var(--color-success-600)] border border-[var(--color-success-500)]/30'
                      : 'surface-interactive text-[var(--color-fg-secondary)]'
                  }`}
                >
                  <Sparkles className="w-3 h-3" />
                  Elbow Optimal: k={suggestedK}
                </button>
              )}
              <span>8</span>
            </div>
          </div>

          {/* Max TF-IDF Vocabulary Size Slider */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label htmlFor="vocab-slider" className="text-body-sm font-medium text-[var(--color-fg-primary)]">
                Max TF-IDF Vocabulary
              </label>
              <span className="badge badge-primary">
                {maxFeatures}
              </span>
            </div>
            <input
              id="vocab-slider"
              type="range"
              min={100}
              max={400}
              step={25}
              value={maxFeatures}
              onChange={(e) => onChangeMaxFeatures(Number(e.target.value))}
              className="w-full accent-[var(--color-brand-solid)] cursor-pointer"
              aria-label="Max TF-IDF vocabulary size"
            />
            <div className="flex justify-between text-micro text-[var(--color-fg-muted)]">
              <span>100 terms</span>
              <span>400 terms</span>
            </div>
          </div>

          {/* Re-Run Clustering Button */}
          <div className="space-y-3 pt-1">
            <button
              type="button"
              onClick={onRerunClustering}
              className="w-full btn-primary py-3 text-body-sm"
            >
              <Play className="w-4 h-4 fill-current" />
              Re-Run Clustering
            </button>
            <div className="text-center text-micro font-mono px-3 py-2 rounded-lg border bg-[var(--color-bg-tertiary)] border-[var(--color-border-subtle)] text-[var(--color-success-600)]">
              Clustered {promptCount} prompts in {executionTimeMs}ms
            </div>
          </div>
        </div>
      </div>

      {/* Footer note */}
      <div className="px-5 py-4 border-t border-[var(--color-border-subtle)] bg-[var(--color-bg-tertiary)]/50">
        <p className="text-micro leading-relaxed text-[var(--color-fg-tertiary)] text-center">
          Runs in your browser with TF-IDF, K-Means++, and 2D PCA.
        </p>
      </div>
    </aside>
  );
}