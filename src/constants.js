// Colorblind-safe Okabe-Ito / IBM inspired palette for up to 8 clusters
export const CLUSTER_COLORS = [
  '#6366F1', // Indigo
  '#0EA5E9', // Sky Blue
  '#F59E0B', // Amber
  '#10B981', // Emerald
  '#EC4899', // Rose
  '#8B5CF6', // Violet
  '#F97316', // Orange
  '#14B8A6', // Teal
];

export function getClusterColor(clusterIdx) {
  return CLUSTER_COLORS[clusterIdx % CLUSTER_COLORS.length];
}

export function getDefaultClusterName(clusterIdx, keywords = []) {
  if (keywords && keywords.length > 0) {
    const topTerms = keywords
      .slice(0, 2)
      .map((kw) => kw.term.charAt(0).toUpperCase() + kw.term.slice(1))
      .join(' / ');
    return `Cluster ${clusterIdx} (${topTerms})`;
  }
  return `Cluster ${clusterIdx}`;
}
