import {
  lazy,
  useId,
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
import {
  defaultPreferences,
  loadPreferences,
  layoutLimit,
  layoutName,
  layoutNameLimit,
  loadStudioPreferences,
  savePreferences,
  saveStudioPreferences,
  themes,
} from './preferences'
import { operations, pipelineLimit, type Stage } from './studio/operations'

import { InfoPage, github } from './InfoPage'
import { Catalog } from './Catalog'

const ToolTab = lazy(() => import('./studio/ToolTab'))
const Pipeline = lazy(() => import('./studio/Pipeline'))
const DataStudio = lazy(() => import('./studio/DataStudio'))
const DiffStudio = lazy(() => import('./studio/DiffStudio'))
const modules = [
  ['/workspace', '▤', 'Workspace', 'Workspace'],
  ['/data', '{}', 'Data Studio', 'Data Studio'],
  ['/pipeline', '⊸', 'Pipeline Studio', 'Pipeline Studio'],
  ['/diff', '±', 'Diff Studio', 'Diff Studio'],
  ['/privacy', '◇', 'Privacy Center', 'Central de privacidade'],
  ['/settings', '⚙', 'Settings', 'Configurações'],
] as const
type Tab = { key: number; id: ToolId; input: string }
const getRoute = () => window.location.hash.slice(1) || '/'
const toolPath = (id: ToolId) => '#/tools/' + id

export function App() {
  const [route, setRoute] = useState(getRoute)
  const [preferences, setPreferences] = useState(loadPreferences)
  const [studio, setStudio] = useState(loadStudioPreferences)
  const [layoutDraft, setLayoutDraft] = useState('')
  const [layoutSelection, setLayoutSelection] = useState('')
  const [tabs, setTabs] = useState<Tab[]>([])
  const counter = useRef(0)
  const [selected, setSelected] = useState<number>()
  const [pipelineInput, setPipelineInput] = useState('')
  const [pipelineRevision, setPipelineRevision] = useState(0)
  const [pipelineInitial, setPipelineInitial] = useState<Stage[]>([])
  const [left, setLeft] = useState('')
  const [right, setRight] = useState('')
  const [nextDiffSide, setNextDiffSide] = useState<'left' | 'right'>('left')
  const [visited, setVisited] = useState<string[]>([route])
  const [generation, setGeneration] = useState(0)
  const [tabTool, setTabTool] = useState<ToolId>('json')
  const studioTabsId = useId()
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
  const toolsVisible = catalog || favoritesPage
  const module = modules.find(([path]) => path === route)
  const currentTab = active
    ? [...tabs].reverse().find((tab) => tab.id === active.id)
    : route === '/workspace'
      ? tabs.find((tab) => tab.key === selected)
      : undefined
  const normalized = paletteQuery
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .trim()
    .toLowerCase()
  const matches = (...values: string[]) =>
    values
      .join(' ')
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .includes(normalized)
  const visibleModules = modules.filter(([, , en, pt]) => matches(en, pt))
  const visibleOperations = normalized
    ? operations.filter((operation) => matches(operation.id, ...operation.name))
    : []
  const visibleRecipes = studio.recipes.filter((recipe) =>
    matches(
      'recipe receita ' + recipe.id,
      ...recipe.stages.map((stage) => stage.id),
    ),
  )
  const shortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'
  const filtered = searchTools(query, category).filter(
    (tool) => !favoritesPage || favorites.includes(tool.id),
  )
  const paletteTools = searchTools(paletteQuery)
  const showPaletteLinks =
    paletteTools.length +
    visibleModules.length +
    visibleOperations.length +
    visibleRecipes.length

  useEffect(() => {
    setVisited((previous) =>
      previous.includes(route)
        ? previous
        : [
            ...previous.filter((path) =>
              ['/pipeline', '/data', '/diff'].includes(path),
            ),
            route,
          ],
    )
  }, [route])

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
    if (active && !currentTab && getRoute() === route)
      openTab(active.id, '', false)
  }, [active, currentTab, route])

  useEffect(() => {
    document.title = active
      ? active.name[locale] + ' · DevTools'
      : 'DevTools 3 · Toolset Consolidation'
  }, [active, locale])

  function openPalette() {
    if (dialog.current?.open) return
    setPaletteQuery('')
    dialog.current?.showModal()
    paletteField.current?.focus()
  }

  useEffect(() => {
    function keydown(event: globalThis.KeyboardEvent) {
      if (event.isComposing || event.defaultPrevented) return
      if (
        event.target instanceof HTMLElement &&
        (event.target.isContentEditable ||
          ['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName))
      )
        return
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

  function openTab(id: ToolId, input = '', navigate = true) {
    if (tabs.length >= 12) {
      if (navigate)
        setFeedback(
          t(
            'Close a tab before opening another.',
            'Feche uma aba antes de abrir outra.',
          ),
        )
      return
    }
    const key = ++counter.current
    setTabs((previous) =>
      previous.length < 12 ? [...previous, { key, id, input }] : previous,
    )
    setSelected(key)
    if (navigate) window.location.hash = '/workspace'
  }

  function closeTab(key: number) {
    const index = tabs.findIndex((tab) => tab.key === key)
    const remaining = tabs.filter((tab) => tab.key !== key)
    setTabs(remaining)
    if (currentTab?.key === key || selected === key) {
      setSelected((remaining[index] ?? remaining.at(-1))?.key)
      window.location.hash = '/workspace'
    }
    requestAnimationFrame(() =>
      document
        .getElementById(studioTabsId)
        ?.querySelector<HTMLElement>('[aria-current="true"], button')
        ?.focus(),
    )
  }

  function clearWorkspace() {
    setTabs([])
    setLayoutDraft('')
    setSelected(undefined)
    setPipelineInput('')
    setPipelineInitial([])
    setPipelineRevision((value) => value + 1)
    setLeft('')
    setRight('')
    setNextDiffSide('left')
    setGeneration((value) => value + 1)
    if (active) window.location.hash = '/workspace'
    setFeedback(t('Workspace cleared.', 'Workspace limpo.'))
  }

  function updateStudio(next: typeof studio) {
    if (!saveStudioPreferences(next)) {
      setFeedback(
        t(
          'Browser storage is unavailable.',
          'O armazenamento do navegador está indisponível.',
        ),
      )
      return false
    }
    setStudio(next)
    return true
  }

  function transfer(value: string, target: string) {
    if (value.length > pipelineLimit) {
      setFeedback(
        t(
          'Result exceeds the transfer limit.',
          'O resultado excede o limite de transferência.',
        ),
      )
      return
    }
    if (target === 'pipeline') {
      setPipelineInput(value)
      window.location.hash = '/pipeline'
      return
    }
    const destination = findTool(target)
    if (destination) openTab(destination.id, value)
  }

  function openRecipe(stages: Stage[]) {
    setPipelineInitial(stages)
    setPipelineRevision((previous) => previous + 1)
    dialog.current?.close()
  }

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
          'Could not copy. Select and copy the result manually.',
          'Não deu para copiar. Selecione e copie o resultado manualmente.',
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
      <a href={'#' + path} aria-current={route === path ? 'page' : undefined}>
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
          <span>
            DevTools <small>3</small>
          </span>
        </a>
        <nav aria-label={t('Main navigation', 'Navegação principal')}>
          {nav('/', '⌂', t('Overview', 'Visão geral'))}
          {modules.slice(0, 1).map(([path, icon, en, pt]) => (
            <div key={path}>{nav(path, icon, t(en, pt))}</div>
          ))}
          {nav('/tools', '⊞', t('Tool Library', 'Biblioteca'))}
          {modules.slice(1).map(([path, icon, en, pt]) => (
            <div key={path}>{nav(path, icon, t(en, pt))}</div>
          ))}
          {nav('/favorites', '☆', t('Favorites', 'Favoritas'))}
        </nav>
        {recent.length > 0 && (
          <nav
            className="recent"
            aria-label={t('Recently used', 'Ferramentas recentes')}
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
            {t('Command Center', 'Central de comandos')} <kbd>{shortcut}</kbd>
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
          {home && (
            <section className="studio-home">
              <div className="studio-hero">
                <p className="studio-kicker">DevTools 3</p>
                <h1 ref={heading} tabIndex={-1}>
                  Developer
                  <br />
                  Productivity Studio
                </h1>
                <p>
                  {t(
                    'Open a task, transform its data and keep working locally.',
                    'Abra uma tarefa, transforme os dados e continue trabalhando localmente.',
                  )}
                </p>
                <div className="studio-actions">
                  <a className="primary" href="#/workspace">
                    {t('Open workspace', 'Abrir workspace')}
                  </a>
                  <a href="#/tools">
                    {t('Explore tool library', 'Explorar biblioteca')}
                  </a>
                </div>
              </div>
              <div className="studio-launch">
                {[
                  [
                    '/data',
                    'Data Studio',
                    t(
                      'Validate, inspect and convert structured data.',
                      'Valide, inspecione e converta dados estruturados.',
                    ),
                  ],
                  [
                    '/pipeline',
                    'Pipeline Studio',
                    t(
                      'Chain operations and save recipes.',
                      'Encadeie operações e salve receitas.',
                    ),
                  ],
                  [
                    '/diff',
                    'Diff Studio',
                    t(
                      'Review changes in text and JSON.',
                      'Revise alterações em texto e JSON.',
                    ),
                  ],
                ].map(([path, name, description]) => (
                  <a className="studio-card" href={'#' + path} key={path}>
                    <strong>{name} ↗</strong>
                    <span>{description}</span>
                  </a>
                ))}
              </div>
            </section>
          )}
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
            </>
          )}
          {module && (
            <h1 className="studio-title" tabIndex={-1} ref={heading}>
              {t(module[2], module[3])}
            </h1>
          )}
          {(active || route === '/workspace') && (
            <div className="studio-stack">
              <div className="studio-actions">
                <select
                  aria-label={t('Tool for new tab', 'Ferramenta para nova aba')}
                  value={tabTool}
                  onChange={(event) =>
                    setTabTool(findTool(event.target.value)!.id)
                  }
                >
                  {searchTools('').map((tool) => (
                    <option key={tool.id} value={tool.id}>
                      {tool.name[locale]}
                    </option>
                  ))}
                </select>
                <button
                  disabled={tabs.length >= 12}
                  onClick={() => openTab(tabTool)}
                >
                  {t('New tab', 'Nova aba')}
                </button>
                <button onClick={clearWorkspace}>
                  {t('Clear workspace', 'Limpar workspace')}
                </button>
              </div>
              {route === '/workspace' && (
                <div className="studio-actions">
                  <label>
                    {t('Layout name', 'Nome do layout')}{' '}
                    <input
                      value={layoutDraft}
                      maxLength={layoutNameLimit}
                      onChange={(event) => setLayoutDraft(event.target.value)}
                    />
                  </label>
                  <button
                    disabled={!tabs.length || !layoutName(layoutDraft)}
                    onClick={() => {
                      const name = layoutName(layoutDraft)
                      if (!name) return
                      const previous = studio.layouts.find(
                        (layout) => layout.name === name,
                      )
                      if (!previous && studio.layouts.length >= layoutLimit) {
                        setFeedback(
                          t(
                            'Saved layout limit reached.',
                            'Limite de layouts salvos atingido.',
                          ),
                        )
                        return
                      }
                      const layout = {
                        name,
                        tools: [...new Set(tabs.map((tab) => tab.id))],
                      }
                      const layouts = previous
                        ? studio.layouts.map((item) =>
                            item === previous ? layout : item,
                          )
                        : [...studio.layouts, layout]
                      if (updateStudio({ ...studio, layouts })) {
                        setLayoutDraft('')
                        setLayoutSelection(name)
                        setFeedback(
                          t(
                            'Workspace layout saved.',
                            'Configuração do workspace salva.',
                          ),
                        )
                      }
                    }}
                  >
                    {t('Save tool layout', 'Salvar ferramentas')}
                  </button>
                  <label>
                    {t('Saved layout', 'Layout salvo')}{' '}
                    <select
                      value={layoutSelection}
                      onChange={(event) =>
                        setLayoutSelection(event.target.value)
                      }
                    >
                      <option value="">
                        {t('Choose a layout', 'Escolher layout')}
                      </option>
                      {studio.layouts.map(({ name }) => (
                        <option key={name}>{name}</option>
                      ))}
                    </select>
                  </label>
                  <button
                    disabled={
                      !layoutSelection ||
                      !studio.layouts.some(
                        (item) => item.name === layoutSelection,
                      )
                    }
                    onClick={() => {
                      const layout = studio.layouts.find(
                        (item) => item.name === layoutSelection,
                      )
                      if (!layout) return
                      const ordered = layout.tools.map(
                        (id) =>
                          tabs.find((tab) => tab.id === id) ?? {
                            key: ++counter.current,
                            id,
                            input: '',
                          },
                      )
                      const extra = tabs.filter((tab) => !ordered.includes(tab))
                      if (ordered.length + extra.length > 12) {
                        setFeedback(
                          t(
                            'Close tabs to restore this layout.',
                            'Feche abas para restaurar este layout.',
                          ),
                        )
                        return
                      }
                      setTabs([...ordered, ...extra])
                      setSelected(ordered[0]?.key)
                    }}
                  >
                    {t('Restore tool layout', 'Restaurar ferramentas')}
                  </button>
                  <button
                    disabled={!layoutSelection}
                    onClick={() => {
                      if (
                        updateStudio({
                          ...studio,
                          layouts: studio.layouts.filter(
                            (item) => item.name !== layoutSelection,
                          ),
                        })
                      )
                        setLayoutSelection('')
                    }}
                  >
                    {t('Delete layout', 'Apagar layout')}
                  </button>
                </div>
              )}
              {tabs.length > 0 && (
                <nav
                  className="studio-tabs"
                  id={studioTabsId}
                  aria-label={t(
                    'Open tool tabs',
                    'Abas de ferramentas abertas',
                  )}
                >
                  {tabs.map((tab) => (
                    <div key={tab.key}>
                      <button
                        aria-current={tab.key === currentTab?.key}
                        onClick={() => {
                          setSelected(tab.key)
                          window.location.hash = '/workspace'
                        }}
                      >
                        {findTool(tab.id)!.name[locale]}
                      </button>
                      <button
                        aria-label={
                          t('Close tab ', 'Fechar aba ') +
                          findTool(tab.id)!.name[locale]
                        }
                        onClick={() => closeTab(tab.key)}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </nav>
              )}
              {!currentTab && (
                <p>
                  {tabs.length >= 12
                    ? t(
                        'Close a tab to open another.',
                        'Feche uma aba para abrir outra.',
                      )
                    : t(
                        'Open a tool to start a local task.',
                        'Abra uma ferramenta para iniciar uma tarefa local.',
                      )}
                </p>
              )}
            </div>
          )}
          <Suspense
            fallback={<p role="status">{t('Loading…', 'Carregando…')}</p>}
          >
            {tabs.map((tab) => (
              <div key={tab.key} hidden={currentTab?.key !== tab.key}>
                <ToolTab
                  id={tab.id}
                  language={language}
                  initial={tab.input}
                  copy={copy}
                  feedback={feedback}
                  transfer={transfer}
                />
              </div>
            ))}
            {(route === '/pipeline' || visited.includes('/pipeline')) && (
              <div hidden={route !== '/pipeline'}>
                <Pipeline
                  key={pipelineRevision}
                  language={language}
                  input={pipelineInput}
                  setInput={setPipelineInput}
                  recipes={studio.recipes}
                  initial={pipelineInitial}
                  copy={copy}
                  save={(stages) => {
                    if (studio.recipes.length >= 12) return false
                    let id = 1
                    while (studio.recipes.some((recipe) => recipe.id === id))
                      id++
                    return updateStudio({
                      ...studio,
                      recipes: [...studio.recipes, { id, stages }],
                    })
                  }}
                  remove={(id) => {
                    updateStudio({
                      ...studio,
                      recipes: studio.recipes.filter(
                        (recipe) => recipe.id !== id,
                      ),
                    })
                  }}
                  transfer={(value) => {
                    if (nextDiffSide === 'left') setLeft(value)
                    else setRight(value)
                    setNextDiffSide(nextDiffSide === 'left' ? 'right' : 'left')
                    window.location.hash = '/diff'
                  }}
                />
              </div>
            )}
            {(route === '/data' || visited.includes('/data')) && (
              <div hidden={route !== '/data'}>
                <DataStudio
                  key={generation}
                  language={language}
                  copy={copy}
                  transfer={(value) => transfer(value, 'pipeline')}
                />
              </div>
            )}
            {(route === '/diff' || visited.includes('/diff')) && (
              <div hidden={route !== '/diff'}>
                <DiffStudio
                  key={generation}
                  language={language}
                  left={left}
                  right={right}
                  setLeft={setLeft}
                  setRight={setRight}
                  copy={copy}
                />
              </div>
            )}
          </Suspense>
          {route === '/privacy' && (
            <section className="studio-card">
              <p>
                {t(
                  'Processing runs on this device. Editors, results and comparisons stay in memory until cleared or reloaded. The browser stores theme, language, favorites, recent tool IDs, saved tool layouts and recipe settings.',
                  'O processamento roda neste dispositivo. Editores, resultados e comparações ficam em memória até limpar ou recarregar. O navegador armazena tema, idioma, favoritas, ferramentas recentes, layouts salvos e configurações de receitas.',
                )}
              </p>
              <p>
                {t(
                  'Browser extensions, device access and clipboard history can affect privacy. Clearing the workspace releases application state from use; JavaScript memory cannot be erased on demand.',
                  'Extensões, acesso ao dispositivo e histórico da área de transferência podem afetar a privacidade. Limpar o workspace libera o estado da aplicação; a memória JavaScript não pode ser apagada sob demanda.',
                )}
              </p>
              <div className="studio-actions">
                <button onClick={clearWorkspace}>
                  {t('Clear workspace', 'Limpar workspace')}
                </button>
                <button
                  onClick={() =>
                    updateStudio({ ...studio, recipes: [] }) &&
                    setFeedback(t('Recipes deleted.', 'Receitas apagadas.'))
                  }
                >
                  {t('Delete all recipes', 'Apagar todas as receitas')}
                </button>
                <button
                  onClick={() => {
                    setPreferences(defaultPreferences())
                    updateStudio({ ...studio, layouts: [] })
                    setFeedback(
                      t('Preferences reset.', 'Preferências restauradas.'),
                    )
                  }}
                >
                  {t('Reset preferences', 'Restaurar preferências')}
                </button>
              </div>
            </section>
          )}
          {route === '/settings' && (
            <section className="studio-card">
              <p>
                {t(
                  'Choose language and theme in the toolbar. Open tabs and their values remain available when these settings change.',
                  'Escolha idioma e tema na barra superior. As abas abertas e seus valores continuam disponíveis ao alterar essas opções.',
                )}
              </p>
              <a href="#/shortcuts">
                {t('Keyboard shortcuts', 'Atalhos de teclado')}
              </a>
              <a href="#/privacy">
                {t('Manage local storage', 'Gerenciar armazenamento local')}
              </a>
            </section>
          )}
          {!active && !toolsVisible && !home && !module && (
            <InfoPage route={route} language={language} heading={heading} />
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
            aria-label={t('Search tools', 'Buscar ferramentas')}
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
          {visibleModules.map(([path, icon, en, pt]) => (
            <a
              key={path}
              className="palette-link"
              href={'#' + path}
              onClick={() => dialog.current?.close()}
            >
              <span aria-hidden="true">{icon}</span>
              {t(en, pt)}
            </a>
          ))}
          {visibleOperations.map((operation) => (
            <a
              key={operation.id}
              className="palette-link"
              href="#/pipeline"
              onClick={() =>
                openRecipe([
                  {
                    id: operation.id,
                    enabled: true,
                    option: operation.options[0] ?? '',
                  },
                ])
              }
            >
              <span aria-hidden="true">⊸</span>
              {operation.name[locale]}
            </a>
          ))}
          {visibleRecipes.map((recipe) => (
            <a
              key={recipe.id}
              className="palette-link"
              href="#/pipeline"
              onClick={() => openRecipe(recipe.stages)}
            >
              <span aria-hidden="true">▤</span>
              {t('Recipe', 'Receita')} {recipe.id}
            </a>
          ))}
          {!normalized && (
            <a
              className="palette-link"
              href="#/shortcuts"
              onClick={() => dialog.current?.close()}
            >
              <span aria-hidden="true">⌘</span>
              {t('Keyboard shortcuts', 'Atalhos de teclado')}
            </a>
          )}
          {!showPaletteLinks && (
            <p className="empty" role="status">
              {t('No tools found.', 'Nenhuma ferramenta encontrada.')}
            </p>
          )}
        </div>
      </dialog>
    </div>
  )
}
