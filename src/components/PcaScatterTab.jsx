import React, { useState } from 'react';
import {
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ZAxis,
} from 'recharts';
import { Info, MousePointerClick } from 'lucide-react';
import { getClusterColor } from '../constants';

function CentroidDiamond({ cx, cy, payload, darkMode }) {
  if (cx === undefined || cy === undefined) return null;
  const size = 9;
  const points = `${cx},${cy - size} ${cx + size},${cy} ${cx},${cy + size} ${cx - size},${cy}`;
  return (
    <g style={{ cursor: 'default' }}>
      <polygon
        points={points}
        fill={payload.color}
        stroke={darkMode ? '#0f172a' : '#ffffff'}
        strokeWidth={2.5}
      />
      <circle cx={cx} cy={cy} r={2.2} fill={darkMode ? '#ffffff' : '#0f172a'} />
    </g>
  );
}

function CustomScatterTooltip({ active, payload, darkMode }) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;

  if (item.isCentroid) {
    return (
      <div
        className={`max-w-xs rounded-xl border p-3 shadow-xl text-xs ${
          darkMode
            ? 'bg-slate-900 border-slate-700 text-slate-100'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        <div className="flex items-center gap-2 font-bold">
          <span
            className="w-2.5 h-2.5 rotate-45 inline-block"
            style={{ backgroundColor: item.color }}
          />
          <span>Centroid: {item.clusterName}</span>
        </div>
        <div
          className={`mt-1 text-[11px] ${
            darkMode ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          {item.count} prompts · ({item.x.toFixed(3)}, {item.y.toFixed(3)})
        </div>
        {item.topTerms && (
          <div className="mt-1.5 font-mono text-[11px] text-indigo-400">
            Top terms: {item.topTerms}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`max-w-sm rounded-xl border p-3 shadow-xl text-xs ${
        darkMode
          ? 'bg-slate-900 border-slate-700 text-slate-100'
          : 'bg-white border-slate-200 text-slate-900'
      }`}
    >
      <div className="flex items-center justify-between gap-3 mb-1.5">
        <div className="flex items-center gap-1.5 font-semibold">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ backgroundColor: item.color }}
          />
          <span className="truncate">{item.clusterName}</span>
        </div>
        <span
          className={`font-mono text-[10px] ${
            darkMode ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          #{item.index + 1}
        </span>
      </div>
      <p
        className={`leading-relaxed line-clamp-4 ${
          darkMode ? 'text-slate-200' : 'text-slate-700'
        }`}
      >
        {item.prompt}
      </p>
      <div
        className={`mt-2 pt-1.5 border-t flex items-center justify-between text-[10px] ${
          darkMode
            ? 'border-slate-800 text-slate-400'
            : 'border-slate-100 text-slate-500'
        }`}
      >
        <span className="font-mono">
          PC1: {item.x.toFixed(3)} · PC2: {item.y.toFixed(3)}
        </span>
        <span className="text-indigo-400 font-medium">Click to inspect</span>
      </div>
    </div>
  );
}

export default function PcaScatterTab({
  items,
  k,
  projectedCentroids,
  explainedVariance,
  clusterNames,
  clusterKeywords,
  clusterCounts,
  onSelectPrompt,
  darkMode,
}) {
  const [hiddenClusters, setHiddenClusters] = useState(new Set());

  const toggleCluster = (clusterIdx) => {
    setHiddenClusters((prev) => {
      const next = new Set(prev);
      if (next.has(clusterIdx)) {
        next.delete(clusterIdx);
      } else {
        next.add(clusterIdx);
      }
      return next;
    });
  };

  const clusterSeries = Array.from({ length: k }, (_, c) => {
    const color = getClusterColor(c);
    const clusterName = clusterNames[c] || `Cluster ${c}`;
    const data = items
      .filter((item) => item.cluster === c)
      .map((item) => ({
        ...item,
        color,
        clusterName,
      }));
    return { clusterIdx: c, color, clusterName, data };
  });

  const centroidPoints = projectedCentroids
    .map((pt, c) => {
      if (hiddenClusters.has(c)) return null;
      const topTerms = (clusterKeywords[c] || [])
        .slice(0, 4)
        .map((kw) => kw.term)
        .join(', ');
      return {
        x: pt.x,
        y: pt.y,
        isCentroid: true,
        clusterIdx: c,
        clusterName: clusterNames[c] || `Cluster ${c}`,
        color: getClusterColor(c),
        count: clusterCounts[c] || 0,
        topTerms,
      };
    })
    .filter(Boolean);

  const pc1Pct = ((explainedVariance?.[0] || 0) * 100).toFixed(1);
  const pc2Pct = ((explainedVariance?.[1] || 0) * 100).toFixed(1);

  return (
    <div className="space-y-4">
      {/* Header & Legend */}
      <div
        className={`rounded-2xl border p-4 ${
          darkMode
            ? 'bg-slate-900/80 border-slate-800'
            : 'bg-white border-slate-200 shadow-xs'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-bold">
              2D PCA Projection of TF-IDF Prompt Space
            </h2>
            <p
              className={`text-xs mt-0.5 ${
                darkMode ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              Each dot represents a prompt projected onto the top 2 principal components;
              diamonds mark K-Means centroids.
            </p>
          </div>
          <div
            className={`inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border shrink-0 ${
              darkMode
                ? 'bg-slate-950/60 border-slate-800 text-slate-300'
                : 'bg-slate-50 border-slate-200 text-slate-600'
            }`}
          >
            <MousePointerClick className="w-3.5 h-3.5 text-indigo-500" />
            Click any dot for full prompt
          </div>
        </div>

        {/* Interactive Cluster Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 mb-4">
          {clusterSeries.map((series) => {
            const isHidden = hiddenClusters.has(series.clusterIdx);
            return (
              <button
                key={series.clusterIdx}
                type="button"
                onClick={() => toggleCluster(series.clusterIdx)}
                className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-xs font-medium border transition-all cursor-pointer ${
                  isHidden
                    ? darkMode
                      ? 'bg-slate-950/40 border-slate-800 text-slate-500 opacity-60'
                      : 'bg-slate-100 border-slate-200 text-slate-400 opacity-60'
                    : darkMode
                    ? 'bg-slate-800/80 border-slate-700 text-slate-200 hover:border-slate-600'
                    : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: series.color }}
                />
                <span className="truncate max-w-[180px]">{series.clusterName}</span>
                <span
                  className={`font-mono text-[11px] ${
                    darkMode ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  ({series.data.length})
                </span>
              </button>
            );
          })}
          <span
            className={`ml-auto inline-flex items-center gap-1.5 text-[11px] ${
              darkMode ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            <span className="inline-block w-2.5 h-2.5 rotate-45 bg-indigo-500 border border-white/70" />
            = Cluster Centroid
          </span>
        </div>

        {/* Scatter Plot */}
        <div className="h-[460px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 16, right: 24, bottom: 24, left: 10 }}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={darkMode ? '#1e293b' : '#e2e8f0'}
              />
              <XAxis
                type="number"
                dataKey="x"
                name="PC1"
                tick={{ fontSize: 11, fill: darkMode ? '#94a3b8' : '#64748b' }}
                stroke={darkMode ? '#334155' : '#cbd5e1'}
                tickFormatter={(v) => v.toFixed(2)}
                label={{
                  value: `PC1 (${pc1Pct}% variance)`,
                  position: 'bottom',
                  offset: 6,
                  fill: darkMode ? '#94a3b8' : '#475569',
                  fontSize: 12,
                }}
              />
              <YAxis
                type="number"
                dataKey="y"
                name="PC2"
                tick={{ fontSize: 11, fill: darkMode ? '#94a3b8' : '#64748b' }}
                stroke={darkMode ? '#334155' : '#cbd5e1'}
                tickFormatter={(v) => v.toFixed(2)}
                label={{
                  value: `PC2 (${pc2Pct}% variance)`,
                  angle: -90,
                  position: 'insideLeft',
                  fill: darkMode ? '#94a3b8' : '#475569',
                  fontSize: 12,
                }}
              />
              <ZAxis range={[65, 65]} />
              <Tooltip
                cursor={{
                  strokeDasharray: '3 3',
                  stroke: darkMode ? '#475569' : '#94a3b8',
                }}
                content={<CustomScatterTooltip darkMode={darkMode} />}
              />

              {clusterSeries.map((series) =>
                hiddenClusters.has(series.clusterIdx) ? null : (
                  <Scatter
                    key={series.clusterIdx}
                    name={series.clusterName}
                    data={series.data}
                    fill={series.color}
                    fillOpacity={0.85}
                    onClick={(point) => {
                      if (point && point.payload) {
                        onSelectPrompt(point.payload);
                      } else if (point && point.prompt) {
                        onSelectPrompt(point);
                      }
                    }}
                    style={{ cursor: 'pointer' }}
                  />
                )
              )}

              <Scatter
                name="Centroids"
                data={centroidPoints}
                shape={(props) => (
                  <CentroidDiamond {...props} darkMode={darkMode} />
                )}
              />
            </ScatterChart>
          </ResponsiveContainer>
        </div>

        <div
          className={`mt-3 flex items-center gap-2 text-[11px] px-3 py-2 rounded-xl border ${
            darkMode
              ? 'bg-slate-950/50 border-slate-800 text-slate-400'
              : 'bg-slate-50 border-slate-200 text-slate-600'
          }`}
        >
          <Info className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
          <span>
            Computed via centered covariance matrix power iteration with Hotelling
            orthogonal deflation. Variance captured in 2D:{' '}
            <strong className="font-mono">
              {(Number(pc1Pct) + Number(pc2Pct)).toFixed(1)}%
            </strong>
            .
          </span>
        </div>
      </div>
    </div>
  );
}
