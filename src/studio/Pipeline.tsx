import { useEffect, useRef, useState } from 'react'
import { errors } from '../messages'
import type { Language } from '../tools/transforms'
import {
  findOperation,
  incompatibleStage,
  operations,
  pipelineLimit,
  recipeLimit,
  serializeRecipe,
  stageLimit,
  parseRecipe,
  type Stage,
} from './operations'

export interface Recipe {
  id: number
  stages: Stage[]
}
interface Props {
  language: Language
  input: string
  setInput: (value: string) => void
  recipes: Recipe[]
  save: (stages: Stage[]) => boolean
  remove: (id: number) => void
  initial: Stage[]
  copy: (value: string) => void
  transfer: (value: string) => void
}
type Reply =
  | { type: 'stage'; index: number; value: string }
  | { type: 'done' }
  | { type: 'error'; index: number; code: string }

export default function Pipeline({
  language,
  input,
  setInput,
  recipes,
  save,
  remove,
  initial,
  copy,
  transfer,
}: Props) {
  const locale = language === 'pt' ? 1 : 0
  const t = (en: string, pt: string) => (locale ? pt : en)
  const [stages, setStages] = useState(initial)
  const [selection, select] = useState(operations[0].id)
  const [results, setResults] = useState<{ index: number; value: string }[]>([])
  const [recipeText, setRecipeText] = useState('')
  const [status, setStatus] = useState('')
  const [failure, setFailure] = useState<{ index: number; code: string }>()
  const [busy, setBusy] = useState(false)
  const [reading, setReading] = useState(false)
  const pendingImport = useRef<File | undefined>(undefined)
  const [complete, setComplete] = useState(false)
  const current = useRef<{ worker: Worker; timer: number } | undefined>(
    undefined,
  )
  const incompatible = incompatibleStage(stages)
  const final = results.at(-1)
  const operationOptions = operations.filter((operation) => operation.pipeline)

  function stop() {
    if (!current.current) return
    current.current.worker.terminate()
    window.clearTimeout(current.current.timer)
    current.current = undefined
  }
  useEffect(
    () => () => {
      stop()
      pendingImport.current = undefined
    },
    [],
  )
  useEffect(() => {
    stop()
    setBusy(false)
    setResults([])
    setComplete(false)
    setFailure(undefined)
  }, [input, stages])

  function execute() {
    stop()
    setStatus('')
    setFailure(undefined)
    setComplete(false)
    setResults([])
    try {
      const worker = new Worker(
        new URL('./pipeline.worker.js', import.meta.url),
        { type: 'module' },
      )
      const finish = () => {
        stop()
        setBusy(false)
      }
      current.current = {
        worker,
        timer: window.setTimeout(() => {
          if (current.current?.worker !== worker) return
          finish()
          setFailure({ index: -1, code: 'timeout' })
        }, 4_000),
      }
      worker.onmessage = ({ data }: MessageEvent<Reply>) => {
        if (current.current?.worker !== worker) return
        if (data.type === 'stage')
          setResults((previous) => [
            ...previous,
            { index: data.index, value: data.value },
          ])
        else {
          finish()
          if (data.type === 'error') setFailure(data)
          else setComplete(true)
        }
      }
      worker.onerror = (event) => {
        event.preventDefault()
        if (current.current?.worker !== worker) return
        finish()
        setFailure({ index: -1, code: 'operation' })
      }
      setBusy(true)
      worker.postMessage({ recipe: serializeRecipe(stages), input })
    } catch {
      stop()
      setBusy(false)
      setFailure({ index: -1, code: 'operation' })
    }
  }
  function importRecipe(raw: string) {
    setStages(parseRecipe(raw))
    setStatus(t('Recipe loaded for review.', 'Receita carregada para revisão.'))
  }

  async function importFile(file: File) {
    if (pendingImport.current || current.current) return
    pendingImport.current = file
    setReading(true)
    try {
      if (file.size > recipeLimit * 3) throw new Error('limit')
      const raw = new TextDecoder('utf-8', { fatal: true }).decode(
        await file.arrayBuffer(),
      )
      if (pendingImport.current === file) importRecipe(raw)
    } catch {
      if (pendingImport.current === file)
        setStatus(t('Invalid recipe.', 'Receita inválida.'))
    } finally {
      if (pendingImport.current === file) {
        pendingImport.current = undefined
        setReading(false)
      }
    }
  }

  function downloadRecipe() {
    const url = URL.createObjectURL(
      new Blob([serializeRecipe(stages)], { type: 'application/json' }),
    )
    const link = document.createElement('a')
    link.href = url
    link.download = 'devtools-recipe.json'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 0)
  }

  function move(index: number, offset: number) {
    const next = [...stages]
    const target = index + offset
    ;[next[index], next[target]] = [next[target], next[index]]
    setStages(next)
  }
  function patch(index: number, value: Partial<Stage>) {
    setStages(
      stages.map((stage, position) =>
        index === position ? { ...stage, ...value } : stage,
      ),
    )
  }

  return (
    <div className="studio-stack">
      <label className="studio-field">
        {t('Pipeline input', 'Entrada do pipeline')}
        <textarea
          data-testid="pipeline-input"
          value={input}
          maxLength={pipelineLimit}
          disabled={busy}
          onChange={(event) => setInput(event.target.value)}
        />
      </label>
      <fieldset disabled={busy || reading}>
        <legend>{t('Steps', 'Etapas')}</legend>
        <div className="studio-actions">
          <select
            aria-label={t('Operation', 'Operação')}
            value={selection}
            onChange={(event) => select(event.target.value)}
          >
            {operationOptions.map((operation) => (
              <option key={operation.id} value={operation.id}>
                {operation.name[locale]}
              </option>
            ))}
          </select>
          <button
            disabled={stages.length >= stageLimit}
            onClick={() => {
              const operation = findOperation(selection)!
              setStages([
                ...stages,
                {
                  id: operation.id,
                  enabled: true,
                  option: operation.options[0] ?? '',
                },
              ])
            }}
          >
            {t('Add step', 'Adicionar etapa')}
          </button>
        </div>
        <ol className="studio-steps">
          {stages.map((stage, index) => {
            const operation = findOperation(stage.id)!
            return (
              <li key={index}>
                <label>
                  <input
                    type="checkbox"
                    checked={stage.enabled}
                    onChange={(event) =>
                      patch(index, { enabled: event.target.checked })
                    }
                  />{' '}
                  {operation.name[locale]}
                </label>
                {operation.options.length > 0 && (
                  <select
                    aria-label={
                      t('Step parameter', 'Parâmetro da etapa') +
                      ' ' +
                      (index + 1)
                    }
                    value={stage.option}
                    onChange={(event) =>
                      patch(index, { option: event.target.value })
                    }
                  >
                    {operation.options.map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                )}
                <div className="studio-actions">
                  <button
                    disabled={stages.length >= stageLimit}
                    aria-label={
                      t('Duplicate step', 'Duplicar etapa') + ' ' + (index + 1)
                    }
                    onClick={() =>
                      setStages([
                        ...stages.slice(0, index + 1),
                        { ...stage },
                        ...stages.slice(index + 1),
                      ])
                    }
                  >
                    {t('Duplicate', 'Duplicar')}
                  </button>
                  <button
                    aria-label={
                      t('Move up', 'Mover para cima') + ' ' + (index + 1)
                    }
                    disabled={index === 0}
                    onClick={() => move(index, -1)}
                  >
                    ↑
                  </button>
                  <button
                    aria-label={
                      t('Move down', 'Mover para baixo') + ' ' + (index + 1)
                    }
                    disabled={index === stages.length - 1}
                    onClick={() => move(index, 1)}
                  >
                    ↓
                  </button>
                  <button
                    aria-label={
                      t('Remove step', 'Remover etapa') + ' ' + (index + 1)
                    }
                    onClick={() =>
                      setStages(
                        stages.filter((_, position) => index !== position),
                      )
                    }
                  >
                    ×
                  </button>
                </div>
              </li>
            )
          })}
        </ol>
      </fieldset>
      {incompatible >= 0 && (
        <p role="alert">
          {t('Incompatible input at step', 'Entrada incompatível na etapa')}{' '}
          {incompatible + 1}.
        </p>
      )}
      <div className="studio-actions">
        <button
          className="primary"
          disabled={
            busy ||
            reading ||
            incompatible >= 0 ||
            !stages.some((step) => step.enabled)
          }
          onClick={execute}
        >
          {t('Run pipeline', 'Executar pipeline')}
        </button>
        <button
          disabled={!busy}
          onClick={() => {
            stop()
            setBusy(false)
            setResults([])
            setStatus(t('Run cancelled.', 'Execução cancelada.'))
          }}
        >
          {t('Cancel run', 'Cancelar execução')}
        </button>
        <button
          disabled={reading || busy}
          onClick={() => {
            setInput('')
            setStages([])
            setRecipeText('')
            setStatus('')
          }}
        >
          {t('Clear pipeline', 'Limpar pipeline')}
        </button>
        <button
          disabled={busy || reading || !stages.length}
          onClick={() =>
            setStatus(
              save(stages)
                ? t('Recipe saved.', 'Receita salva.')
                : t(
                    'Could not save recipe.',
                    'Não foi possível salvar a receita.',
                  ),
            )
          }
        >
          {t('Save recipe', 'Salvar receita')}
        </button>
      </div>
      <p role="status">
        {busy
          ? t('Running…', 'Executando…')
          : status ||
            (complete ? t('Pipeline completed.', 'Pipeline concluído.') : '')}
      </p>
      {failure && (
        <p role="alert">
          {failure.index >= 0 && (
            <>
              {t('Step', 'Etapa')} {failure.index + 1} ·{' '}
            </>
          )}
          {
            (Object.hasOwn(errors, failure.code)
              ? errors[failure.code]
              : errors.operation)[locale]
          }
        </p>
      )}
      <div
        role="group"
        aria-label={t('Intermediate results', 'Resultados intermediários')}
      >
        {results.map(({ index, value }) => (
          <details key={index}>
            <summary>
              {index + 1}.{' '}
              {findOperation(stages[index]?.id ?? '')?.name[locale]}
            </summary>
            <pre>{value}</pre>
            <button onClick={() => copy(value)}>
              {t('Copy step result', 'Copiar resultado da etapa')}
            </button>
          </details>
        ))}
      </div>
      {complete && final && (
        <div className="studio-result">
          <pre data-testid="pipeline-result">{final.value}</pre>
          <div className="studio-actions">
            <button onClick={() => copy(final.value)}>
              {t('Copy final result', 'Copiar resultado final')}
            </button>
            <button onClick={() => transfer(final.value)}>
              {t('Send to Diff Studio', 'Enviar ao Diff Studio')}
            </button>
          </div>
        </div>
      )}
      <section className="studio-card">
        <h2>{t('Recipes', 'Receitas')}</h2>
        <p>
          {t(
            'Recipes save step IDs, order, switches and fixed options. Input and results stay in memory.',
            'Receitas salvam IDs, ordem, etapas ativas e opções fixas. Entrada e resultados ficam em memória.',
          )}
        </p>
        <button
          disabled={busy || reading}
          onClick={() => {
            setInput('{"sample":"Orchard"}')
            setStages([
              { id: 'json.minify', enabled: true, option: '' },
              { id: 'base64.encode', enabled: true, option: '' },
            ])
            setStatus(
              t('Sample loaded for review.', 'Exemplo carregado para revisão.'),
            )
          }}
        >
          {t(
            'Load sample recipe and input',
            'Carregar receita e entrada de exemplo',
          )}
        </button>
        {recipes.map((recipe) => (
          <div className="studio-actions" key={recipe.id}>
            <button
              disabled={busy || reading}
              onClick={() => setStages(recipe.stages)}
            >
              {t('Open recipe', 'Abrir receita')} {recipe.id} ·{' '}
              {recipe.stages.length} {t('steps', 'etapas')}
            </button>
            <button onClick={() => remove(recipe.id)}>
              {t('Delete recipe', 'Apagar receita')} {recipe.id}
            </button>
          </div>
        ))}
        <label className="studio-field">
          {t('Import recipe file', 'Importar arquivo de receita')}
          <input
            type="file"
            accept=".json,application/json"
            disabled={busy || reading}
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (file) void importFile(file)
            }}
          />
        </label>
        <label className="studio-field">
          {t('Recipe JSON', 'JSON da receita')}
          <textarea
            maxLength={recipeLimit}
            value={recipeText}
            onChange={(event) => setRecipeText(event.target.value)}
          />
        </label>
        <div className="studio-actions">
          <button
            disabled={busy || reading}
            onClick={() => {
              try {
                importRecipe(recipeText)
              } catch {
                setStatus(t('Invalid recipe.', 'Receita inválida.'))
              }
            }}
          >
            {t('Import JSON', 'Importar JSON')}
          </button>
          <button onClick={() => setRecipeText(serializeRecipe(stages))}>
            {t('Export JSON', 'Exportar JSON')}
          </button>
          <button onClick={downloadRecipe}>
            {t('Download JSON', 'Baixar JSON')}
          </button>
          <button disabled={!recipeText} onClick={() => copy(recipeText)}>
            {t('Copy JSON', 'Copiar JSON')}
          </button>
        </div>
      </section>
    </div>
  )
}
