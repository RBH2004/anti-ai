import React, { useState, useMemo } from 'react';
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
import { Info, MousePointerClick, Eye, EyeOff } from 'lucide-react';
import { getClusterColor } from '../constants';

function CentroidDiamond({ cx, cy, payload }) {
  if (cx === undefined || cy === undefined) return null;
  const size = 10;
  const points = `${cx},${cy - size} ${cx + size},${cy} ${cx},${cy + size} ${cx - size},${cy}`;
  return (
    <g style={{ cursor: 'default' }}>
      <polygon
        points={points}
        fill={payload.color}
        stroke="var(--color-bg-elevated)"
        strokeWidth={2.5}
      />
      <circle cx={cx} cy={cy} r={2.5} fill="var(--color-fg-primary)" />
    </g>
  );
}

function CustomScatterTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;

  if (item.isCentroid) {
    return (
      <div className="surface p-3 max-w-xs animate-scale-in">
        <div className="flex items-center gap-2 font-semibold text-[var(--color-fg-primary)]">
          <span className="w-2.5 h-2.5 rotate-45 inline-block" style={{ backgroundColor: item.color }} />
          <span>Centroid: {item.clusterName}</span>
        </div>
        <div className="mt-1 text-caption text-[var(--color-fg-tertiary)]">
          {item.count} prompts · ({item.x.toFixed(3)}, {item.y.toFixed(3)})
        </div>
        {item.topTerms && (
          <div className="mt-1.5 font-mono text-micro text-[var(--color-brand-solid)]">
            Top terms: {item.topTerms}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="surface p-3 max-w-sm animate-scale-in">
      <div className="flex items-center justify-between gap-3 mb-1.5">
        <div className="flex items-center gap-1.5 font-semibold text-[var(--color-fg-primary)]">
          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
          <span className="truncate">{item.clusterName}</span>
        </div>
        <span className="font-mono text-micro text-[var(--color-fg-muted)]">
          #{item.index + 1}
        </span>
      </div>
      <p className="leading-relaxed line-clamp-4 text-[var(--color-fg-secondary)]">
        {item.prompt}
      </p>
      <div className="mt-2 pt-1.5 border-t flex items-center justify-between text-micro">
        <span className="font-mono text-[var(--color-fg-tertiary)]">
          PC1: {item.x.toFixed(3)} · PC2: {item.y.toFixed(3)}
        </span>
        <span className="text-[var(--color-brand-solid)] font-medium">Click to inspect</span>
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

  const clusterSeries = useMemo(() => {
    return Array.from({ length: k }, (_, c) => {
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
  }, [items, k, clusterNames]);

  const centroidPoints = useMemo(() => {
    return projectedCentroids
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
  }, [projectedCentroids, hiddenClusters, clusterNames, clusterKeywords, clusterCounts]);

  const pc1Pct = ((explainedVariance?.[0] || 0) * 100).toFixed(1);
  const pc2Pct = ((explainedVariance?.[1] || 0) * 100).toFixed(1);
  const totalVariance = (Number(pc1Pct) + Number(pc2Pct)).toFixed(1);

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header & Legend */}
      <div className="surface p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-h3 font-bold tracking-tight text-[var(--color-fg-primary)]">
              2D PCA Projection of TF-IDF Prompt Space
            </h2>
            <p className="mt-1 text-caption text-[var(--color-fg-tertiary)]">
              Each dot represents a prompt projected onto the top 2 principal components;
              diamonds mark K-Means centroids.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 text-caption px-3 py-2 rounded-lg border bg-[var(--color-bg-tertiary)] border-[var(--color-border-subtle)] shrink-0">
            <MousePointerClick className="w-4 h-4 text-[var(--color-brand-solid)]" />
            Click any dot for full prompt
          </div>
        </div>

        {/* Interactive Cluster Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 mb-5">
          {clusterSeries.map((series) => {
            const isHidden = hiddenClusters.has(series.clusterIdx);
            return (
              <button
                key={series.clusterIdx}
                type="button"
                onClick={() => toggleCluster(series.clusterIdx)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-caption font-medium border transition-all cursor-pointer surface-interactive ${
                  isHidden
                    ? 'opacity-50 bg-[var(--color-bg-tertiary)] text-[var(--color-fg-muted)]'
                    : ''
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: series.color }} />
                <span className="truncate max-w-[160px]">{series.clusterName}</span>
                <span className="font-mono text-micro text-[var(--color-fg-muted)]">
                  ({series.data.length})
                </span>
                {isHidden ? (
                  <EyeOff className="w-3 h-3" />
                ) : (
                  <Eye className="w-3 h-3" />
                )}
              </button>
            );
          })}
          <span className="ml-auto inline-flex items-center gap-1.5 text-micro text-[var(--color-fg-muted)]">
            <span className="inline-block w-2.5 h-2.5 rotate-45 bg-[var(--color-brand-solid)] border-2 border-[var(--color-bg-elevated)]" />
            = Cluster Centroid
          </span>
        </div>

        {/* Scatter Plot */}
        <div className="h-[480px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 16, right: 24, bottom: 24, left: 10 }}>
              <CartesianGrid strokeDasharray="4 4" stroke="var(--color-border-subtle)" />
              <XAxis
                type="number"
                dataKey="x"
                name="PC1"
                tick={{ fontSize: 11, fill: "var(--color-fg-tertiary)", fontFamily: "var(--font-sans)" }}
                stroke="var(--color-border-subtle)"
                tickFormatter={(v) => v.toFixed(2)}
                label={{
                  value: `PC1 (${pc1Pct}% variance)`,
                  position: 'bottom',
                  offset: 8,
                  fill: "var(--color-fg-secondary)",
                  fontSize: 12,
                  fontFamily: "var(--font-sans)",
                }}
              />
              <YAxis
                type="number"
                dataKey="y"
                name="PC2"
                tick={{ fontSize: 11, fill: "var(--color-fg-tertiary)", fontFamily: "var(--font-sans)" }}
                stroke="var(--color-border-subtle)"
                tickFormatter={(v) => v.toFixed(2)}
                label={{
                  value: `PC2 (${pc2Pct}% variance)`,
                  angle: -90,
                  position: 'insideLeft',
                  fill: "var(--color-fg-secondary)",
                  fontSize: 12,
                  fontFamily: "var(--font-sans)",
                }}
              />
              <ZAxis range={[70, 70]} />
              <Tooltip
                cursor={{
                  strokeDasharray: '4 4',
                  stroke: "var(--color-border-default)",
                }}
                content={<CustomScatterTooltip />}
              />

              {clusterSeries.map((series) =>
                hiddenClusters.has(series.clusterIdx) ? null : (
                  <Scatter
                    key={series.clusterIdx}
                    name={series.clusterName}
                    data={series.data}
                    fill={series.color}
                    fillOpacity={0.88}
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
                shape={(props) => <CentroidDiamond {...props} />}
              />
            </ScatterChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-4 flex items-center gap-2 text-caption px-4 py-3 rounded-xl border bg-[var(--color-bg-tertiary)] border-[var(--color-border-subtle)]">
          <Info className="w-4 h-4 text-[var(--color-brand-solid)] shrink-0" />
          <span className="text-[var(--color-fg-secondary)]">
            Computed via centered covariance matrix power iteration with Hotelling
            orthogonal deflation. Variance captured in 2D:{' '}
            <strong className="font-mono text-[var(--color-fg-primary)]">{totalVariance}%</strong>
            .
          </span>
        </div>
      </div>
    </div>
  );
}