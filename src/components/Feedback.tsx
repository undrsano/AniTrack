import { RefreshCw, WifiOff } from 'lucide-react'
import { useT } from '@/hooks/useT'
import { ApiError } from '@/lib/client'

export function Failure({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useT()
  return (
    <section role="alert" className="feedback">
      <WifiOff size={20} />
      <span>{t.ui(error instanceof ApiError && error.status === 429 ? 'limited' : 'unavailable')}</span>
      <button className="btn-ghost" onClick={() => retry()}>
        <RefreshCw size={15} />
        {t.ui('retry')}
      </button>
    </section>
  )
}
