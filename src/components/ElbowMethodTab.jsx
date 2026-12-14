import React from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ReferenceDot,
} from 'recharts';
import { Sparkles, Lightbulb, TrendingDown } from 'lucide-react';

function CustomElbowTooltip({ active, payload, activeK, suggestedK }) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0].payload;
  return (
    <div className="tooltip-elbow">
      <div className="font-bold font-mono text-heading">k = {row.k} clusters</div>
      <div className="mt-1 text-body">
        WCSS Inertia: <span className="font-mono font-semibold">{row.wcss.toFixed(2)}</span>
      </div>
      {row.k === suggestedK && (
        <div className="mt-1 text-success font-semibold">
          ★ Suggested Optimal Elbow
        </div>
      )}
      {row.k === activeK && (
        <div className="mt-0.5 text-brand font-semibold">
          ● Currently Selected k
        </div>
      )}
    </div>
  );
}

export default function ElbowMethodTab({
  elbowCurve,
  suggestedK,
  activeK,
  onSelectK,
}) {
  const activePoint = elbowCurve.find((pt) => pt.k === activeK);
  const suggestedPoint = elbowCurve.find((pt) => pt.k === suggestedK);

  // Compute curvature table for transparency
  const enrichedRows = elbowCurve.map((pt, idx) => {
    const prev = elbowCurve[idx - 1];
    const next = elbowCurve[idx + 1];
    const dropFromPrev = prev ? prev.wcss - pt.wcss : null;
    const secondDiff =
      prev && next ? prev.wcss - 2 * pt.wcss + next.wcss : null;
    return {
      ...pt,
      dropFromPrev,
      secondDiff,
    };
  });

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Main Line Chart */}
        <div className="lg:col-span-2 surface-interactive p-5 rounded-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-heading-lg font-bold text-heading">
                Elbow Method: WCSS Inertia vs. Cluster Count (k)
              </h2>
              <p className="text-body-sm text-muted mt-1">
                Evaluates Within-Cluster Sum of Squares across k = 2 to 8 to locate
                diminishing returns.
              </p>
            </div>
            {suggestedK !== activeK && (
              <button
                type="button"
                onClick={() => onSelectK(suggestedK)}
                className="btn btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Apply Optimal k = {suggestedK}
              </button>
            )}
          </div>

          <div className="h-[340px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={elbowCurve}
                margin={{ top: 18, right: 24, bottom: 20, left: 10 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  className="recharts-cartesian-grid"
                  stroke="var(--color-border)"
                />
                <XAxis
                  dataKey="k"
                  tick={{ fontSize: 12, fill: 'var(--color-text-muted)', fontFamily: 'var(--font-mono)' }}
                  stroke="var(--color-border)"
                  label={{
                    value: 'Number of Clusters (k)',
                    position: 'bottom',
                    offset: 4,
                    fill: 'var(--color-text-muted)',
                    fontSize: 12,
                    fontFamily: 'var(--font-sans)',
                  }}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: 'var(--color-text-muted)', fontFamily: 'var(--font-mono)' }}
                  stroke="var(--color-border)"
                  domain={['auto', 'auto']}
                  label={{
                    value: 'WCSS Inertia',
                    angle: -90,
                    position: 'insideLeft',
                    fill: 'var(--color-text-muted)',
                    fontSize: 12,
                    fontFamily: 'var(--font-sans)',
                  }}
                />
                <Tooltip
                  content={
                    <CustomElbowTooltip
                      activeK={activeK}
                      suggestedK={suggestedK}
                    />
                  }
                />

                <ReferenceLine
                  x={activeK}
                  stroke="var(--color-brand)"
                  strokeDasharray="4 4"
                  label={{
                    value: `Selected (k=${activeK})`,
                    position: 'top',
                    fill: 'var(--color-brand)',
                    fontSize: 11,
                    fontWeight: 600,
                    fontFamily: 'var(--font-sans)',
                  }}
                />

                <Line
                  type="monotone"
                  dataKey="wcss"
                  stroke="var(--color-brand)"
                  strokeWidth={3}
                  dot={{ r: 5, fill: 'var(--color-brand)', strokeWidth: 2, stroke: 'var(--color-surface)' }}
                  activeDot={{ r: 7 }}
                />

                {suggestedPoint && (
                  <ReferenceDot
                    x={suggestedPoint.k}
                    y={suggestedPoint.wcss}
                    r={9}
                    fill="var(--color-success)"
                    stroke="var(--color-surface)"
                    strokeWidth={2.5}
                  />
                )}

                {activePoint && activePoint.k !== suggestedK && (
                  <ReferenceDot
                    x={activePoint.k}
                    y={activePoint.wcss}
                    r={8}
                    fill="var(--color-accent)"
                    stroke="var(--color-surface)"
                    strokeWidth={2}
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="flex flex-wrap items-center gap-4 mt-3 text-body-sm">
            <span className="inline-flex items-center gap-1.5 text-muted">
              <span className="w-3 h-3 rounded-full bg-success border border-surface" />
              Optimal Elbow (Max Curvature): <strong className="font-mono text-heading">k = {suggestedK}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 text-muted">
              <span className="w-3 h-3 rounded-full bg-brand border border-surface" />
              Currently Active: <strong className="font-mono text-heading">k = {activeK}</strong>
            </span>
          </div>
        </div>

        {/* Beginner-Friendly Explanation Card */}
        <div className="surface-interactive p-5 rounded-2xl flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-brand">
              <Lightbulb className="w-5 h-5" />
              <h3 className="text-body font-bold text-heading">How to Spot the "Elbow"</h3>
            </div>

            <div className="space-y-3 text-body-sm text-muted leading-relaxed">
              <p>
                <strong className="text-heading">1. WCSS Inertia measures compactness:</strong> It sums the
                squared distance of every prompt to its cluster centroid. Adding more
                clusters always lowers inertia.
              </p>
              <p>
                <strong className="text-heading">2. Look for the bend:</strong> Before the true number of
                attack patterns, adding a cluster drops inertia sharply. After the
                true count, extra clusters mostly split cohesive groups and yield
                smaller drops.
              </p>
              <p>
                <strong className="text-heading">3. Curvature detection:</strong> We compute the discrete
                second difference{' '}
                <code className="px-1.5 py-0.5 rounded text-xs font-mono bg-brand/10 text-brand">
                  WCSS(k-1) - 2·WCSS(k) + WCSS(k+1)
                </code>{' '}
                to automatically highlight the sharpest bend at{' '}
                <strong className="text-success">k = {suggestedK}</strong>.
              </p>
            </div>
          </div>

          {/* Metrics breakdown table */}
          <div className="rounded-xl border border-border overflow-hidden">
            <div className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wider flex items-center gap-1.5 bg-surface-hover/50 text-muted">
              <TrendingDown className="w-3.5 h-3.5" />
              Inertia Breakdown
            </div>
            <table className="w-full text-body-sm">
              <thead>
                <tr className="border-b border-border text-[11px] text-muted">
                  <th className="py-1.5 px-3 text-left">k</th>
                  <th className="py-1.5 px-3 text-right">WCSS</th>
                  <th className="py-1.5 px-3 text-right">Curvature</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {enrichedRows.map((row) => {
                  const isSuggested = row.k === suggestedK;
                  const isActive = row.k === activeK;
                  return (
                    <tr
                      key={row.k}
                      onClick={() => onSelectK(row.k)}
                      className={`cursor-pointer transition-colors ${
                        isActive
                          ? 'bg-brand/10'
                          : 'hover:bg-surface-hover/50'
                      }`}
                    >
                      <td className="py-1.5 px-3 font-mono font-semibold text-heading">
                        k={row.k}
                        {isSuggested && (
                          <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-success/15 text-success font-medium">
                            Elbow
                          </span>
                        )}
                      </td>
                      <td className="py-1.5 px-3 text-right font-mono text-body">
                        {row.wcss.toFixed(2)}
                      </td>
                      <td className="py-1.5 px-3 text-right font-mono text-[11px] text-muted">
                        {row.secondDiff !== null
                          ? row.secondDiff.toFixed(2)
                          : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}