import { useState, useRef } from 'react'
import { Download, Upload } from 'lucide-react'
import { useListStore } from '@/store/listStore'
import { useT } from '@/hooks/useT'
import { exportList, readList } from '@/lib/backup.mjs'

export function Backup() {
  const t = useT(),
    file = useRef<HTMLInputElement>(null)
  const [result, setResult] = useState<number | null>(null)
  const entries = useListStore((s) => s.entries)
  function save() {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([exportList(entries)], { type: 'application/json' }))
    link.download = 'AniTrack-' + new Date().toISOString().slice(0, 10) + '.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }
  async function restore(source: File) {
    try {
      if (source.size > 2_000_000) throw new Error()
      const parsed = readList(await source.text())
      const existing = useListStore.getState().entries
      const merged = { ...parsed, ...existing }
      useListStore.setState({ entries: merged })
      setResult(Object.keys(merged).length - Object.keys(existing).length)
    } catch {
      setResult(-1)
    }
  }
  return (
    <div className="backups">
      <button className="btn-ghost" onClick={save}>
        <Download size={15} />
        {t.ui('export')}
      </button>
      <button className="btn-ghost" onClick={() => file.current?.click()}>
        <Upload size={15} />
        {t.ui('import')}
      </button>
      <input
        hidden
        ref={file}
        type="file"
        accept=".json,application/json"
        onChange={(event) => {
          const selected = event.target.files?.[0]
          if (selected) restore(selected)
          event.target.value = ''
        }}
      />
      {result !== null && (
        <span role="status">{result < 0 ? t.ui('invalid') : t.ui('imported') + ' ' + result}</span>
      )}
    </div>
  )
}
