import React from 'react';
import { Pencil, MessageSquareQuote, BarChart3 } from 'lucide-react';
import { getClusterColor } from '../constants';

export default function ClusterCardsTab({
  k,
  items,
  vectors,
  centroids,
  clusterKeywords,
  clusterCounts,
  clusterNames,
  onRenameCluster,
  onSelectPrompt,
  darkMode,
}) {
  const totalPrompts = Math.max(1, items.length);

  // Find the 3 most representative prompts per cluster (closest to centroid)
  const getRepresentativePrompts = (clusterIdx) => {
    const centroid = centroids[clusterIdx];
    const members = items.filter((item) => item.cluster === clusterIdx);
    if (!centroid || members.length === 0) return [];

    const withDist = members.map((item) => {
      const vec = vectors[item.index];
      let distSq = 0;
      if (vec) {
        for (let i = 0; i < vec.length; i++) {
          const d = vec[i] - centroid[i];
          distSq += d * d;
        }
      }
      return { item, distSq };
    });

    withDist.sort((a, b) => a.distSq - b.distSq);
    return withDist.slice(0, 3).map((x) => x.item);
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
            className={`rounded-2xl border p-5 flex flex-col gap-4 transition-colors ${
              darkMode
                ? 'bg-slate-900/80 border-slate-800'
                : 'bg-white border-slate-200 shadow-xs'
            }`}
          >
            {/* Card Header + Editable Cluster Pattern Name */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: color }}
                  />
                  <span
                    className={`text-xs font-mono font-semibold uppercase tracking-wider ${
                      darkMode ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    Cluster {c}
                  </span>
                </div>
                <span
                  className={`text-xs font-mono px-2.5 py-0.5 rounded-full border ${
                    darkMode
                      ? 'bg-slate-950/60 border-slate-800 text-slate-300'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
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
                  className={`w-full rounded-xl border pl-3.5 pr-9 py-2 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors ${
                    darkMode
                      ? 'bg-slate-950/70 border-slate-700 text-slate-100 placeholder-slate-500'
                      : 'bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400'
                  }`}
                />
                <Pencil
                  className={`w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${
                    darkMode ? 'text-slate-500' : 'text-slate-400'
                  }`}
                />
              </div>
            </div>

            {/* Top 6 TF-IDF Keywords Horizontal Mini Bar Chart */}
            <div className="space-y-2">
              <div
                className={`flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider ${
                  darkMode ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                Top 6 TF-IDF Keywords
              </div>

              {keywords.length === 0 ? (
                <p
                  className={`text-xs italic ${
                    darkMode ? 'text-slate-500' : 'text-slate-400'
                  }`}
                >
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
                      <div key={kw.term} className="flex items-center gap-2.5 text-xs">
                        <span className="w-24 truncate font-mono font-medium shrink-0">
                          {kw.term}
                        </span>
                        <div
                          className={`flex-1 h-2.5 rounded-full overflow-hidden ${
                            darkMode ? 'bg-slate-800' : 'bg-slate-100'
                          }`}
                        >
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${widthPct}%`,
                              backgroundColor: color,
                            }}
                          />
                        </div>
                        <span
                          className={`w-11 text-right font-mono text-[11px] shrink-0 ${
                            darkMode ? 'text-slate-400' : 'text-slate-500'
                          }`}
                        >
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
              <div
                className={`flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider ${
                  darkMode ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                <MessageSquareQuote className="w-3.5 h-3.5" />
                Representative Prompts
              </div>
              <div className="space-y-2">
                {samples.map((sample) => (
                  <button
                    key={sample.index}
                    type="button"
                    onClick={() => onSelectPrompt(sample)}
                    className={`w-full text-left p-2.5 rounded-xl border text-xs leading-relaxed transition-all cursor-pointer ${
                      darkMode
                        ? 'bg-slate-950/60 border-slate-800 hover:border-indigo-500/50 text-slate-300'
                        : 'bg-slate-50 border-slate-200 hover:border-indigo-400 text-slate-700'
                    }`}
                  >
                    <span className="font-mono text-[10px] text-indigo-400 mr-1.5">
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
