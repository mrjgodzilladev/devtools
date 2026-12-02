import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react'
import {
  categoryNames,
  findTool,
  searchTools,
  type Category,
  type Tool,
  type ToolId,
} from './tools/registry'
import { loadPreferences, savePreferences, themes } from './preferences'

import { InfoPage, github } from './InfoPage'
import { Catalog } from './Catalog'

const Workspace = lazy(() => import('./tools/ToolWorkspace'))
const getRoute = () => window.location.hash.slice(1) || '/'
const toolPath = (id: ToolId) => '#/tools/' + id

export function App() {
  const [route, setRoute] = useState(getRoute)
  const [preferences, setPreferences] = useState(loadPreferences)
  const [category, setCategory] = useState<Category | 'all'>('all')
  const [query, setQuery] = useState('')
  const [paletteQuery, setPaletteQuery] = useState('')
  const [feedback, setFeedback] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const paletteField = useRef<HTMLInputElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const timer = useRef<number>(undefined)
  const previousRoute = useRef(route)
  const { language, theme, favorites, recent } = preferences
  const locale = language === 'pt' ? 1 : 0
  const t = (en: string, pt: string) => (locale ? pt : en)
  const active = route.startsWith('/tools/')
    ? findTool(route.slice(7))
    : undefined
  const home = route === '/'
  const catalog = route === '/tools'
  const favoritesPage = route === '/favorites'
  const toolsVisible = home || catalog || favoritesPage
  const shortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'
  const filtered = searchTools(query, category).filter(
    (tool) => !favoritesPage || favorites.includes(tool.id),
  )
  const paletteTools = searchTools(paletteQuery)

  useEffect(() => {
    const change = () => {
      setRoute(getRoute())
      setCategory('all')
      setQuery('')
      setFeedback('')
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])

  useEffect(() => {
    if (previousRoute.current !== route) {
      previousRoute.current = route
      window.scrollTo(0, 0)
      heading.current?.focus({ preventScroll: true })
    }
  }, [route])

  useEffect(() => {
    document.documentElement.lang = language === 'pt' ? 'pt-BR' : 'en'
    document.documentElement.dataset.theme = theme
    savePreferences(preferences)
  }, [preferences, language, theme])

  useEffect(() => {
    if (!active) return
    const id = active.id
    setPreferences((previous) =>
      previous.recent[0] === id
        ? previous
        : {
            ...previous,
            recent: [
              id,
              ...previous.recent.filter((item) => item !== id),
            ].slice(0, 6),
          },
    )
  }, [active])

  useEffect(() => {
    document.title = active
      ? active.name[locale] + ' · DevTools'
      : 'DevTools — ' +
        (locale
          ? 'Bancada local para desenvolvimento'
          : 'A local developer workbench')
  }, [active, locale])

  function openPalette() {
    if (dialog.current?.open) return
    setPaletteQuery('')
    dialog.current?.showModal()
    paletteField.current?.focus()
  }

  useEffect(() => {
    function keydown(event: globalThis.KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        openPalette()
      }
    }
    window.addEventListener('keydown', keydown)
    return () => {
      window.removeEventListener('keydown', keydown)
      window.clearTimeout(timer.current)
    }
  }, [])

  function favorite(id: ToolId) {
    setPreferences((previous) => ({
      ...previous,
      favorites: previous.favorites.includes(id)
        ? previous.favorites.filter((item) => item !== id)
        : [...previous.favorites, id],
    }))
  }

  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value)
      setFeedback(t('Copied.', 'Copiado.'))
    } catch {
      setFeedback(
        t(
          'Clipboard unavailable. Copy the result manually.',
          'Área de transferência indisponível. Copie o resultado manualmente.',
        ),
      )
    }
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setFeedback(''), 4_000)
  }

  function navigatePalette(event: KeyboardEvent<HTMLDialogElement>) {
    const links = Array.from(
      dialog.current?.querySelectorAll<HTMLAnchorElement>('.palette-link') ??
        [],
    )
    if (!links.length) return
    const current = links.indexOf(document.activeElement as HTMLAnchorElement)
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      links[Math.min(current + 1, links.length - 1)]?.focus()
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      if (current <= 0) paletteField.current?.focus()
      else links[current - 1].focus()
    } else if (event.key === 'Enter' && event.target === paletteField.current) {
      event.preventDefault()
      links[0].click()
    }
  }

  function star(tool: Tool) {
    const saved = favorites.includes(tool.id)
    const action = t('Favorite', 'Favoritar') + ' ' + tool.name[locale]
    const hint = saved
      ? t('Remove from favorites', 'Remover das favoritas')
      : action
    return (
      <button
        type="button"
        className="star"
        aria-pressed={saved}
        aria-label={action}
        title={hint}
        onClick={() => favorite(tool.id)}
      >
        {saved ? '★' : '☆'}
      </button>
    )
  }

  function nav(path: string, icon: string, label: string) {
    return (
      <a
        href={'#' + path}
        aria-current={
          route === path || (home && path === '/tools') ? 'page' : undefined
        }
      >
        <span aria-hidden="true">{icon}</span>
        {label}
      </a>
    )
  }

  return (
    <div className="shell">
      <a
        className="skip"
        href="#main"
        onClick={(event) => {
          event.preventDefault()
          heading.current?.focus()
        }}
      >
        {t('Skip to content', 'Ir para o conteúdo')}
      </a>
      <aside className="sidebar">
        <a className="brand" href="#/">
          <img src={'./mark.svg'} alt="" width="30" height="30" />
          <span>DevTools</span>
        </a>
        <nav aria-label={t('Main navigation', 'Navegação principal')}>
          {nav('/tools', '⊞', t('Tools', 'Ferramentas'))}
          {nav('/favorites', '☆', t('Favorites', 'Favoritas'))}
        </nav>
        {recent.length > 0 && (
          <nav
            className="recent"
            aria-label={t('Recently used', 'Usadas recentemente')}
          >
            <p>{t('Recent', 'Recentes')}</p>
            {recent
              .map((id) => {
                const tool = findTool(id)!
                return nav('/tools/' + id, tool.icon, tool.name[locale])
              })
              .map((link, index) => (
                <div key={recent[index]}>{link}</div>
              ))}
          </nav>
        )}
      </aside>
      <div className="surface">
        <header className="topbar">
          <button type="button" className="command" onClick={openPalette}>
            <span className="search-icon" aria-hidden="true" />
            {t('Jump to a tool', 'Abrir ferramenta')} <kbd>{shortcut}</kbd>
          </button>
          <div className="preferences">
            <select
              aria-label={t('Language', 'Idioma')}
              value={language}
              onChange={(event) =>
                setPreferences({
                  ...preferences,
                  language: event.target.value === 'pt' ? 'pt' : 'en',
                })
              }
            >
              <option value="en">English</option>
              <option value="pt">Português</option>
            </select>
            <select
              aria-label={t('Theme', 'Tema')}
              value={theme}
              onChange={(event) => {
                const value = themes.find((item) => item === event.target.value)
                if (value) setPreferences({ ...preferences, theme: value })
              }}
            >
              <option value="system">{t('System', 'Sistema')}</option>
              <option value="dark">{t('Dark', 'Escuro')}</option>
              <option value="light">{t('Light', 'Claro')}</option>
            </select>
          </div>
        </header>
        <main id="main" className="content">
          {toolsVisible && (
            <Catalog
              heading={heading}
              language={language}
              favoritesPage={favoritesPage}
              tools={filtered}
              category={category}
              setCategory={setCategory}
              query={query}
              setQuery={setQuery}
              favoriteButton={star}
              hasFavorites={favorites.length > 0}
            />
          )}
          {active && (
            <>
              <div className="crumb">
                <a href="#/tools">{t('Tools', 'Ferramentas')}</a>
                <span aria-hidden="true">/</span>
                {categoryNames[active.category][locale]}
              </div>
              <div className="tool-title">
                <div className="tool-name">
                  <span className="tool-icon" aria-hidden="true">
                    {active.icon}
                  </span>
                  <h1 tabIndex={-1} ref={heading}>
                    {active.name[locale]}
                  </h1>
                </div>
                {star(active)}
              </div>
              <Suspense
                fallback={
                  <p role="status">
                    {t('Loading tool…', 'Carregando ferramenta…')}
                  </p>
                }
              >
                <Workspace
                  key={active.id + language}
                  id={active.id}
                  language={language}
                  copy={copy}
                  feedback={feedback}
                />
              </Suspense>
            </>
          )}
          {!active && !toolsVisible && (
            <InfoPage
              route={route}
              language={language}
              heading={heading}
              clearHistory={() => {
                setPreferences((previous) => ({
                  ...previous,
                  favorites: [],
                  recent: [],
                }))
                setFeedback(
                  t(
                    'Favorites and recent tools cleared.',
                    'Favoritas e recentes limpas.',
                  ),
                )
              }}
            />
          )}
          {!active && (
            <div className="toast" role="status">
              {feedback}
            </div>
          )}
          <footer>
            <nav
              className="project-links"
              aria-label={t('Project information', 'Informações do projeto')}
            >
              {nav('/shortcuts', '⌘', t('Shortcuts', 'Atalhos'))}
              {nav('/privacy', '◇', t('Privacy', 'Privacidade'))}
              {nav('/about', 'ⓘ', t('About', 'Sobre'))}
              <a href={github}>
                <span aria-hidden="true">↗</span>GitHub
              </a>
            </nav>
            <a href="#/privacy">
              <span className="status-dot" aria-hidden="true" />
              {t('Local processing', 'Processamento local')}
            </a>
          </footer>
        </main>
      </div>
      <dialog
        ref={dialog}
        className="palette"
        aria-label={t('Command palette', 'Paleta de comandos')}
        onKeyDown={navigatePalette}
      >
        <div className="palette-head">
          <input
            ref={paletteField}
            type="search"
            aria-label={t('Search tools', 'Pesquisar ferramentas')}
            placeholder={t('Find a tool…', 'Buscar ferramenta…')}
            value={paletteQuery}
            onChange={(event) =>
              setPaletteQuery(event.target.value.slice(0, 120))
            }
          />
          <button onClick={() => dialog.current?.close()}>
            {t('Close', 'Fechar')}
          </button>
        </div>
        <div className="palette-results">
          {paletteTools.map((tool) => (
            <a
              key={tool.id}
              href={toolPath(tool.id)}
              className="palette-link"
              onClick={() => dialog.current?.close()}
            >
              <span className="tool-icon" aria-hidden="true">
                {tool.icon}
              </span>
              {tool.name[locale]}
              <span aria-hidden="true">↵</span>
            </a>
          ))}
          {!paletteTools.length && (
            <p className="empty" role="status">
              {t('No matching tools.', 'Nenhuma ferramenta encontrada.')}
            </p>
          )}
        </div>
      </dialog>
    </div>
  )
}
