export const collectionKey = 'anime-list'
export function exportList(entries) {
  return JSON.stringify({ format: 'AniTrack', version: 1, entries: Object.values(entries) }, null, 2)
}
export function readList(text) {
  const data = JSON.parse(text)
  if (
    data?.format !== 'AniTrack' ||
    data.version !== 1 ||
    !Array.isArray(data.entries) ||
    data.entries.length > 3000
  )
    throw new Error('Invalid collection')
  const restored = {}
  for (const item of data.entries) {
    const { animeId, status, progress, score, addedAt } = item
    if (
      !Number.isSafeInteger(animeId) ||
      animeId <= 0 ||
      animeId > 2147483647 ||
      restored[animeId] ||
      !['watching', 'planned', 'completed', 'dropped', 'rewatching'].includes(status) ||
      !Number.isSafeInteger(progress) ||
      progress < 0 ||
      !(score === null || (Number.isInteger(score) && score >= 0 && score <= 100)) ||
      !Number.isSafeInteger(addedAt) ||
      addedAt < 0
    )
      throw new Error('Invalid entry')
    restored[animeId] = { animeId, status, progress, score, addedAt }
  }
  return restored
}
