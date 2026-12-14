import React from 'react';
import { FileText, Layers, Activity, BookOpen, CheckCircle2, AlertTriangle } from 'lucide-react';

export default function KpiBar({
  totalPrompts,
  activeK,
  suggestedK,
  wcss,
  vocabSize,
  maxFeatures,
  darkMode,
}) {
  const kMatches = suggestedK === activeK;

  const cards = [
    {
      label: 'Total Prompts',
      value: totalPrompts.toLocaleString(),
      subtext: 'Vectorized documents',
      icon: FileText,
      color: 'brand',
    },
    {
      label: 'Active Clusters (k)',
      value: activeK,
      subtext: kMatches
        ? 'Matches Elbow optimal k'
        : `Elbow suggests k = ${suggestedK}`,
      icon: Layers,
      color: kMatches ? 'success' : 'warning',
      match: kMatches,
    },
    {
      label: 'WCSS Inertia Score',
      value: wcss.toFixed(2),
      subtext: 'Within-cluster sum of squares',
      icon: Activity,
      color: 'accent',
    },
    {
      label: 'Vocabulary Features',
      value: vocabSize.toLocaleString(),
      subtext: `Cap configured at ${maxFeatures}`,
      icon: BookOpen,
      color: 'success',
    },
  ];

  const colorClasses = {
    brand: {
      icon: 'text-[var(--color-brand-solid)] bg-[var(--color-brand-subtle)]',
      badge: 'badge-primary',
    },
    accent: {
      icon: 'text-[var(--color-accent-solid)] bg-[var(--color-accent-subtle)]',
      badge: 'badge-accent',
    },
    success: {
      icon: 'text-[var(--color-success-600)] bg-[var(--color-success-subtle)]',
      badge: 'badge-success',
    },
    warning: {
      icon: 'text-[var(--color-accent-600)] bg-[var(--color-accent-subtle)]',
      badge: 'badge-accent',
    },
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        const colors = colorClasses[card.color];
        const MatchIcon = card.match ? CheckCircle2 : AlertTriangle;

        return (
          <div
            key={card.label}
            className="surface surface-hover p-4 animate-slide-up"
            style={{ animationDelay: `${cards.indexOf(card) * 50}ms` }}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <p className="label text-[var(--color-fg-tertiary)] truncate">
                  {card.label}
                </p>
              </div>
              <div className={`p-2 rounded-lg ${colors.icon} shrink-0`}>
                <Icon className="w-4 h-4" />
              </div>
            </div>

            <div className="mt-3 flex items-baseline gap-2 flex-wrap">
              <span className="text-h3 font-bold tracking-tight font-mono text-[var(--color-fg-primary)]">
                {card.value}
              </span>
              {card.match && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-micro font-semibold bg-[var(--color-success-subtle)] text-[var(--color-success-600)]">
                  <CheckCircle2 className="w-3 h-3" />
                  Optimal
                </span>
              )}
            </div>

            <p className="mt-2 text-caption text-[var(--color-fg-tertiary)] leading-snug">
              {card.subtext}
            </p>
          </div>
        );
      })}
    </div>
  );
}