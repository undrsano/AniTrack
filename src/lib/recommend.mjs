// Prefer finished and highly rated shows. Ignore dropped titles as signals.
export function favoriteGenres(items, entries) {
  const weights = new Map()
  for (const anime of items) {
    const entry = entries[anime.id]
    if (!entry || entry.status === 'dropped') continue
    const score = entry.score === null ? 1 : entry.score / 50
    const weight = score * ({ completed: 2, rewatching: 3, watching: 1.5, planned: 0.5 }[entry.status] ?? 1)
    for (const g of anime.genres) weights.set(g, (weights.get(g) || 0) + weight)
  }
  return [...weights]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([name]) => name)
}
