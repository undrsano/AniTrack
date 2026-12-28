function normalize(value) {
  return (value ?? '')
    .toLowerCase()
    .replaceAll('ё', 'е')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

// Shikimori can match any one of the words, even for an exact multiword query.
export function matchIds(search, animes) {
  const phrase = normalize(search)
  const matches = animes.filter((a) => normalize(a.russian).includes(phrase))
  const result = matches.length ? matches : animes
  return [
    ...new Set(result.map((item) => Number(item.id)).filter((id) => Number.isSafeInteger(id) && id > 0)),
  ]
}
