import { Backup } from '@/components/Backup'
import { Link, useSearchParams } from 'react-router-dom'
import { Trash2, Star, Minus, Plus } from 'lucide-react'
import { useT } from '@/hooks/useT'
import { useAnimeTitle } from '@/hooks/useAnimeTitle'
import { useCollection } from '@/hooks/useCollection'
import { imageSrc } from '@/lib/client'
import { useListStore } from '@/store/listStore'
import { Failure } from '@/components/Feedback'
import type { Anime, WatchStatus, ListEntry } from '@/types/anime'
const statuses: WatchStatus[] = ['watching', 'planned', 'completed', 'rewatching', 'dropped']

function Entry({ entry, anime }: { entry: ListEntry; anime?: Anime }) {
  const { updateEntry, removeFromList } = useListStore()
  const t = useT(),
    title = useAnimeTitle(anime)
  const { animeId: id, progress } = entry
  const max = anime?.episodes
  return (
    <article className="entry">
      <Link to={'/anime/' + id}>
        <img alt="" src={imageSrc(anime?.coverImage.medium)} />
      </Link>
      <div className="entry-title">
        <Link to={'/anime/' + id}>{anime ? title : '#' + id}</Link>
        <p>
          {anime &&
            [t.format[anime.format as keyof typeof t.format], anime.seasonYear].filter(Boolean).join(' · ')}
        </p>
        {max && <progress value={progress} max={max} />}
      </div>
      <div className="counter">
        <button
          aria-label={t.detail.progress + ' −'}
          disabled={!progress}
          onClick={() => updateEntry(id, { progress: progress - 1 })}
        >
          <Minus size={16} />
        </button>
        <span>
          {progress} / {max ?? '?'}
        </span>
        <button
          aria-label={t.detail.progress + ' +'}
          disabled={!!max && progress >= max}
          onClick={() => updateEntry(id, { progress: progress + 1 })}
        >
          <Plus size={16} />
        </button>
      </div>
      <label>
        <Star size={16} color="#ffcc57" />
        <select
          aria-label={t.ui('score')}
          value={entry.score ?? ''}
          onChange={(e) => updateEntry(id, { score: Number(e.target.value) || null })}
        >
          <option value="">—</option>
          {Array.from({ length: 10 }, (_, i) => (
            <option key={i} value={(i + 1) * 10}>
              {i + 1}
            </option>
          ))}
        </select>
      </label>
      <select
        aria-label={t.detail.infoStatus}
        value={entry.status}
        onChange={(e) => {
          const status = e.target.value as WatchStatus
          updateEntry(id, { status, ...(status === 'completed' && max ? { progress: max } : {}) })
        }}
      >
        {statuses.map((s) => (
          <option key={s} value={s}>
            {t.status[s]}
          </option>
        ))}
      </select>
      <button
        className="remove"
        aria-label={t.detail.removeFromList}
        onClick={() => {
          if (confirm(t.ui('remove'))) removeFromList(id)
        }}
      >
        <Trash2 size={18} />
      </button>
    </article>
  )
}

export default function MyLists() {
  const t = useT()
  const [params, setParams] = useSearchParams()
  const { entries, getByStatus } = useListStore()
  const total = Object.keys(entries).length
  const tab =
    statuses.find((s) => s === params.get('tab')) ?? statuses.find((s) => getByStatus(s).length) ?? 'watching'
  const list = getByStatus(tab)
  const { data, error, refetch, isLoading } = useCollection(list.map((e) => e.animeId))
  const info = new Map(data?.map((a) => [a.id, a]))
  return (
    <div className="shell inner-page">
      <h1>{t.lists.title}</h1>
      <p>{total ? t.lists.total(total) : t.lists.empty}</p>
      <Backup />
      <div className="tabs">
        {statuses.map((s) => (
          <button key={s} aria-pressed={tab === s} onClick={() => setParams({ tab: s }, { replace: true })}>
            {t.status[s]} <span>{getByStatus(s).length}</span>
          </button>
        ))}
      </div>
      {error && <Failure error={error} retry={refetch} />}
      {isLoading ? (
        <p role="status">{t.ui('loading')}</p>
      ) : list.length ? (
        list.map((entry) => <Entry key={entry.animeId} entry={entry} anime={info.get(entry.animeId)} />)
      ) : (
        <div className="empty">
          <h2>{t.lists.tabEmpty}</h2>
          <p>{t.lists.tabEmptyHint}</p>
          <Link className="btn-primary" to="/catalog">
            {t.lists.toCatalog}
          </Link>
        </div>
      )}
    </div>
  )
}
