import { useQuery } from '@tanstack/react-query'
import { useLanguageStore } from '@/store/languageStore'
import { translate } from '@/lib/shikimori'
import type { Anime } from '@/types/anime'

type Named = Pick<Anime, 'idMal' | 'title'>

export function plainText(text?: string | null) {
  return (text ?? '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/\[spoiler[^\]]*\][\s\S]*?\[\/spoiler\]/gi, '…')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/\[\/?[a-z_]+(?:=[^\]]+)?\]/gi, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}
export function useMedia(anime?: Named & { description?: string | null }) {
  const lang = useLanguageStore((s) => s.lang)
  const mal = anime?.idMal
  const ru = useQuery({
    queryKey: ['russian', mal],
    queryFn: () => translate(mal!),
    enabled: lang === 'ru' && !!mal,
    staleTime: 3600000,
    gcTime: 3600000,
    retry: false,
  })
  const local = lang === 'ru' ? ru.data : null
  const title = anime?.title
  return {
    title:
      local?.russian ||
      (lang === 'ja' && title?.native) ||
      title?.english ||
      title?.romaji ||
      title?.native ||
      '—',
    description: plainText(local?.description || anime?.description),
    translationError: lang === 'ru' && ru.isError,
    retryTranslation: ru.refetch,
    foreign: !!anime?.description && !local?.description && lang !== 'en',
  }
}
export function useAnimeTitle(anime?: Named | null) {
  return useMedia(anime ?? undefined).title
}
