import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { api, cached, imageUrl } from '../api.mjs'
import { matchIds } from '../src/lib/search.mjs'
import { favoriteGenres } from '../src/lib/recommend.mjs'
import { operations } from '../src/lib/operations.mjs'

test('the same in-flight query is shared and the response is reused', async () => {
  let calls = 0
  const load = async () => ++calls
  assert.deepEqual(await Promise.all([cached('a', load, 5000), cached('a', load, 5000)]), [1, 1])
  assert.equal(await cached('a', load, 5000), 1)
})
test('an error does not poison the cache or leave a pending request', async () => {
  await assert.rejects(
    cached(
      'b',
      async () => {
        throw new Error('timeout')
      },
      5000,
    ),
  )
  assert.equal(await cached('b', async () => 'ok', 5000), 'ok')
})
test('images use only AniList CDN paths', () => {
  assert.equal(
    imageUrl('/api/image/s4/file/anilistcdn/media/anime/banner/50-A9.jpg'),
    'https://s4.anilist.co/file/anilistcdn/media/anime/banner/50-A9.jpg',
  )
  assert.equal(imageUrl('/api/image/s4/file/anilistcdn/../other.jpg'), null)
  assert.equal(imageUrl('/api/image/s4/file/anilistcdn/media/script.svg'), null)
})
test('unknown operations, invalid JSON and unbounded queries are rejected', async (t) => {
  const server = createServer((req, res) => api(req, res, () => res.end()))
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())
  const call = (op, body) =>
    fetch('http://127.0.0.1:' + server.address().port + '/api/' + op, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body,
    })
  assert.equal((await call('unknown', '{}')).status, 404)
  assert.equal((await call('list', 'broken')).status, 400)
  assert.equal((await call('list', '{"perPage":100}')).status, 400)
})
test('multi-word Russian search drops partial matches, accepts ё and removes duplicates', () => {
  assert.deepEqual(
    matchIds('черный клевер', [
      { id: '12', russian: 'Чёрный клевер' },
      { id: '4', russian: 'Чёрный кот' },
      { id: 12, russian: 'Чёрный клевер' },
    ]),
    [12],
  )
  assert.deepEqual(matchIds('алиас', [{ id: '8', russian: 'Название' }]), [8])
})
test('genres reflect scores and rewatching, without dropped titles', () => {
  const items = [
    { id: 1, genres: ['Drama'] },
    { id: 2, genres: ['Comedy'] },
    { id: 3, genres: ['Action'] },
  ]
  assert.deepEqual(
    favoriteGenres(items, {
      1: { score: 90, status: 'rewatching' },
      2: { score: 40, status: 'planned' },
      3: { score: 100, status: 'dropped' },
    }),
    ['Drama', 'Comedy'],
  )
  assert.match(operations.list, /id_not_in:\$exclude/)
})

import { exportList, readList } from '../src/lib/backup.mjs'
test('a backup preserves scores, progress and added dates', () => {
  const entries = { 42: { animeId: 42, score: 80, progress: 15, status: 'watching', addedAt: 12345 } }
  assert.deepEqual(readList(exportList(entries)), entries)
})
test('malformed backups are rejected in their entirety', () => {
  assert.throws(() => readList('{"format":"AniTrack","version":1,"entries":[{}]}'))
  assert.throws(() =>
    readList(exportList({ 4: { animeId: 4, score: 900, progress: 1, addedAt: 1234, status: 'watching' } })),
  )
})
