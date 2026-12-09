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

function CustomElbowTooltip({ active, payload, darkMode, activeK, suggestedK }) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0].payload;
  return (
    <div
      className={`rounded-xl border p-3 shadow-xl text-xs ${
        darkMode
          ? 'bg-slate-900 border-slate-700 text-slate-100'
          : 'bg-white border-slate-200 text-slate-900'
      }`}
    >
      <div className="font-bold font-mono">k = {row.k} clusters</div>
      <div className="mt-1">
        WCSS Inertia: <span className="font-mono font-semibold">{row.wcss.toFixed(2)}</span>
      </div>
      {row.k === suggestedK && (
        <div className="mt-1 text-emerald-400 font-semibold">
          ★ Suggested Optimal Elbow
        </div>
      )}
      {row.k === activeK && (
        <div className="mt-0.5 text-indigo-400 font-semibold">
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
  darkMode,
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
        <div
          className={`lg:col-span-2 rounded-2xl border p-5 ${
            darkMode
              ? 'bg-slate-900/80 border-slate-800'
              : 'bg-white border-slate-200 shadow-xs'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-bold">
                Elbow Method: WCSS Inertia vs. Cluster Count (k)
              </h2>
              <p
                className={`text-xs mt-0.5 ${
                  darkMode ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                Evaluates Within-Cluster Sum of Squares across k = 2 to 8 to locate
                diminishing returns.
              </p>
            </div>
            {suggestedK !== activeK && (
              <button
                type="button"
                onClick={() => onSelectK(suggestedK)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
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
                  stroke={darkMode ? '#1e293b' : '#e2e8f0'}
                />
                <XAxis
                  dataKey="k"
                  tick={{ fontSize: 12, fill: darkMode ? '#94a3b8' : '#64748b' }}
                  stroke={darkMode ? '#334155' : '#cbd5e1'}
                  label={{
                    value: 'Number of Clusters (k)',
                    position: 'bottom',
                    offset: 4,
                    fill: darkMode ? '#94a3b8' : '#475569',
                    fontSize: 12,
                  }}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: darkMode ? '#94a3b8' : '#64748b' }}
                  stroke={darkMode ? '#334155' : '#cbd5e1'}
                  domain={['auto', 'auto']}
                  label={{
                    value: 'WCSS Inertia',
                    angle: -90,
                    position: 'insideLeft',
                    fill: darkMode ? '#94a3b8' : '#475569',
                    fontSize: 12,
                  }}
                />
                <Tooltip
                  content={
                    <CustomElbowTooltip
                      darkMode={darkMode}
                      activeK={activeK}
                      suggestedK={suggestedK}
                    />
                  }
                />

                <ReferenceLine
                  x={activeK}
                  stroke="#6366f1"
                  strokeDasharray="4 4"
                  label={{
                    value: `Selected (k=${activeK})`,
                    position: 'top',
                    fill: '#6366f1',
                    fontSize: 11,
                    fontWeight: 600,
                  }}
                />

                <Line
                  type="monotone"
                  dataKey="wcss"
                  stroke="#6366f1"
                  strokeWidth={3}
                  dot={{ r: 5, fill: '#6366f1', strokeWidth: 2, stroke: '#fff' }}
                  activeDot={{ r: 7 }}
                />

                {suggestedPoint && (
                  <ReferenceDot
                    x={suggestedPoint.k}
                    y={suggestedPoint.wcss}
                    r={9}
                    fill="#10b981"
                    stroke="#ffffff"
                    strokeWidth={2.5}
                  />
                )}

                {activePoint && activePoint.k !== suggestedK && (
                  <ReferenceDot
                    x={activePoint.k}
                    y={activePoint.wcss}
                    r={8}
                    fill="#f59e0b"
                    stroke="#ffffff"
                    strokeWidth={2}
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="flex flex-wrap items-center gap-4 mt-3 text-xs">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-emerald-500 border border-white" />
              Optimal Elbow (Max Curvature): <strong className="font-mono">k = {suggestedK}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-indigo-500 border border-white" />
              Currently Active: <strong className="font-mono">k = {activeK}</strong>
            </span>
          </div>
        </div>

        {/* Beginner-Friendly Explanation Card */}
        <div
          className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 ${
            darkMode
              ? 'bg-slate-900/80 border-slate-800'
              : 'bg-white border-slate-200 shadow-xs'
          }`}
        >
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-indigo-500">
              <Lightbulb className="w-5 h-5" />
              <h3 className="text-sm font-bold">How to Spot the "Elbow"</h3>
            </div>

            <div
              className={`space-y-3 text-xs leading-relaxed ${
                darkMode ? 'text-slate-300' : 'text-slate-600'
              }`}
            >
              <p>
                <strong>1. WCSS Inertia measures compactness:</strong> It sums the
                squared distance of every prompt to its cluster centroid. Adding more
                clusters always lowers inertia.
              </p>
              <p>
                <strong>2. Look for the bend:</strong> Before the true number of
                attack patterns, adding a cluster drops inertia sharply. After the
                true count, extra clusters mostly split cohesive groups and yield
                smaller drops.
              </p>
              <p>
                <strong>3. Curvature detection:</strong> We compute the discrete
                second difference{' '}
                <code className="px-1 py-0.5 rounded bg-indigo-500/10 text-indigo-400">
                  WCSS(k-1) - 2·WCSS(k) + WCSS(k+1)
                </code>{' '}
                to automatically highlight the sharpest bend at{' '}
                <strong className="text-emerald-400">k = {suggestedK}</strong>.
              </p>
            </div>
          </div>

          {/* Metrics breakdown table */}
          <div
            className={`rounded-xl border overflow-hidden ${
              darkMode ? 'border-slate-800' : 'border-slate-200'
            }`}
          >
            <div
              className={`px-3 py-2 text-[11px] font-semibold uppercase tracking-wider flex items-center gap-1.5 ${
                darkMode
                  ? 'bg-slate-950/60 text-slate-400'
                  : 'bg-slate-50 text-slate-500'
              }`}
            >
              <TrendingDown className="w-3.5 h-3.5" />
              Inertia Breakdown
            </div>
            <table className="w-full text-xs">
              <thead>
                <tr
                  className={`border-b text-[11px] ${
                    darkMode
                      ? 'border-slate-800 text-slate-400'
                      : 'border-slate-200 text-slate-500'
                  }`}
                >
                  <th className="py-1.5 px-3 text-left">k</th>
                  <th className="py-1.5 px-3 text-right">WCSS</th>
                  <th className="py-1.5 px-3 text-right">Curvature</th>
                </tr>
              </thead>
              <tbody
                className={`divide-y ${
                  darkMode ? 'divide-slate-800/80' : 'divide-slate-100'
                }`}
              >
                {enrichedRows.map((row) => {
                  const isSuggested = row.k === suggestedK;
                  const isActive = row.k === activeK;
                  return (
                    <tr
                      key={row.k}
                      onClick={() => onSelectK(row.k)}
                      className={`cursor-pointer transition-colors ${
                        isActive
                          ? 'bg-indigo-500/15'
                          : darkMode
                          ? 'hover:bg-slate-800/50'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-1.5 px-3 font-mono font-semibold">
                        k={row.k}
                        {isSuggested && (
                          <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400">
                            Elbow
                          </span>
                        )}
                      </td>
                      <td className="py-1.5 px-3 text-right font-mono">
                        {row.wcss.toFixed(2)}
                      </td>
                      <td className="py-1.5 px-3 text-right font-mono text-[11px]">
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
