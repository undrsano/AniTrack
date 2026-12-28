import { endpoint, operations } from './src/lib/operations.mjs'

// Do not forward arbitrary URLs, GraphQL documents, browser cookies or request headers.
const pending = new Map(),
  cache = new Map(),
  cooldown = new Map()
const failure = (status) => Object.assign(new Error('Request failed'), { status })

export function imageUrl(path) {
  if (!/^\/api\/image\/s[0-9]+\/file\/anilistcdn\/[\w/-]+\.(jpg|jpeg|png|webp|gif|avif)$/i.test(path))
    return null
  const [shard, ...parts] = path.slice('/api/image/'.length).split('/')
  return 'https://' + shard + '.anilist.co/' + parts.join('/')
}
async function graph(key, variables) {
  const origin = endpoint(key)
  if ((cooldown.get(origin) || 0) > Date.now()) throw failure(429)
  const res = await fetch(origin, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'user-agent': 'AniTrack/1.1 (github.com/undrsano/AniTrack)',
    },
    body: JSON.stringify({ query: operations[key], variables }),
    signal: AbortSignal.timeout(8500),
  })
  if (res.status === 429)
    cooldown.set(origin, Date.now() + 1000 * (Number(res.headers.get('retry-after')) || 20))
  if (!res.ok) throw failure(res.status)
  const json = await res.json()
  if (json.errors?.length || !json.data) throw failure(502)
  return JSON.stringify(json)
}
export async function cached(cacheKey, load, ttl) {
  let entry = cache.get(cacheKey)
  if (entry?.expires > Date.now()) return entry.value
  if (pending.has(cacheKey)) return pending.get(cacheKey)
  if (pending.size >= 30) throw failure(503)
  const request = load()
    .then((value) => {
      cache.delete(cacheKey)
      if (cache.size >= 200) cache.delete(cache.keys().next().value)
      cache.set(cacheKey, { value, expires: Date.now() + ttl })
      return value
    })
    .finally(() => pending.delete(cacheKey))
  pending.set(cacheKey, request)
  return request
}
export async function api(req, res, next) {
  if (!req.url.startsWith('/api/')) return next()
  try {
    const img = imageUrl(req.url)
    if (img && req.method === 'GET') {
      const response = await fetch(img, { redirect: 'error', signal: AbortSignal.timeout(10000) })
      const type = response.headers.get('content-type')?.split(';')[0]
      if (!response.ok || !/^image\/(jpeg|png|webp|gif|avif)$/.test(type)) throw failure(404)
      res.writeHead(200, {
        'content-type': type,
        'cache-control': 'public,max-age=604800',
        'x-content-type-options': 'nosniff',
      })
      const { Readable } = await import('node:stream')
      const body = Readable.fromWeb(response.body)
      body.on('error', () => res.destroy())
      res.on('close', () => body.destroy())
      body.pipe(res)
      return
    }
    const key = req.url.slice(5)
    if (req.method !== 'POST' || !Object.hasOwn(operations, key)) throw failure(404)
    if (!req.headers['content-type']?.startsWith('application/json')) throw failure(415)
    let input = ''
    req.setEncoding('utf8')
    for await (const part of req) {
      input += part
      if (input.length > 32768) throw failure(413)
    }
    const variables = JSON.parse(input)
    if (!variables || typeof variables !== 'object' || Array.isArray(variables)) throw failure(400)
    if (
      key === 'list' &&
      (!Number.isInteger(variables.perPage) || variables.perPage < 1 || variables.perPage > 50)
    )
      throw failure(400)
    const result = await cached(
      key + input,
      () => graph(key, variables),
      key === 'russian' ? 3600000 : 300000,
    )
    res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
    res.end(result)
  } catch (error) {
    const status =
      error.status || (error.name === 'TimeoutError' ? 504 : error instanceof SyntaxError ? 400 : 502)
    res.writeHead(status, { 'content-type': 'application/json' })
    res.end(JSON.stringify({ error: status }))
  }
}
