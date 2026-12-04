import { useId, useState } from 'react'
import type { Language } from './transforms'
import type { ToolId } from './registry'

type Line = { label: string; value: string }
export type Result = {
  text?: string
  lines?: Line[]
  notice?: string
  swatch?: string
}

interface Props {
  id: ToolId
  language: Language
  finalResult: Result | undefined
  copy: (text: string) => void
  feedback: string
  transfer?: (value: string, target: string) => void
}

export function ToolResult({
  id,
  language,
  finalResult,
  copy,
  feedback,
  transfer,
}: Props) {
  const t = (english: string, portuguese: string) =>
    language === 'pt' ? portuguese : english
  const title = useId()
  const [target, setTarget] = useState('pipeline')
  const output =
    finalResult?.text ??
    finalResult?.lines?.map((line) => line.value).join('\n')
  function download() {
    const url = URL.createObjectURL(
      new Blob([output ?? ''], { type: 'text/plain;charset=utf-8' }),
    )
    const link = document.createElement('a')
    link.href = url
    link.download = 'uuids.txt'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1_000)
  }

  return (
    <section
      className="pane"
      aria-label={t('Result', 'Resultado')}
      data-result-pane
    >
      <div className="pane-head">
        <h2 id={title}>{t('Result', 'Resultado')}</h2>
        <div className="actions">
          {id === 'uuid' && output && (
            <button type="button" onClick={download}>
              {t('Export .txt', 'Exportar .txt')}
            </button>
          )}
          {output !== undefined && (
            <button type="button" onClick={() => copy(output)}>
              {finalResult?.lines
                ? t('Copy all', 'Copiar tudo')
                : t('Copy', 'Copiar')}
            </button>
          )}
        </div>
      </div>
      <div
        className="pane-body results"
        data-metrics={id === 'text-counter' ? true : undefined}
      >
        {transfer && finalResult && output !== undefined && (
          <div className="studio-actions">
            <select
              aria-label={t('Transfer destination', 'Destino da transferência')}
              value={target}
              onChange={(event) => setTarget(event.target.value)}
            >
              <option value="pipeline">Pipeline Studio</option>
              <option value="base64">Base64</option>
              <option value="hash">
                {t('Hash Generator', 'Gerador de hash')}
              </option>
              <option value="text-counter">
                {t('Text Counter', 'Contador de texto')}
              </option>
            </select>
            <button type="button" onClick={() => transfer(output, target)}>
              {target === 'pipeline'
                ? t('Send to Pipeline Studio', 'Enviar ao Pipeline Studio')
                : t('Open result in tool', 'Abrir resultado na ferramenta')}
            </button>
          </div>
        )}
        <p className="copy-feedback" role="status">
          {feedback}
        </p>
        {finalResult?.notice && <p role="status">{finalResult.notice}</p>}
        {finalResult?.swatch && (
          <label className="swatch">
            {t('Color preview', 'Prévia da cor')}
            <input disabled type="color" value={finalResult.swatch} />
          </label>
        )}
        {finalResult?.text !== undefined && (
          <pre tabIndex={0}>
            {finalResult.text || t('(empty result)', '(resultado vazio)')}
          </pre>
        )}
        {finalResult?.lines?.map((line, index) => (
          <div className="result-line" key={line.label}>
            <span>{line.label}</span>
            <pre tabIndex={id === 'jwt' ? 0 : undefined}>{line.value}</pre>
            <button
              type="button"
              aria-label={
                t('Copy ', 'Copiar ') +
                (id === 'uuid' ? String(index + 1) : line.label)
              }
              onClick={() => copy(line.value)}
            >
              {t('Copy', 'Copiar')}
            </button>
          </div>
        ))}
        {!finalResult && (
          <p className="empty">
            {t('Results appear here.', 'O resultado aparece aqui.')}
          </p>
        )}
      </div>
    </section>
  )
}
