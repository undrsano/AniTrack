import { Link } from 'react-router-dom'
import { useInfiniteQuery } from '@tanstack/react-query'
import { searchAnime } from '@/lib/anilist'
import { favoriteGenres } from '@/lib/recommend.mjs'
import { useListStore } from '@/store/listStore'
import { AnimeCard } from '@/components/AnimeCard'
import { Failure } from '@/components/Feedback'
import { useCollection } from '@/hooks/useCollection'
import { useT } from '@/hooks/useT'

export default function Recommendations() {
  const t = useT()
  const entries = useListStore((s) => s.entries)
  const exclude = Object.keys(entries).map(Number)
  const ids = exclude.filter((id) => entries[id].status !== 'dropped')
  const collection = useCollection(ids)
  const genres: string[] = favoriteGenres(collection.data ?? [], entries)
  const q = useInfiniteQuery({
    queryKey: ['recommendations', genres, exclude],
    queryFn: ({ pageParam, signal }) =>
      searchAnime({ genres, sort: 'SCORE_DESC' }, pageParam, 24, signal, undefined, exclude),
    initialPageParam: 1,
    enabled: !!collection.data,
    getNextPageParam: (last) =>
      last.Page.pageInfo.hasNextPage ? last.Page.pageInfo.currentPage + 1 : undefined,
  })
  const items = Array.from(
    new Map(q.data?.pages.flatMap((page) => page.Page.media.map((a) => [a.id, a] as const))).values(),
  ).filter((a) => !entries[a.id])
  return (
    <div className="shell inner-page">
      <h1>{t.recs.title}</h1>
      {!ids.length ? (
        <div className="empty">
          <p>{t.recs.emptyHint}</p>
          <Link className="btn-primary" to="/catalog">
            {t.recs.toCatalog}
          </Link>
        </div>
      ) : (
        <>
          <p>{t.recs.based(ids.length)}</p>
          {genres.length > 0 && (
            <div className="tabs">
              {genres.map((g) => (
                <Link className="btn-ghost" key={g} to={'/catalog?genre=' + encodeURIComponent(g)}>
                  {t.genre(g)}
                </Link>
              ))}
            </div>
          )}
          {collection.error && <Failure error={collection.error} retry={collection.refetch} />}
          {(collection.isLoading || q.isLoading) && <p>{t.ui('loading')}</p>}
          <div className="posters">
            {items.map((a) => (
              <AnimeCard key={a.id} anime={a} />
            ))}
          </div>
          {q.error ? (
            <Failure error={q.error} retry={items.length ? q.fetchNextPage : q.refetch} />
          ) : q.hasNextPage ? (
            <button
              disabled={q.isFetchingNextPage}
              className="btn-ghost mt-8"
              onClick={() => q.fetchNextPage()}
            >
              {t.ui(q.isFetchingNextPage ? 'loading' : 'load')}
            </button>
          ) : (
            q.data && !items.length && <p>{t.catalog.noResults}</p>
          )}
        </>
      )}
    </div>
  )
}
