import { matchIds } from './search.mjs'
import { query } from './client'
type Translation = { id: string; russian: string | null; description?: string | null }
type Batch = { resolve: (value: Translation | null) => void; reject: (reason: unknown) => void }
const pending = new Map<number, Batch[]>()
let timer: ReturnType<typeof setTimeout> | undefined

// One frame full of cards makes one translation request. Query caches are per MAL id.
async function flush() {
  const ids = [...pending.keys()].slice(0, 50)
  const batch = ids.map((id) => ({ id, callbacks: pending.get(id)! }))
  ids.forEach((id) => pending.delete(id))
  try {
    const { animes } = await query<{ animes: Translation[] }>('russian', {
      ids: ids.sort((a, b) => a - b).join(','),
    })
    const byId = new Map(animes.map((item) => [Number(item.id), item]))
    batch.forEach(({ id, callbacks }) => callbacks.forEach((cb) => cb.resolve(byId.get(id) ?? null)))
  } catch (error) {
    batch.forEach(({ callbacks }) => callbacks.forEach((cb) => cb.reject(error)))
  } finally {
    timer = pending.size ? setTimeout(flush, 650) : undefined
  }
}
export function translate(id: number) {
  return new Promise<Translation | null>((resolve, reject) => {
    pending.set(id, [...(pending.get(id) ?? []), { resolve, reject }])
    timer ??= setTimeout(flush, 60)
  })
}
export async function searchRussian(search: string, signal?: AbortSignal) {
  const { animes } = await query<{ animes: Translation[] }>('searchRu', { search }, signal)
  return matchIds(search, animes)
}
