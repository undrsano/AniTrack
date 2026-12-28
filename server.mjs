import { createServer } from 'node:http'
import sirv from 'sirv'
import { api } from './api.mjs'

const files = sirv('dist', { single: true, etag: true })
const port = Number(process.env.PORT || 3000)
createServer((req, res) => api(req, res, () => files(req, res))).listen(
  port,
  process.env.HOST || '127.0.0.1',
  () => console.log('AniTrack listening on port', port),
)
