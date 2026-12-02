import type { Ref } from 'react'
import type { Language } from './tools/transforms'

export const github = 'https://github.com/mrjgodzilladev/devtools'

function getContent(
  route: string,
  t: (english: string, portuguese: string) => string,
  clearHistory: () => void,
) {
  if (route === '/about')
    return {
      title: t('About DevTools', 'Sobre o DevTools'),
      body: (
        <>
          <p>
            {t(
              'DevTools brings everyday developer tools into one browser workspace.',
              'O DevTools reúne ferramentas de desenvolvimento em uma bancada no navegador.',
            )}
          </p>
          <p>
            {t(
              'Created by MRJGodzilla and released under the MIT license.',
              'Criado por MRJGodzilla e distribuído sob a licença MIT.',
            )}
          </p>
          <a href={github}>
            {t('View the project on GitHub', 'Ver o projeto no GitHub')} ↗
          </a>
        </>
      ),
    }
  if (route === '/privacy')
    return {
      title: t('Privacy', 'Privacidade'),
      body: (
        <>
          <p>
            {t(
              'Inputs and results stay in browser memory. Refreshing or leaving a tool clears them.',
              'Entradas e resultados ficam na memória do navegador. Recarregar a página ou sair da ferramenta limpa esses dados.',
            )}
          </p>
          <p>
            {t(
              'The browser saves your theme, language and the IDs of favorite and recent tools. Copying or exporting puts the result outside DevTools.',
              'O navegador guarda tema, idioma e os IDs das ferramentas favoritas e recentes. Ao copiar ou exportar, você leva o resultado para fora do DevTools.',
            )}
          </p>
          <button onClick={clearHistory}>
            {t(
              'Clear favorites and recent tools',
              'Limpar favoritas e recentes',
            )}
          </button>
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
          <dd>
            {t(
              'Move between palette results',
              'Navegar pelos resultados da paleta',
            )}
          </dd>
          <dt>
            <kbd>Enter</kbd>
          </dt>
          <dd>{t('Open a palette result', 'Abrir um resultado da paleta')}</dd>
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
    body: <a href="#/tools">{t('Browse tools', 'Explorar ferramentas')} →</a>,
  }
}

interface InfoProps {
  route: string
  language: Language
  heading: Ref<HTMLHeadingElement>
  clearHistory: () => void
}

export function InfoPage({
  route,
  language,
  heading,
  clearHistory,
}: InfoProps) {
  const { title, body } = getContent(
    route,
    (en, pt) => (language === 'pt' ? pt : en),
    clearHistory,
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
