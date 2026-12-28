import { memo } from 'react'
import { Link } from 'react-router-dom'
import { Bookmark, BookmarkCheck, Star, Plus, Check } from 'lucide-react'
import { useListStore } from '@/store/listStore'
import { useAnimeTitle } from '@/hooks/useAnimeTitle'
import { useT } from '@/hooks/useT'
import { imageSrc } from '@/lib/client'
import type { Anime } from '@/types/anime'

export function Save({ anime, compact = false }: { anime: Anime; compact?: boolean }) {
  const t = useT()
  const entry = useListStore((s) => s.entries[anime.id])
  const add = useListStore((s) => s.addToList)
  const label = entry ? t.detail.inList : t.detail.addToList
  const cls = compact ? 'save' : 'btn-ghost'
  if (entry)
    return (
      <Link className={cls + ' saved'} aria-label={label} title={label} to={'/my-lists?tab=' + entry.status}>
        {compact ? (
          <BookmarkCheck size={18} />
        ) : (
          <>
            <Check size={18} />
            {label}
          </>
        )}
      </Link>
    )
  return (
    <button aria-label={label} title={label} onClick={() => add(anime.id, 'planned')} className={cls}>
      {compact ? (
        <Bookmark size={18} />
      ) : (
        <>
          <Plus size={18} />
          {label}
        </>
      )}
    </button>
  )
}

export const AnimeCard = memo(function AnimeCard({
  anime,
  view = 'grid',
}: {
  anime: Anime
  view?: 'grid' | 'list'
}) {
  const t = useT(),
    title = useAnimeTitle(anime)
  const entry = useListStore((s) => s.entries[anime.id])
  return (
    <article className={'anime-card ' + (view === 'list' ? 'horizontal' : '')}>
      <Link to={'/anime/' + anime.id} title={title}>
        <div className="cover">
          <img loading="lazy" src={imageSrc(anime.coverImage.large)} alt="" />
          {!!anime.averageScore && (
            <span className="rating">
              <Star size={13} fill="currentColor" />
              {(anime.averageScore / 10).toFixed(1)}
            </span>
          )}
          {entry && (
            <span className="progress">
              {t.detail.progress} {entry.progress} / {anime.episodes || '?'}
            </span>
          )}
        </div>
        <div className="caption">
          <h3>{title}</h3>
          <p>
            {[
              t.format[anime.format as keyof typeof t.format],
              anime.seasonYear,
              anime.episodes ? t.detail.episodes(anime.episodes) : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
          {view === 'list' && <p>{anime.genres.map(t.genre).join(' · ')}</p>}
        </div>
      </Link>
      <Save anime={anime} compact />
    </article>
  )
})
