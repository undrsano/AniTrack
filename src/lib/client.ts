import { endpoint, operations } from './operations.mjs'

export class ApiError extends Error {
  constructor(public status: number) {
    super(String(status))
  }
}
const direct = import.meta.env.VITE_STATIC === 'true'

export function imageSrc(url?: string | null) {
  if (!url) return '/poster.svg'
  return direct
    ? url
    : url.replace(/^https:\/\/(s\d+)\.anilist\.co\/file\/anilistcdn\//, '/api/image/$1/file/anilistcdn/')
}

export async function query<T>(
  key: keyof typeof operations,
  variables: Record<string, unknown>,
  signal?: AbortSignal,
): Promise<T> {
  const controller = new AbortController()
  const abort = () => controller.abort()
  if (signal?.aborted) abort()
  signal?.addEventListener('abort', abort)
  const timer = setTimeout(abort, 11000)
  try {
    const response = await fetch(direct ? endpoint(key) : '/api/' + key, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(direct ? { query: operations[key], variables } : variables),
      signal: controller.signal,
    })
    if (!response.ok) throw new ApiError(response.status)
    const json = await response.json()
    if (json.errors?.length || !json.data) throw new ApiError(json.errors?.[0]?.status ?? 502)
    return json.data
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', abort)
  }
}
