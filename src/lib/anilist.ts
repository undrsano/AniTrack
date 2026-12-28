import type { Anime, AnimeDetails, AnimeSearchResult, SearchFilters } from '@/types/anime'
import { query, ApiError } from './client'
import { searchRussian } from './shikimori'

export const GENRES = [
  'Action',
  'Adventure',
  'Comedy',
  'Drama',
  'Ecchi',
  'Fantasy',
  'Horror',
  'Mahou Shoujo',
  'Mecha',
  'Music',
  'Mystery',
  'Psychological',
  'Romance',
  'Sci-Fi',
  'Slice of Life',
  'Sports',
  'Supernatural',
  'Thriller',
] as const
export const SEASONS = ['WINTER', 'SPRING', 'SUMMER', 'FALL'] as const
export const FORMATS = ['TV', 'TV_SHORT', 'MOVIE', 'OVA', 'ONA', 'SPECIAL', 'MUSIC'] as const
export const STATUSES = ['FINISHED', 'RELEASING', 'NOT_YET_RELEASED', 'CANCELLED', 'HIATUS'] as const
export const currentSeason = () => ({
  season: SEASONS[Math.floor(new Date().getMonth() / 3)],
  year: new Date().getFullYear(),
})

export async function searchAnime(
  filters: Partial<SearchFilters>,
  page = 1,
  perPage = 20,
  signal?: AbortSignal,
  ids?: number[],
  exclude?: number[],
): Promise<AnimeSearchResult> {
  const search = filters.query?.trim()
  const russian = search && /[а-яёіїєґ]/i.test(search)
  const mal = russian ? await searchRussian(search, signal) : undefined
  if (mal?.length === 0)
    return {
      Page: {
        media: [],
        pageInfo: { total: 0, currentPage: page, lastPage: page, hasNextPage: false, perPage },
      },
    }
  const data = await query<AnimeSearchResult>(
    'list',
    {
      page: mal ? 1 : page,
      perPage: mal ? 50 : perPage,
      sort: [filters.sort || (search && !mal ? 'SEARCH_MATCH' : 'POPULARITY_DESC')],
      search: mal ? undefined : search || undefined,
      mal,
      ids,
      exclude,
      genres: filters.genres?.length ? filters.genres : undefined,
      year: filters.year ?? undefined,
      season: filters.season || undefined,
      format: filters.format || undefined,
      status: filters.status || undefined,
    },
    signal,
  )
  if (!Array.isArray(data?.Page?.media) || !data.Page.pageInfo) throw new ApiError(502)
  data.Page.media = data.Page.media.filter((a) => a?.id && a.title && a.coverImage)
  // A Russian lookup contains at most 50 MAL ids. Page the actual matches,
  // rather than AniList's approximate pageInfo.total.
  if (mal) {
    const matches = data.Page.media
    if (!filters.sort) matches.sort((a, b) => mal.indexOf(a.idMal!) - mal.indexOf(b.idMal!))
    const total = matches.length
    data.Page.media = matches.slice((page - 1) * perPage, page * perPage)
    data.Page.pageInfo = {
      total,
      perPage,
      currentPage: page,
      lastPage: Math.ceil(total / perPage),
      hasNextPage: page * perPage < total,
    }
  }
  return data
}

export async function getAnimeById(id: number, signal?: AbortSignal) {
  const data = await query<{ Media: AnimeDetails }>('detail', { id }, signal)
  const anime = data.Media
  if (!anime?.id) throw new ApiError(404)
  anime.relations = {
    edges: (anime.relations?.edges ?? []).filter(
      (edge) => edge?.node?.type === 'ANIME' && !edge.node.isAdult,
    ),
  }
  anime.characters = {
    edges: (anime.characters?.edges ?? []).filter((edge) => edge?.node?.name && edge.node.image),
  }
  anime.staff = { edges: (anime.staff?.edges ?? []).filter((edge) => edge?.node?.name && edge.node.image) }
  anime.studios = { nodes: (anime.studios?.nodes ?? []).filter(Boolean) }
  anime.tags = (anime.tags ?? []).filter(Boolean)
  return data
}
export async function collection(ids: number[], signal?: AbortSignal) {
  const result: Anime[] = []
  for (let i = 0; i < ids.length; i += 50) {
    const data = await searchAnime({}, 1, 50, signal, ids.slice(i, i + 50))
    result.push(...data.Page.media)
  }
  return result
}
