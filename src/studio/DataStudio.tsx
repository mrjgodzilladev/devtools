import { useState } from 'react'
import {
  csvToJson,
  dataSize,
  escapeString,
  jsonToCsv,
  jsonTree,
  queryString,
  readJson,
  resolvePointer,
  type Node,
} from './data'
import { executeOperation } from './operations'
import { errors } from '../messages'
import type { Language } from '../tools/transforms'

export const dataModes = [
  'format',
  'minify',
  'validate',
  'tree',
  'path',
  'json-csv',
  'csv-json',
  'query-build',
  'query-read',
  'escape',
  'unescape',
  'size',
] as const
type Mode = (typeof dataModes)[number]
const labels: Record<Mode, readonly [string, string]> = {
  format: ['Format JSON', 'Formatar JSON'],
  minify: ['Minify JSON', 'Minificar JSON'],
  validate: ['Validate JSON', 'Validar JSON'],
  tree: ['JSON tree', 'Árvore JSON'],
  path: ['JSON Pointer', 'Ponteiro JSON'],
  'json-csv': ['JSON to CSV', 'JSON para CSV'],
  'csv-json': ['CSV to JSON', 'CSV para JSON'],
  'query-build': ['Build query string', 'Montar query string'],
  'query-read': ['Read query string', 'Ler query string'],
  escape: ['Escape JSON string', 'Escapar string JSON'],
  unescape: ['Unescape JSON string', 'Ler string JSON'],
  size: ['Measure data size', 'Medir tamanho dos dados'],
}
export const studioErrors = {
  ...errors,
  duplicate: [
    'Duplicate object keys are unsupported here.',
    'Chaves duplicadas não são aceitas aqui.',
  ],
  precision: [
    'Number exceeds the supported precision.',
    'O número excede a precisão suportada.',
  ],
  pointer: [
    'Invalid or missing JSON Pointer.',
    'Ponteiro JSON inválido ou inexistente.',
  ],
  csv: [
    'Invalid CSV header, field or row.',
    'Cabeçalho, campo ou linha CSV inválidos.',
  ],
  table: [
    'Use a nonempty array of objects with identical columns and string values.',
    'Use uma lista não vazia de objetos com as mesmas colunas e valores textuais.',
  ],
  formula: [
    'A CSV field could be interpreted as a spreadsheet formula.',
    'Um campo CSV poderia ser interpretado como fórmula de planilha.',
  ],
  query: [
    'Use an array of string pairs.',
    'Use uma lista de pares de strings.',
  ],
  string: ['Enter one JSON string.', 'Insira uma string JSON.'],
}
export function errorMessage(code: string, language: Language) {
  return (
    Object.hasOwn(studioErrors, code)
      ? studioErrors[code as keyof typeof studioErrors]
      : errors.operation
  )[language === 'pt' ? 1 : 0]
}
interface Props {
  language: Language
  input?: string
  modes?: readonly Mode[]
  copy: (value: string) => void
  transfer: (value: string) => void
}
export default function DataStudio({
  language,
  input: initial = '',
  modes = dataModes,
  copy,
  transfer,
}: Props) {
  const locale = language === 'pt' ? 1 : 0
  const t = (en: string, pt: string) => (locale ? pt : en)
  const [input, setInput] = useState(initial)
  const [mode, setMode] = useState(modes[0])
  const [path, setPath] = useState('')
  const [query, setQuery] = useState('')
  const [output, setOutput] = useState<string>()
  const [nodes, setNodes] = useState<Node[]>()
  const [expanded, setExpanded] = useState(new Set(['']))
  const [error, setError] = useState('')
  function reset() {
    setOutput(undefined)
    setNodes(undefined)
    setError('')
  }
  function run() {
    reset()
    try {
      switch (mode) {
        case 'format':
          setOutput(executeOperation('json.format', input, '2') as string)
          break
        case 'minify':
        case 'validate':
          setOutput(executeOperation('json.minify', input) as string)
          break
        case 'tree':
          setNodes(jsonTree(readJson(input)))
          setExpanded(new Set(['']))
          break
        case 'path': {
          const result = resolvePointer(readJson(input), path)
          setNodes([result])
          setOutput(result.value)
          break
        }
        case 'json-csv':
          setOutput(jsonToCsv(input))
          break
        case 'csv-json':
          setOutput(csvToJson(input))
          break
        case 'query-build':
          setOutput(queryString(input, false))
          break
        case 'query-read':
          setOutput(queryString(input, true))
          break
        case 'escape':
          setOutput(escapeString(input, false))
          break
        case 'unescape':
          setOutput(escapeString(input, true))
          break
        case 'size':
          setOutput(JSON.stringify(dataSize(input), null, 2))
          break
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'operation')
    }
  }
  const search = query.toLowerCase()
  const visible = nodes?.filter((item) => {
    if (search)
      return [item.path, item.value, item.type].some((value) =>
        value.toLowerCase().includes(search),
      )
    if (mode !== 'tree' || !item.path) return true
    const parts = item.path.split('/')
    parts.pop()
    while (parts.length) {
      if (!expanded.has(parts.join('/'))) return false
      parts.pop()
    }
    return true
  })
  return (
    <div className="studio-stack">
      <form
        className="studio-stack"
        onSubmit={(event) => {
          event.preventDefault()
          run()
        }}
      >
        <label className="studio-field">
          {t('Data input', 'Entrada de dados')}
          <textarea
            value={input}
            maxLength={100_000}
            onChange={(event) => {
              setInput(event.target.value)
              reset()
            }}
          />
        </label>
        <div className="studio-actions">
          {modes.length > 1 && (
            <select
              aria-label={t('Data operation', 'Operação de dados')}
              value={mode}
              onChange={(event) => {
                setMode(modes.find((value) => value === event.target.value)!)
                reset()
              }}
            >
              {modes.map((option) => (
                <option key={option} value={option}>
                  {labels[option][locale]}
                </option>
              ))}
            </select>
          )}
          {mode === 'path' && (
            <label>
              {t('JSON Pointer', 'Ponteiro JSON')}{' '}
              <input
                value={path}
                maxLength={2_048}
                onChange={(event) => {
                  setPath(event.target.value)
                  reset()
                }}
                placeholder="/items/0"
              />
            </label>
          )}
          <button className="primary">
            {t('Run operation', 'Executar operação')}
          </button>
        </div>
      </form>
      {error && <p role="alert">{errorMessage(error, language)}</p>}
      {mode === 'validate' && output !== undefined && (
        <p role="status">{t('Valid JSON.', 'JSON válido.')}</p>
      )}
      {nodes && (
        <section className="studio-card">
          {mode === 'tree' && (
            <label>
              {t(
                'Search paths, types or values',
                'Buscar caminhos, tipos ou valores',
              )}{' '}
              <input
                type="search"
                value={query}
                maxLength={120}
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>
          )}
          {!visible?.length && (
            <p>{t('No matching nodes.', 'Nenhum nó encontrado.')}</p>
          )}
          <ul className="studio-tree">
            {visible?.map((item) => (
              <li key={item.path}>
                {mode === 'tree' &&
                !search &&
                (item.type === 'array' || item.type === 'object') ? (
                  <button
                    aria-expanded={expanded.has(item.path)}
                    onClick={() => {
                      const next = new Set(expanded)
                      if (next.has(item.path)) next.delete(item.path)
                      else next.add(item.path)
                      setExpanded(next)
                    }}
                  >
                    {item.path || '$'}
                  </button>
                ) : (
                  <code>{item.path || '$'}</code>
                )}
                <span>{item.type}</span>
                <code>{item.value}</code>
              </li>
            ))}
          </ul>
        </section>
      )}
      {output !== undefined && (
        <section className="studio-result">
          <pre tabIndex={0}>{output}</pre>
          <div className="studio-actions">
            <button onClick={() => copy(output)}>
              {t('Copy result', 'Copiar resultado')}
            </button>
            <button onClick={() => transfer(output)}>
              {t('Send to Pipeline Studio', 'Enviar ao Pipeline Studio')}
            </button>
          </div>
        </section>
      )}
    </div>
  )
}
