import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, ArrowRight, Flame, Star } from 'lucide-react'
import { searchAnime, currentSeason } from '@/lib/anilist'
import { imageSrc } from '@/lib/client'
import { useT } from '@/hooks/useT'
import { useMedia } from '@/hooks/useAnimeTitle'
import { useListStore } from '@/store/listStore'
import { AnimeCard, Save } from '@/components/AnimeCard'
import { Failure } from '@/components/Feedback'
import { SkeletonCard } from '@/components/ui/SkeletonCard'
import { useCollection } from '@/hooks/useCollection'
import type { Anime, SearchFilters } from '@/types/anime'

function Spotlight({ items }: { items: Anime[] }) {
  const t = useT(),
    [current, set] = useState(0)
  const index = current % items.length,
    anime = items[index]
  const media = useMedia(anime)
  return (
    <section className="feature" aria-label={t.home.trending}>
      <img
        className="banner"
        key={anime.id}
        alt=""
        src={imageSrc(anime.bannerImage || anime.coverImage.extraLarge)}
      />
      <div className="shell">
        <div className="feature-content">
          <span className="trend">
            <Flame size={17} fill="currentColor" /> {t.home.trending} <b>#{index + 1}</b>
          </span>
          <h1 title={media.title}>{media.title}</h1>
          <div className="facts">
            {!!anime.averageScore && (
              <strong>
                <Star size={16} fill="currentColor" />
                {(anime.averageScore / 10).toFixed(1)}
              </strong>
            )}
            {anime.seasonYear && <span>{anime.seasonYear}</span>}
            <span>{t.format[anime.format as keyof typeof t.format]}</span>
            <span>{anime.genres.slice(0, 3).map(t.genre).join(' · ')}</span>
          </div>
          {media.description && <p lang={media.foreign ? 'en' : t.lang}>{media.description}</p>}
          {media.translationError && (
            <button className="text-sm text-white/80 pt-2" onClick={() => media.retryTranslation()}>
              {t.ui('missing')} · {t.ui('retry')}
            </button>
          )}
          <div className="actions">
            <Link to={'/anime/' + anime.id} className="btn-primary">
              {t.detail.moreDetails}
              <ArrowRight size={18} />
            </Link>
            <Save anime={anime} />
          </div>
        </div>
        <div className="controls">
          <button aria-label={t.ui('prev')} onClick={() => set((index + items.length - 1) % items.length)}>
            <ChevronLeft />
          </button>
          {items.map((item, i) => (
            <button
              key={item.id}
              className="dot"
              aria-label={t.home.trending + ' ' + (i + 1)}
              aria-pressed={i === index}
              onClick={() => set(i)}
            />
          ))}
          <button aria-label={t.ui('next')} onClick={() => set((index + 1) % items.length)}>
            <ChevronRight />
          </button>
        </div>
      </div>
    </section>
  )
}

function Row({ title, href, items }: { title: string; href: string; items?: Anime[] }) {
  const t = useT()
  return (
    <section className="shelf shell">
      <div className="heading">
        <h2>{title}</h2>
        <Link to={href}>
          {t.home.watchAll}
          <ChevronRight size={18} />
        </Link>
      </div>
      <div className="posters">
        {items
          ? items.map((anime) => <AnimeCard key={anime.id} anime={anime} />)
          : Array.from({ length: 6 }, (_, i) => <SkeletonCard key={i} />)}
      </div>
    </section>
  )
}
function Feed({ title, filters, href }: { title: string; filters: Partial<SearchFilters>; href: string }) {
  const result = useQuery({
    queryKey: ['home', filters],
    queryFn: ({ signal }) => searchAnime(filters, 1, 6, signal),
  })
  if (result.error) return <Failure error={result.error} retry={result.refetch} />
  return <Row title={title} href={href} items={result.data?.Page.media} />
}
function Continue() {
  const t = useT()
  const entries = useListStore((s) => s.entries)
  const ids = Object.values(entries)
    .filter((e) => ['watching', 'rewatching'].includes(e.status))
    .sort((a, b) => b.addedAt - a.addedAt)
    .slice(0, 6)
    .map((e) => e.animeId)
  const { data } = useCollection(ids)
  return data?.length ? (
    <Row title={t.ui('continue')} href={'/my-lists?tab=' + entries[ids[0]].status} items={data} />
  ) : null
}
export default function Home() {
  const t = useT()
  const { data, error, refetch } = useQuery({
    queryKey: ['trending'],
    queryFn: ({ signal }) => searchAnime({ sort: 'TRENDING_DESC' }, 1, 6, signal),
  })
  const items = data?.Page.media
  const season = currentSeason()
  return (
    <div className="home">
      {error ? (
        <Failure error={error} retry={refetch} />
      ) : items?.length ? (
        <Spotlight items={items} />
      ) : !items ? (
        <div className="feature shimmer" />
      ) : null}
      <Continue />
      {!error && <Row title={t.home.trending} href="/catalog?sort=TRENDING_DESC" items={items} />}
      <Feed
        title={t.home.thisSeason}
        filters={season}
        href={'/catalog?season=' + season.season + '&year=' + season.year}
      />
      <Feed title={t.home.mostPopular} filters={{}} href="/catalog" />
    </div>
  )
}
