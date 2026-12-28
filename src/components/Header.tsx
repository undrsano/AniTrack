import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Search, Menu, X } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useT } from '@/hooks/useT'
import { useDebounce } from '@/hooks/useDebounce'
import { useAnimeTitle } from '@/hooks/useAnimeTitle'
import { searchAnime } from '@/lib/anilist'
import { imageSrc } from '@/lib/client'
import { LanguageSwitcher } from './LanguageSwitcher'
import { Failure } from './Feedback'
import type { Anime } from '@/types/anime'

function Hit({ anime, close }: { anime: Anime; close: () => void }) {
  const title = useAnimeTitle(anime)
  const t = useT()
  return (
    <Link to={'/anime/' + anime.id} onClick={close} className="hit">
      <img src={imageSrc(anime.coverImage.medium)} alt="" />
      <div>
        <b>{title}</b>
        <p>
          {[t.format[anime.format as keyof typeof t.format], anime.seasonYear].filter(Boolean).join(' · ')}
        </p>
      </div>
      {anime.averageScore && <strong>★ {(anime.averageScore / 10).toFixed(1)}</strong>}
    </Link>
  )
}
export function Header() {
  const t = useT(),
    navigate = useNavigate(),
    location = useLocation()
  const [menu, setMenu] = useState(false),
    [value, setValue] = useState(''),
    [open, setOpen] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const term = useDebounce(value.trim(), 350)
  const result = useQuery({
    queryKey: ['search', term],
    queryFn: ({ signal }) => searchAnime({ query: term }, 1, 6, signal),
    enabled: open && term.length >= 2,
  })
  const links = [
    ['/', t.nav.home],
    ['/catalog', t.nav.catalog],
    ['/my-lists', t.nav.myLists],
    ['/recommendations', t.nav.recommendations],
  ]
  function close() {
    dialog.current?.close()
    setOpen(false)
    setValue('')
  }
  function show() {
    setMenu(false)
    setOpen(true)
    dialog.current?.showModal()
  }
  useEffect(() => {
    setMenu(false)
    close()
  }, [location.pathname])
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') setMenu(false)
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        show()
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  return (
    <header className="top">
      <div className="shell">
        <Link to="/" className="brand">
          <img src="/favicon.svg" alt="" />
          Ani<span>Track</span>
        </Link>
        <nav className={menu ? 'expanded' : ''}>
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end onClick={() => setMenu(false)}>
              {label}
            </NavLink>
          ))}
        </nav>
        <button className="quick" onClick={show} aria-label={t.search.placeholder}>
          <Search size={18} />
          <span>{t.search.placeholder}</span>
          <kbd>Ctrl K</kbd>
        </button>
        <LanguageSwitcher />
        <button
          className="menu"
          aria-label={t.ui('menu')}
          aria-expanded={menu}
          onClick={() => setMenu(!menu)}
        >
          {menu ? <X /> : <Menu />}
        </button>
      </div>
      <dialog
        ref={dialog}
        onClose={close}
        onClick={(e) => {
          if (e.target === dialog.current) close()
        }}
        aria-label={t.search.placeholder}
      >
        <div className="searchbox">
          <form
            onSubmit={(event) => {
              event.preventDefault()
              if (value.trim()) {
                navigate('/catalog?q=' + encodeURIComponent(value.trim()))
                close()
              }
            }}
          >
            <Search />
            <input
              autoFocus
              aria-label={t.search.placeholder}
              placeholder={t.search.placeholder}
              value={value}
              onChange={(event) => setValue(event.target.value)}
            />
            <button type="button" aria-label={t.ui('close')} onClick={close}>
              <X />
            </button>
          </form>
          {value.trim().length >= 2 &&
            (term !== value.trim() || result.isLoading ? (
              <p className="feedback">{t.ui('loading')}</p>
            ) : result.error ? (
              <Failure error={result.error} retry={result.refetch} />
            ) : result.data?.Page.media.length ? (
              <>
                {result.data.Page.media.map((anime) => (
                  <Hit key={anime.id} anime={anime} close={close} />
                ))}
                <Link className="more" to={'/catalog?q=' + encodeURIComponent(value.trim())} onClick={close}>
                  {t.search.showAll}
                </Link>
              </>
            ) : (
              <p className="feedback">{t.catalog.noResults}</p>
            ))}
        </div>
      </dialog>
    </header>
  )
}
