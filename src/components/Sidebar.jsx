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
    <aside
      className={`w-full lg:w-80 shrink-0 border-b lg:border-b-0 lg:border-r flex flex-col justify-between transition-colors ${
        darkMode
          ? 'bg-slate-900/95 border-slate-800 text-slate-100'
          : 'bg-white border-slate-200 text-slate-900'
      }`}
    >
      <div className="p-5 space-y-6">
        {/* Header / Brand */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-500/30">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight leading-snug">
                Jailbreak Pattern
                <span className="block text-indigo-500">Discovery Lab</span>
              </h1>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleDarkMode}
            title={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
            className={`p-2 rounded-lg border transition-colors cursor-pointer ${
              darkMode
                ? 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-amber-300'
                : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600'
            }`}
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        {/* Dataset Source Switcher */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label
              className={`text-xs font-semibold uppercase tracking-wider ${
                darkMode ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              Dataset Source
            </label>
            <span
              className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                darkMode
                  ? 'bg-slate-800 text-slate-300'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {promptCount} rows
            </span>
          </div>

          <div
            className={`grid grid-cols-2 gap-1.5 p-1 rounded-xl border ${
              darkMode
                ? 'bg-slate-950/60 border-slate-800'
                : 'bg-slate-100 border-slate-200'
            }`}
          >
            <button
              type="button"
              onClick={onSelectSample}
              className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                datasetMode === 'sample'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : darkMode
                  ? 'text-slate-400 hover:text-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              Sample (60)
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                datasetMode === 'upload'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : darkMode
                  ? 'text-slate-400 hover:text-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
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
            className={`border-2 border-dashed rounded-xl p-3.5 text-center cursor-pointer transition-all ${
              isDragging
                ? 'border-indigo-500 bg-indigo-500/10'
                : darkMode
                ? 'border-slate-700 hover:border-indigo-500/60 bg-slate-800/40'
                : 'border-slate-300 hover:border-indigo-400 bg-slate-50'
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
              className={`w-5 h-5 mx-auto mb-1.5 ${
                isDragging ? 'text-indigo-400' : 'text-indigo-500'
              }`}
            />
            <p className="text-xs font-medium">
              Drop <span className="font-mono">.csv</span> or{' '}
              <span className="font-mono">.json</span> here
            </p>
            <p
              className={`text-[11px] mt-0.5 ${
                darkMode ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              or click to browse local file
            </p>
          </div>

          {datasetMode === 'upload' && fileName && (
            <div
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs border ${
                darkMode
                  ? 'bg-emerald-950/30 border-emerald-800/50 text-emerald-300'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-700'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span className="truncate font-medium">{fileName}</span>
            </div>
          )}

          {uploadError && (
            <div
              className={`flex items-start gap-2 px-3 py-2 rounded-lg text-xs border ${
                darkMode
                  ? 'bg-rose-950/40 border-rose-800/60 text-rose-300'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{uploadError}</span>
            </div>
          )}

          {/* Prompt Column Selector */}
          <div className="space-y-1.5">
            <label
              htmlFor="prompt-column-select"
              className={`block text-xs font-medium ${
                darkMode ? 'text-slate-300' : 'text-slate-700'
              }`}
            >
              Select Prompt Column
            </label>
            <select
              id="prompt-column-select"
              value={selectedColumn}
              onChange={(e) => onChangeColumn(e.target.value)}
              className={`w-full rounded-lg border px-3 py-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                darkMode
                  ? 'bg-slate-800 border-slate-700 text-slate-100'
                  : 'bg-white border-slate-300 text-slate-900'
              }`}
            >
              {headers.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>
          </div>
        </div>

        <hr className={darkMode ? 'border-slate-800' : 'border-slate-200'} />

        {/* Hyperparameters */}
        <div className="space-y-5">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-indigo-500" />
            <h2
              className={`text-xs font-semibold uppercase tracking-wider ${
                darkMode ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              ML Hyperparameters
            </h2>
          </div>

          {/* K Clusters Slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="k-slider" className="text-xs font-medium">
                Number of Clusters (<span className="font-mono">k</span>)
              </label>
              <span className="px-2 py-0.5 rounded-md bg-indigo-500/15 text-indigo-400 font-mono text-xs font-bold">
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
              className="w-full accent-indigo-500 cursor-pointer"
            />
            <div className="flex items-center justify-between text-[11px]">
              <span className={darkMode ? 'text-slate-500' : 'text-slate-400'}>2</span>
              {suggestedK && (
                <button
                  type="button"
                  onClick={() => onChangeK(suggestedK)}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-medium transition-colors cursor-pointer ${
                    k === suggestedK
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : darkMode
                      ? 'bg-slate-800 hover:bg-slate-700 text-indigo-300'
                      : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700'
                  }`}
                >
                  <Sparkles className="w-3 h-3" />
                  Elbow Optimal: k={suggestedK}
                </button>
              )}
              <span className={darkMode ? 'text-slate-500' : 'text-slate-400'}>8</span>
            </div>
          </div>

          {/* Max TF-IDF Vocabulary Size Slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="vocab-slider" className="text-xs font-medium">
                Max TF-IDF Vocabulary
              </label>
              <span className="px-2 py-0.5 rounded-md bg-indigo-500/15 text-indigo-400 font-mono text-xs font-bold">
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
              className="w-full accent-indigo-500 cursor-pointer"
            />
            <div
              className={`flex justify-between text-[11px] ${
                darkMode ? 'text-slate-500' : 'text-slate-400'
              }`}
            >
              <span>100 terms</span>
              <span>400 terms</span>
            </div>
          </div>

          {/* Re-Run Clustering Button */}
          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={onRerunClustering}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white text-xs font-semibold shadow-sm shadow-indigo-500/25 transition-all cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Re-Run Clustering
            </button>
            <div
              className={`text-center text-[11px] font-mono py-1.5 px-2.5 rounded-lg border ${
                darkMode
                  ? 'bg-slate-950/60 border-slate-800 text-emerald-400'
                  : 'bg-slate-50 border-slate-200 text-emerald-700'
              }`}
            >
              Clustered {promptCount} prompts in {executionTimeMs}ms
            </div>
          </div>
        </div>
      </div>

      {/* Footer note */}
      <div
        className={`px-5 py-3.5 border-t text-[11px] leading-relaxed ${
          darkMode
            ? 'border-slate-800 text-slate-400 bg-slate-950/40'
            : 'border-slate-200 text-slate-500 bg-slate-50/80'
        }`}
      >
        Powered by local Python <span className="font-mono">scikit-learn</span>{' '}
        (TF-IDF + K-Means++ + 2D PCA).
      </div>
    </aside>
  );
}
