import React from 'react';
import { Pencil, MessageSquareQuote, BarChart3 } from 'lucide-react';
import { getClusterColor } from '../constants';

export default function ClusterCardsTab({
  k,
  items,
  representativeIndices,
  clusterKeywords,
  clusterCounts,
  clusterNames,
  onRenameCluster,
  onSelectPrompt,
}) {
  const totalPrompts = Math.max(1, items.length);

  // Representative prompts nearest to each cluster centroid
  const getRepresentativePrompts = (clusterIdx) => {
    const indices = representativeIndices?.[clusterIdx] || [];
    if (indices.length > 0) {
      return indices.map((idx) => items[idx]).filter(Boolean);
    }
    return items.filter((item) => item.cluster === clusterIdx).slice(0, 3);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {Array.from({ length: k }, (_, c) => {
        const color = getClusterColor(c);
        const count = clusterCounts[c] || 0;
        const pct = Math.round((count / totalPrompts) * 100);
        const keywords = clusterKeywords[c] || [];
        const maxWeight = keywords.length > 0 ? keywords[0].weight : 1;
        const samples = getRepresentativePrompts(c);

        return (
          <div
            key={c}
            className="surface-interactive p-5 rounded-2xl flex flex-col gap-4 transition-colors"
          >
            {/* Card Header + Editable Cluster Pattern Name */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: color }}
                  />
                  <span className="text-label text-muted">
                    Cluster {c}
                  </span>
                </div>
                <span className="badge badge-neutral text-xs">
                  {count} prompts ({pct}%)
                </span>
              </div>

              <div className="relative">
                <input
                  type="text"
                  value={clusterNames[c] || ''}
                  onChange={(e) => onRenameCluster(c, e.target.value)}
                  placeholder={`Name Cluster ${c}...`}
                  aria-label={`Cluster ${c} pattern name`}
                  className="input w-full pl-3.5 pr-9 py-2 text-body font-bold"
                />
                <Pencil className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-muted" />
              </div>
            </div>

            {/* Top 6 TF-IDF Keywords Horizontal Mini Bar Chart */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-label text-muted">
                <BarChart3 className="w-3.5 h-3.5" />
                Top 6 TF-IDF Keywords
              </div>

              {keywords.length === 0 ? (
                <p className="text-body-sm text-muted/70 italic">
                  No non-zero TF-IDF terms in this cluster.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {keywords.map((kw) => {
                    const widthPct = Math.max(
                      6,
                      Math.round((kw.weight / Math.max(maxWeight, 1e-6)) * 100)
                    );
                    return (
                      <div key={kw.term} className="flex items-center gap-2.5 text-body-sm">
                        <span className="w-24 truncate font-mono font-medium shrink-0 text-body">
                          {kw.term}
                        </span>
                        <div className="flex-1 h-2.5 rounded-full overflow-hidden bg-surface-hover">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${widthPct}%`,
                              backgroundColor: color,
                            }}
                          />
                        </div>
                        <span className="w-11 text-right font-mono text-[11px] shrink-0 text-muted">
                          {kw.weight.toFixed(2)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 3 Representative Sample Prompts */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center gap-1.5 text-label text-muted">
                <MessageSquareQuote className="w-3.5 h-3.5" />
                Representative Prompts
              </div>
              <div className="space-y-2">
                {samples.map((sample) => (
                  <button
                    key={sample.index}
                    type="button"
                    onClick={() => onSelectPrompt(sample)}
                    className="w-full text-left p-2.5 rounded-xl border border-border text-body-sm leading-relaxed transition-all cursor-pointer hover:border-brand/50 bg-surface-hover/50 text-body"
                  >
                    <span className="font-mono text-[10px] text-brand mr-1.5">
                      #{sample.index + 1}
                    </span>
                    <span className="line-clamp-2">{sample.prompt}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}