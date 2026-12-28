import { useQuery } from '@tanstack/react-query'
import { collection } from '@/lib/anilist'
export function useCollection(ids: number[]) {
  return useQuery({
    queryKey: ['collection', ids],
    queryFn: ({ signal }) => collection(ids, signal),
    enabled: ids.length > 0,
  })
}
