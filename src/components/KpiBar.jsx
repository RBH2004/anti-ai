import React from 'react';
import { FileText, Layers, Activity, BookOpen } from 'lucide-react';

export default function KpiBar({
  totalPrompts,
  activeK,
  suggestedK,
  wcss,
  vocabSize,
  maxFeatures,
  darkMode,
}) {
  const cards = [
    {
      label: 'Total Prompts',
      value: totalPrompts.toLocaleString(),
      subtext: 'Vectorized documents',
      icon: FileText,
      accent: 'text-sky-500 bg-sky-500/10',
    },
    {
      label: 'Active Clusters (k)',
      value: activeK,
      subtext:
        suggestedK === activeK
          ? 'Matches Elbow optimal k'
          : `Elbow suggests k = ${suggestedK}`,
      icon: Layers,
      accent: 'text-indigo-500 bg-indigo-500/10',
    },
    {
      label: 'WCSS Inertia Score',
      value: wcss.toFixed(2),
      subtext: 'Within-cluster sum of squares',
      icon: Activity,
      accent: 'text-amber-500 bg-amber-500/10',
    },
    {
      label: 'Vocabulary Features',
      value: vocabSize.toLocaleString(),
      subtext: `Cap configured at ${maxFeatures}`,
      icon: BookOpen,
      accent: 'text-emerald-500 bg-emerald-500/10',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className={`rounded-2xl border p-4 transition-colors ${
              darkMode
                ? 'bg-slate-900/80 border-slate-800'
                : 'bg-white border-slate-200 shadow-xs'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <span
                className={`text-xs font-medium ${
                  darkMode ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                {card.label}
              </span>
              <div className={`p-2 rounded-lg ${card.accent}`}>
                <Icon className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold tracking-tight font-mono">
                {card.value}
              </span>
            </div>
            <p
              className={`mt-1 text-[11px] ${
                darkMode ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              {card.subtext}
            </p>
          </div>
        );
      })}
    </div>
  );
}
