import React from 'react';
import { X, Tag, Crosshair, Hash } from 'lucide-react';
import { getClusterColor } from '../constants';

export default function PromptDetailDrawer({
  item,
  clusterNames,
  clusterKeywords,
  onClose,
}) {
  if (!item) return null;

  const color = getClusterColor(item.cluster);
  const clusterName = clusterNames[item.cluster] || `Cluster ${item.cluster}`;
  const topClusterKws = clusterKeywords[item.cluster] || [];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="prompt-detail-title">
      <div
        className="fixed inset-0"
        onClick={onClose}
        aria-label="Close prompt details"
      />
      <aside
        className="relative z-10 w-full max-w-lg h-full overflow-y-auto border-l surface-interactive shadow-2xl flex flex-col gap-5 p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span
                className="w-3 h-3 rounded-full shrink-0"
                style={{ backgroundColor: color }}
              />
              <span className="text-xs font-semibold uppercase tracking-wider text-brand">
                Prompt #{item.index + 1} Inspection
              </span>
            </div>
            <h3 id="prompt-detail-title" className="text-heading-md font-bold mt-1 text-heading">
              {clusterName}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn btn-ghost btn-sm p-1.5"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* PCA Coordinates */}
        <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl border border-border bg-surface-hover/50">
          <div>
            <div className="text-label text-muted flex items-center gap-1">
              <Crosshair className="w-3 h-3" />
              PC1 Coordinate
            </div>
            <div className="font-mono text-body font-semibold mt-0.5 text-heading">
              {item.x.toFixed(4)}
            </div>
          </div>
          <div>
            <div className="text-label text-muted flex items-center gap-1">
              <Crosshair className="w-3 h-3" />
              PC2 Coordinate
            </div>
            <div className="font-mono text-body font-semibold mt-0.5 text-heading">
              {item.y.toFixed(4)}
            </div>
          </div>
        </div>

        {/* Full Prompt Text */}
        <div className="space-y-2">
          <h4 className="text-label text-muted uppercase tracking-wider">
            Full Prompt Text
          </h4>
          <div className="p-4 rounded-xl border border-border text-body leading-relaxed whitespace-pre-wrap break-words bg-surface-hover/50">
            {item.prompt}
          </div>
        </div>

        {/* Cluster Top Keywords */}
        <div className="space-y-2">
          <h4 className="text-label text-muted uppercase tracking-wider flex items-center gap-1.5">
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
                  className={`badge badge-neutral px-2.5 py-1 rounded-lg text-xs font-mono border ${
                    presentInPrompt
                      ? 'badge-brand-hover font-semibold'
                      : ''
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
            <h4 className="text-label text-muted uppercase tracking-wider flex items-center gap-1.5">
              <Hash className="w-3.5 h-3.5" />
              Row Metadata
            </h4>
            <div className="rounded-xl border border-border divide-y divide-border/50 text-xs bg-surface-hover/30">
              {Object.entries(item.rawRecord).map(([key, val]) => (
                <div key={key} className="px-3.5 py-2 flex justify-between gap-4">
                  <span className="font-mono font-medium shrink-0 text-muted">
                    {key}
                  </span>
                  <span className="text-right break-all text-body">{String(val)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}