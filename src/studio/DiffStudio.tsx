import { useEffect, useRef, useState } from 'react'
import type { Language } from '../tools/transforms'
import type { Change } from './diff'
import { errorMessage } from './DataStudio'

interface Props {
  language: Language
  left: string
  right: string
  setLeft: (text: string) => void
  setRight: (text: string) => void
  fixed?: 'text' | 'json'
  copy: (value: string) => void
}
export default function DiffStudio({
  language,
  left,
  right,
  setLeft,
  setRight,
  fixed,
  copy,
}: Props) {
  const t = (en: string, pt: string) => (language === 'pt' ? pt : en)
  const [mode, setMode] = useState(fixed ?? 'text')
  const [changes, setChanges] = useState<Change[]>()
  const [position, setPosition] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [compact, setCompact] = useState(false)
  const [kind, setKind] = useState('')
  const [path, setPath] = useState('')
  const current = useRef<{ worker: Worker; timer: number } | undefined>(
    undefined,
  )
  function stop() {
    current.current?.worker.terminate()
    window.clearTimeout(current.current?.timer)
    current.current = undefined
  }
  useEffect(() => stop, [])
  useEffect(() => {
    stop()
    setBusy(false)
    setChanges(undefined)
    setError('')
    setPosition(0)
  }, [left, right, mode])
  function compare() {
    setError('')
    setChanges(undefined)
    setPosition(0)
    try {
      const worker = new Worker(new URL('./diff.worker.js', import.meta.url), {
        type: 'module',
      })
      const finish = () => {
        stop()
        setBusy(false)
      }
      current.current = {
        worker,
        timer: window.setTimeout(() => {
          if (current.current?.worker !== worker) return
          finish()
          setError('timeout')
        }, 3_000),
      }
      worker.onerror = (event) => {
        event.preventDefault()
        if (current.current?.worker !== worker) return
        finish()
        setError('operation')
      }
      worker.onmessage = ({
        data,
      }: MessageEvent<{ changes?: Change[]; code?: string }>) => {
        if (current.current?.worker !== worker) return
        finish()
        setChanges(data.changes)
        setError(data.code ?? '')
      }
      setBusy(true)
      worker.postMessage({ left, right, json: mode === 'json' })
    } catch {
      stop()
      setBusy(false)
      setError('operation')
    }
  }
  const visible =
    changes?.filter(
      (change) =>
        (!kind || change.kind === kind) &&
        (mode !== 'json' ||
          !path ||
          (change.path || '$') === path ||
          change.path.startsWith(path + '/')),
    ) ?? []
  const active = visible[position]
  const kinds = {
    added: t('Added', 'Adicionado'),
    removed: t('Removed', 'Removido'),
    changed: t('Changed', 'Alterado'),
  }
  return (
    <div className="studio-stack">
      <div className="studio-split">
        <label className="studio-field">
          {t('Before', 'Antes')}
          <textarea
            maxLength={100_000}
            disabled={busy}
            value={left}
            onChange={(event) => setLeft(event.target.value)}
          />
        </label>
        <label className="studio-field">
          {t('After', 'Depois')}
          <textarea
            maxLength={100_000}
            disabled={busy}
            value={right}
            onChange={(event) => setRight(event.target.value)}
          />
        </label>
      </div>
      <div className="studio-actions">
        {!fixed && (
          <select
            disabled={busy}
            value={mode}
            aria-label={t('Comparison type', 'Tipo de comparação')}
            onChange={(event) =>
              setMode(event.target.value === 'json' ? 'json' : 'text')
            }
          >
            <option value="text">{t('Text', 'Texto')}</option>
            <option value="json">JSON</option>
          </select>
        )}
        <button className="primary" disabled={busy} onClick={compare}>
          {t('Compare', 'Comparar')}
        </button>
        <button
          disabled={!busy}
          onClick={() => {
            stop()
            setBusy(false)
            setError('cancelled')
          }}
        >
          {t('Cancel comparison', 'Cancelar comparação')}
        </button>
        <label>
          <input
            type="checkbox"
            checked={compact}
            onChange={(event) => setCompact(event.target.checked)}
          />{' '}
          {t('Compact layout', 'Layout compacto')}
        </label>
      </div>
      {busy && <p role="status">{t('Comparing…', 'Comparando…')}</p>}
      {error && (
        <p role="alert">
          {error === 'cancelled'
            ? t('Comparison cancelled.', 'Comparação cancelada.')
            : errorMessage(error, language)}
        </p>
      )}
      {changes && !changes.length && (
        <p role="status">
          {mode === 'json'
            ? t('No structural differences.', 'Nenhuma diferença estrutural.')
            : t('No line differences.', 'Nenhuma diferença entre as linhas.')}
        </p>
      )}
      {!!changes?.length && (
        <div className="studio-actions">
          <label>
            {t('Change type', 'Tipo de alteração')}{' '}
            <select
              value={kind}
              onChange={(event) => {
                setKind(event.target.value)
                setPosition(0)
              }}
            >
              <option value="">
                {t('All changes', 'Todas as alterações')}
              </option>
              {Object.entries(kinds).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          {mode === 'json' && (
            <label>
              {t('JSON Pointer path', 'Caminho JSON Pointer')}{' '}
              <input
                value={path}
                maxLength={2048}
                onChange={(event) => {
                  setPath(event.target.value)
                  setPosition(0)
                }}
              />
            </label>
          )}
          <p role="status">
            {visible.length}/{changes.length} {t('changes', 'alterações')}
          </p>
        </div>
      )}
      {!!changes?.length && !visible.length && (
        <p>
          {t(
            'No matching changes.',
            'Nenhuma alteração corresponde aos filtros.',
          )}
        </p>
      )}
      {active && (
        <section className="studio-result">
          <div className="studio-actions">
            <button
              disabled={!position}
              onClick={() => setPosition(position - 1)}
            >
              {t('Previous difference', 'Diferença anterior')}
            </button>
            <button
              disabled={position + 1 === visible.length}
              onClick={() => setPosition(position + 1)}
            >
              {t('Next difference', 'Próxima diferença')}
            </button>
            <button onClick={() => copy(JSON.stringify(changes, null, 2))}>
              {t('Copy differences', 'Copiar diferenças')}
            </button>
          </div>
          <h2 aria-live="polite">
            {position + 1}/{visible.length} · {kinds[active.kind]} ·{' '}
            {active.path || '$'}
          </h2>
          <div className={compact ? 'studio-stack' : 'studio-split'}>
            <div>
              {t('Before', 'Antes')}
              <pre>{active.before ?? '—'}</pre>
            </div>
            <div>
              {t('After', 'Depois')}
              <pre>{active.after ?? '—'}</pre>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
