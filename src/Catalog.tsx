import type { ReactNode, Ref } from 'react'
import {
  categories,
  categoryNames,
  type Category,
  type Tool,
} from './tools/registry'
import type { Language } from './tools/transforms'

interface Props {
  heading: Ref<HTMLHeadingElement>
  language: Language
  favoritesPage: boolean
  tools: Tool[]
  category: Category | 'all'
  setCategory: (value: Category | 'all') => void
  query: string
  setQuery: (value: string) => void
  favoriteButton: (tool: Tool) => ReactNode
  hasFavorites: boolean
}

export function Catalog({
  heading,
  language,
  favoritesPage,
  tools,
  category,
  setCategory,
  query,
  setQuery,
  favoriteButton,
  hasFavorites,
}: Props) {
  const locale = language === 'pt' ? 1 : 0
  const t = (en: string, pt: string) => (locale ? pt : en)
  return (
    <section className="catalog" aria-labelledby="catalog-title">
      <div className="catalog-heading">
        <h1 id="catalog-title" tabIndex={-1} ref={heading}>
          {favoritesPage
            ? t('Favorites', 'Favoritas')
            : t('All tools', 'Todas as ferramentas')}
        </h1>
        <div className="catalog-search">
          <span className="search-icon" aria-hidden="true" />
          <input
            type="search"
            aria-label={t('Search tools', 'Buscar ferramentas')}
            placeholder={t('Search tools…', 'Buscar ferramentas…')}
            value={query}
            onChange={(event) => setQuery(event.target.value.slice(0, 120))}
          />
        </div>
      </div>
      <div
        className="filters"
        role="group"
        aria-label={t('Categories', 'Categorias')}
      >
        <button
          aria-pressed={category === 'all'}
          onClick={() => setCategory('all')}
        >
          {t('All', 'Todas')}
        </button>
        {categories.map((key) => (
          <button
            key={key}
            aria-pressed={category === key}
            onClick={() => setCategory(key)}
          >
            {categoryNames[key][locale]}
          </button>
        ))}
      </div>
      {tools.length ? (
        <div className="tool-index">
          {categories.map((key) => {
            const entries = tools.filter((tool) => tool.category === key)
            if (!entries.length) return null
            return (
              <section
                className="tool-group"
                key={key}
                aria-labelledby={'group-' + key}
              >
                <h2 id={'group-' + key}>{categoryNames[key][locale]}</h2>
                <ul>
                  {entries.map((tool) => (
                    <li className="tool-entry" key={tool.id}>
                      <a href={'#/tools/' + tool.id}>
                        <span className="tool-icon" aria-hidden="true">
                          {tool.icon}
                        </span>
                        <span className="entry-text">
                          <strong>{tool.name[locale]}</strong>
                          <small>{tool.description[locale]}</small>
                        </span>
                      </a>
                      {favoriteButton(tool)}
                    </li>
                  ))}
                </ul>
              </section>
            )
          })}
        </div>
      ) : (
        <div className="catalog-empty">
          <p role="status">
            {favoritesPage && !hasFavorites
              ? t(
                  'Star a tool to find it here.',
                  'Clique na estrela de uma ferramenta para guardá-la aqui.',
                )
              : t(
                  'No tools match your search and filters.',
                  'Nenhuma ferramenta combina com a busca e os filtros.',
                )}
          </p>
          {favoritesPage && !hasFavorites ? (
            <a href="#/tools">{t('All tools', 'Todas as ferramentas')}</a>
          ) : (
            <button
              onClick={() => {
                setQuery('')
                setCategory('all')
              }}
            >
              {t('Clear filters', 'Limpar filtros')}
            </button>
          )}
        </div>
      )}
    </section>
  )
}
