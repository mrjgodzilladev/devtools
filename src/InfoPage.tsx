import type { Ref } from 'react'
import type { Language } from './tools/transforms'

export const github = 'https://github.com/mrjgodzilladev/devtools'

function getContent(
  route: string,
  t: (english: string, portuguese: string) => string,
) {
  if (route === '/about')
    return {
      title: t('About DevTools', 'Sobre o DevTools'),
      body: (
        <>
          <p>
            {t(
              'DevTools combines local tools, reusable recipes, and a workspace for handling developer data.',
              'O DevTools combina ferramentas locais, receitas reutilizáveis e um workspace para manipular dados.',
            )}
          </p>
          <p>
            {t(
              'An open-source project by MRJGodzilla, under the MIT license.',
              'Um projeto de código aberto de MRJGodzilla, com licença MIT.',
            )}
          </p>
          <a href={github}>
            {t('View the project on GitHub', 'Ver o projeto no GitHub')} ↗
          </a>
        </>
      ),
    }
  if (route === '/shortcuts')
    return {
      title: t('Keyboard shortcuts', 'Atalhos de teclado'),
      body: (
        <dl className="shortcuts">
          <dt>
            <kbd>Ctrl K</kbd> / <kbd>⌘ K</kbd>
          </dt>
          <dd>{t('Open the command palette', 'Abrir a paleta de comandos')}</dd>
          <dt>
            <kbd>↑</kbd> <kbd>↓</kbd>
          </dt>
          <dd>{t('Move between results', 'Percorrer os resultados')}</dd>
          <dt>
            <kbd>Enter</kbd>
          </dt>
          <dd>
            {t('Open the selected tool', 'Abrir a ferramenta selecionada')}
          </dd>
          <dt>
            <kbd>Esc</kbd>
          </dt>
          <dd>
            {t('Close the command palette', 'Fechar a paleta de comandos')}
          </dd>
        </dl>
      ),
    }
  return {
    title: t('Page not found', 'Página não encontrada'),
    body: <a href="#/tools">{t('Browse tools', 'Ver ferramentas')} →</a>,
  }
}

interface InfoProps {
  route: string
  language: Language
  heading: Ref<HTMLHeadingElement>
}

export function InfoPage({ route, language, heading }: InfoProps) {
  const { title, body } = getContent(route, (en, pt) =>
    language === 'pt' ? pt : en,
  )
  return (
    <article className="info">
      <h1 tabIndex={-1} ref={heading}>
        {title}
      </h1>
      {body}
    </article>
  )
}
