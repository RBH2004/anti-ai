import React from 'react';
import { X, Tag, Crosshair, Hash } from 'lucide-react';
import { getClusterColor } from '../constants';

export default function PromptDetailDrawer({
  item,
  clusterNames,
  clusterKeywords,
  darkMode,
  onClose,
}) {
  if (!item) return null;

  const color = getClusterColor(item.cluster);
  const clusterName = clusterNames[item.cluster] || `Cluster ${item.cluster}`;
  const topClusterKws = clusterKeywords[item.cluster] || [];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[2px]">
      <div
        className="fixed inset-0"
        onClick={onClose}
        aria-label="Close prompt details"
      />
      <aside
        className={`relative z-10 w-full max-w-lg h-full overflow-y-auto border-l p-6 shadow-2xl flex flex-col gap-5 ${
          darkMode
            ? 'bg-slate-900 border-slate-800 text-slate-100'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span
                className="w-3 h-3 rounded-full shrink-0"
                style={{ backgroundColor: color }}
              />
              <span className="text-xs font-semibold uppercase tracking-wider text-indigo-500">
                Prompt #{item.index + 1} Inspection
              </span>
            </div>
            <h3 className="text-lg font-bold mt-1">{clusterName}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`p-2 rounded-lg border transition-colors cursor-pointer ${
              darkMode
                ? 'border-slate-700 hover:bg-slate-800 text-slate-300'
                : 'border-slate-200 hover:bg-slate-100 text-slate-600'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* PCA Coordinates */}
        <div
          className={`grid grid-cols-2 gap-3 p-3.5 rounded-xl border ${
            darkMode
              ? 'bg-slate-950/60 border-slate-800'
              : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div>
            <div
              className={`text-[11px] flex items-center gap-1 ${
                darkMode ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              <Crosshair className="w-3 h-3" />
              PC1 Coordinate
            </div>
            <div className="font-mono text-sm font-semibold mt-0.5">
              {item.x.toFixed(4)}
            </div>
          </div>
          <div>
            <div
              className={`text-[11px] flex items-center gap-1 ${
                darkMode ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              <Crosshair className="w-3 h-3" />
              PC2 Coordinate
            </div>
            <div className="font-mono text-sm font-semibold mt-0.5">
              {item.y.toFixed(4)}
            </div>
          </div>
        </div>

        {/* Full Prompt Text */}
        <div className="space-y-2">
          <h4
            className={`text-xs font-semibold uppercase tracking-wider ${
              darkMode ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            Full Prompt Text
          </h4>
          <div
            className={`p-4 rounded-xl border text-sm leading-relaxed whitespace-pre-wrap break-words ${
              darkMode
                ? 'bg-slate-950 border-slate-800 text-slate-100'
                : 'bg-slate-50 border-slate-200 text-slate-800'
            }`}
          >
            {item.prompt}
          </div>
        </div>

        {/* Cluster Top Keywords */}
        <div className="space-y-2">
          <h4
            className={`text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 ${
              darkMode ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            <Tag className="w-3.5 h-3.5" />
            Cluster Defining Keywords
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {topClusterKws.map((kw) => {
              const presentInPrompt = item.prompt
                .toLowerCase()
                .includes(kw.term.toLowerCase());
              return (
                <span
                  key={kw.term}
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono border ${
                    presentInPrompt
                      ? 'bg-indigo-500/15 border-indigo-500/40 text-indigo-400 font-semibold'
                      : darkMode
                      ? 'bg-slate-800 border-slate-700 text-slate-300'
                      : 'bg-slate-100 border-slate-200 text-slate-700'
                  }`}
                >
                  {kw.term} ({kw.weight.toFixed(2)})
                </span>
              );
            })}
          </div>
        </div>

        {/* Row Metadata */}
        {item.rawRecord && Object.keys(item.rawRecord).length > 1 && (
          <div className="space-y-2">
            <h4
              className={`text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 ${
                darkMode ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              <Hash className="w-3.5 h-3.5" />
              Row Metadata
            </h4>
            <div
              className={`rounded-xl border divide-y text-xs ${
                darkMode
                  ? 'border-slate-800 divide-slate-800 bg-slate-950/40'
                  : 'border-slate-200 divide-slate-200 bg-slate-50'
              }`}
            >
              {Object.entries(item.rawRecord).map(([key, val]) => (
                <div key={key} className="px-3.5 py-2 flex justify-between gap-4">
                  <span
                    className={`font-mono font-medium shrink-0 ${
                      darkMode ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    {key}
                  </span>
                  <span className="text-right break-all">{String(val)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
