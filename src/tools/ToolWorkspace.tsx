import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react'
import { algorithms, password, uuid } from './generators'
import {
  caseModes,
  convertCase,
  inspectJwt,
  textCounts,
  type Language,
} from './transforms'
import { executeOperation } from '../studio/operations'
import { color, timestamp } from './values'
import { REGEX_TIMEOUT, validateRegex } from './regex'
import { errors } from '../messages'
import type { ToolId } from './registry'
import { ToolResult, type Result } from './ToolResult'

const flags = ['g', 'i', 'm', 's', 'u', 'y']
const examples: Partial<Record<ToolId, string>> = {
  json: '{"project":"DevTools","local":true,"tools":["JSON","Regex","JWT"],"largeId":9007199254740993}',
  base64: 'Olá, DevTools!',
  hash: 'abc',
  url: 'olá mundo & café',
  regex: 'dev@example.com\nhello@example.org',
  color: '#96601f',
  timestamp: '1700000000',
  'text-counter': 'Olá, DevTools!\nHello, developers.',
  'case-converter': 'Olá DevTools  42',
}

interface Props {
  id: ToolId
  language: Language
  copy: (text: string) => void
  feedback: string
  initial?: string
  transfer?: (value: string, target: string) => void
}

export default function ToolWorkspace({
  id,
  language,
  copy,
  feedback,
  initial = '',
  transfer,
}: Props) {
  const t = (en: string, pt: string) => (language === 'pt' ? pt : en)
  const [input, setInput] = useState(initial)
  const [mode, setMode] = useState('0')
  const [unit, setUnit] = useState('0')
  const [zone, setZone] = useState('0')
  const [indent, setIndent] = useState('2')
  const [quantity, setQuantity] = useState(id === 'uuid' ? '1' : '24')
  const [sets, setSets] = useState([true, true, true, true])
  const [ambiguous, setAmbiguous] = useState(true)
  const [pattern, setPattern] = useState('')
  const [activeFlags, setActiveFlags] = useState(['g'])
  const [result, setResult] = useState<Result>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const running = useRef<{ worker: Worker; timer: number } | undefined>(
    undefined,
  )
  const revision = useRef(0)
  const generated = id === 'uuid' || id === 'password'
  const live = id === 'text-counter'
  const dateInput = id === 'timestamp' && mode === '1'

  const bound =
    id === 'base64' && mode === '1'
      ? 600_000
      : id === 'regex'
        ? 20_000
        : id === 'jwt'
          ? 24_000
          : id === 'color'
            ? 80
            : 100_000

  function abort() {
    revision.current++
    if (running.current) {
      running.current.worker.terminate()
      window.clearTimeout(running.current.timer)
      running.current = undefined
    }
  }

  useEffect(() => abort, [])

  function clearOutput() {
    abort()
    setBusy(false)
    setError('')
    setResult(undefined)
  }

  function updateInput(value: string) {
    clearOutput()
    if (value.length > bound) {
      setError('limit')
      return
    }
    setInput(value)
  }

  function runRegex() {
    abort()
    const request = { pattern, flags: activeFlags.join(''), input }
    validateRegex(request)
    const worker = new Worker(new URL('./regex.worker.js', import.meta.url), {
      type: 'module',
    })
    const timeout = window.setTimeout(() => {
      if (running.current?.worker !== worker) return
      clearOutput()
      setError('timeout')
    }, REGEX_TIMEOUT)
    running.current = { worker, timer: timeout }
    setBusy(true)
    worker.onerror = (event) => {
      event.preventDefault()
      if (running.current?.worker !== worker) return
      clearOutput()
      setError('operation')
    }
    worker.onmessage = ({ data }) => {
      if (running.current?.worker !== worker) return
      clearOutput()
      if (!data.ok) {
        setError(data.code)
        return
      }
      const { matches, truncated } = data.value as ReturnType<
        typeof import('./regex').matchRegex
      >
      setResult({
        text: JSON.stringify(matches, null, 2),
        notice: t(
          `${matches.length} matches · UTF-16 indexes${truncated ? ' · result limit reached' : ''}`,
          `${matches.length} correspondências · índices UTF-16${truncated ? ' · limite de resultados atingido' : ''}`,
        ),
      })
    }
    worker.postMessage(request)
  }

  async function run(event: FormEvent) {
    event.preventDefault()
    clearOutput()
    const current = revision.current
    try {
      switch (id) {
        case 'json': {
          const formatted = executeOperation(
            mode === '0' ? 'json.format' : 'json.minify',
            input,
            mode === '0' ? indent : '',
          ) as string
          setResult(
            mode === '2'
              ? { notice: t('Valid JSON.', 'JSON válido.'), text: formatted }
              : { text: formatted },
          )
          break
        }
        case 'base64':
          setResult({
            text: executeOperation(
              mode === '0' ? 'base64.encode' : 'base64.decode',
              input,
            ) as string,
          })
          break
        case 'url':
          setResult({
            text: executeOperation(
              mode === '0' ? 'url.encode' : 'url.decode',
              input,
            ) as string,
          })
          break
        case 'uuid':
          setResult({
            lines: uuid(Number(quantity)).map((value, index) => ({
              label: String(index + 1),
              value,
            })),
          })
          break
        case 'password':
          setResult({ text: password(Number(quantity), sets, ambiguous) })
          break
        case 'hash': {
          setBusy(true)
          const text = await executeOperation(
            'digest',
            input,
            algorithms[Number(mode)],
          )
          if (revision.current === current) {
            setResult({ text })
            setBusy(false)
          }
          break
        }
        case 'regex':
          runRegex()
          break
        case 'color': {
          const formats = color(input)
          setResult({
            swatch: formats.HEX,
            lines: Object.entries(formats).map(([label, value]) => ({
              label,
              value,
            })),
          })
          break
        }
        case 'timestamp': {
          const date = timestamp(input, dateInput, unit === '1', zone === '1')
          const locale = t('en-US', 'pt-BR')
          setResult({
            lines: [
              {
                label:
                  unit === '1'
                    ? t('Milliseconds', 'Milissegundos')
                    : t('Seconds', 'Segundos'),
                value: String(
                  unit === '1' ? date.getTime() : date.getTime() / 1000,
                ),
              },
              { label: 'UTC', value: date.toISOString() },
              {
                label: t('Local time', 'Horário local'),
                value: new Intl.DateTimeFormat(locale, {
                  dateStyle: 'full',
                  timeStyle: 'long',
                }).format(date),
              },
            ],
          })
          break
        }
        case 'case-converter':
          setResult({ text: convertCase(input, caseModes[Number(mode)]) })
          break
        case 'jwt': {
          const decoded = inspectJwt(input)
          setResult({
            lines: [
              { label: t('Header', 'Cabeçalho'), value: decoded.header },
              { label: 'Payload', value: decoded.payload },
              ...decoded.times.map(([key, value]) => ({
                label: key + ' · UTC',
                value,
              })),
            ],
          })
          break
        }
      }
    } catch (failure) {
      if (revision.current === current) {
        setBusy(false)
        const code = failure instanceof Error ? failure.message : ''
        setError(Object.hasOwn(errors, code) ? code : 'operation')
      }
    }
  }

  function select(
    label: string,
    value: string,
    items: readonly string[],
    change: (value: string) => void,
  ) {
    return (
      <label>
        {label}
        <select
          value={value}
          onChange={(event) => {
            clearOutput()
            change(event.target.value)
          }}
        >
          {items.map((item, index) => (
            <option key={item} value={index}>
              {item}
            </option>
          ))}
        </select>
      </label>
    )
  }

  function now() {
    const date = new Date()
    if (!dateInput) {
      updateInput(String(unit === '1' ? date.getTime() : date.getTime() / 1000))
      return
    }
    if (zone === '0')
      date.setTime(date.getTime() - date.getTimezoneOffset() * 60_000)
    updateInput(date.toISOString().slice(0, -1))
  }

  let options: ReactNode
  if (id === 'json')
    options = (
      <>
        {select(
          t('Action', 'Ação'),
          mode,
          [
            t('Format', 'Formatar'),
            t('Minify', 'Minificar'),
            t('Validate', 'Validar'),
          ],
          setMode,
        )}
        <label>
          {t('Indentation', 'Indentação')}
          <select
            value={indent}
            disabled={mode !== '0'}
            onChange={(event) => {
              clearOutput()
              setIndent(event.target.value)
            }}
          >
            <option value="2">{t('2 spaces', '2 espaços')}</option>
            <option value="4">{t('4 spaces', '4 espaços')}</option>
            <option value="tab">Tab</option>
          </select>
        </label>
      </>
    )
  if (id === 'base64' || id === 'url')
    options = select(
      t('Action', 'Ação'),
      mode,
      [t('Encode', 'Codificar'), t('Decode', 'Decodificar')],
      setMode,
    )
  if (id === 'hash')
    options = select(t('Algorithm', 'Algoritmo'), mode, algorithms, setMode)
  if (id === 'case-converter')
    options = select(t('Style', 'Estilo'), mode, caseModes, setMode)
  if (id === 'timestamp')
    options = (
      <>
        {select(
          t('Direction', 'Direção'),
          mode,
          [
            t('Timestamp to date', 'Timestamp para data'),
            t('Date to timestamp', 'Data para timestamp'),
          ],
          (value) => {
            setMode(value)
            setInput('')
          },
        )}
        {select(
          t('Unit', 'Unidade'),
          unit,
          [t('Seconds', 'Segundos'), t('Milliseconds', 'Milissegundos')],
          setUnit,
        )}
        {dateInput &&
          select(
            t('Input time zone', 'Fuso horário da entrada'),
            zone,
            [t('Local time', 'Horário local'), 'UTC'],
            setZone,
          )}
      </>
    )

  const notes: Partial<Record<ToolId, string>> = {
    json: t(
      'Formatting keeps numbers as written. Other JSON readers may round large numbers.',
      'A formatação mantém os números como foram escritos. Outros leitores de JSON podem arredondar números grandes.',
    ),
    base64: t(
      'Base64 is an encoding, not encryption.',
      'Base64 muda a forma do texto. Qualquer pessoa pode decodificá-lo.',
    ),
    hash: t(
      'Use a dedicated password hashing algorithm for password storage.',
      'Para guardar senhas, use um algoritmo próprio para isso.',
    ),
    url: t(
      'Encode one part of a URL, like a query parameter value. Keep separators like /, ? and & in the full URL.',
      'Codifique só uma parte da URL, como o valor de um parâmetro. Na URL completa, mantenha separadores como /, ? e &.',
    ),
    timestamp: t(
      'Dates use the selected input zone. For repeated local times during a clock change, the earlier occurrence is used.',
      'A data segue o fuso escolhido. Se a mudança de horário repetir uma hora local, vale a primeira ocorrência.',
    ),
    color: t(
      'Supports opaque colors. HSL is rounded from 8-bit RGB.',
      'Aceita cores opacas. O HSL é arredondado a partir de RGB de 8 bits.',
    ),
    regex: t(
      'JavaScript syntax. Enable g for all matches. Limited to 100 results and 800 ms.',
      'Sintaxe JavaScript. Ative g para todas as correspondências. Limite de 100 resultados e 800 ms.',
    ),
    jwt: t(
      'Decoding does not verify the signature, issuer, or claims. Treat all output as untrusted.',
      'Confira a assinatura, o emissor e os dados em uma ferramenta de validação. Aqui, você só lê o token.',
    ),
    'text-counter': t(
      'Characters are Unicode code points. Words are whitespace-separated tokens. Line breaks include CRLF, LF, CR, LS and PS.',
      'Caracteres são pontos de código Unicode. Palavras são separadas por espaços em branco. O contador reconhece CRLF, LF, CR, LS e PS como quebras de linha.',
    ),
  }
  const counts = live ? textCounts(input) : []
  const finalResult = live
    ? ({
        lines: [
          t('Characters', 'Caracteres'),
          t('Words', 'Palavras'),
          t('Lines', 'Linhas'),
          t('UTF-8 bytes', 'Bytes UTF-8'),
        ].map((label, index) => ({ label, value: String(counts[index]) })),
      } as Result)
    : result

  return (
    <>
      <div
        className="workbench"
        data-tool={id}
        data-layout={
          generated || id === 'color' || id === 'timestamp'
            ? 'controls'
            : live
              ? 'counts'
              : 'editor'
        }
      >
        <form className="pane" onSubmit={run} autoComplete="off">
          <div className="pane-head">
            <h2>
              {generated ? t('Settings', 'Opções') : t('Input', 'Entrada')}
            </h2>
            {!generated && (
              <div className="actions">
                {examples[id] && (
                  <button
                    type="button"
                    onClick={() => {
                      if (id === 'regex') setPattern('(\\w+)@([\\w.]+)')
                      if (id === 'timestamp') setMode('0')
                      const sample = examples[id]!
                      if (id === 'base64' && mode === '1')
                        updateInput(
                          executeOperation('base64.encode', sample) as string,
                        )
                      else if (id === 'url' && mode === '1')
                        updateInput(
                          executeOperation('url.encode', sample) as string,
                        )
                      else if (id === 'timestamp' && unit === '1')
                        updateInput(sample + '000')
                      else updateInput(sample)
                    }}
                  >
                    {t('Load example', 'Carregar exemplo')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    updateInput('')
                    setPattern('')
                  }}
                >
                  {t('Clear', 'Limpar')}
                </button>
              </div>
            )}
          </div>
          <div className="pane-body">
            {options && <div className="options">{options}</div>}
            {generated && (
              <label>
                {id === 'uuid'
                  ? t('Quantity (1–100)', 'Quantidade (1–100)')
                  : t('Length (4–128)', 'Comprimento (4–128)')}
                <input
                  type="number"
                  min={id === 'uuid' ? 1 : 4}
                  max={id === 'uuid' ? 100 : 128}
                  required
                  value={quantity}
                  onChange={(event) => {
                    clearOutput()
                    setQuantity(event.target.value)
                  }}
                />
              </label>
            )}
            {id === 'password' && (
              <fieldset>
                <legend>{t('Characters', 'Caracteres')}</legend>
                {[
                  t('Uppercase', 'Maiúsculas'),
                  t('Lowercase', 'Minúsculas'),
                  t('Numbers', 'Números'),
                  t('Symbols', 'Símbolos'),
                ].map((name, index) => (
                  <label className="check" key={name}>
                    <input
                      type="checkbox"
                      checked={sets[index]}
                      onChange={(event) => {
                        clearOutput()
                        setSets(
                          sets.map((value, position) =>
                            position === index ? event.target.checked : value,
                          ),
                        )
                      }}
                    />
                    {name}
                  </label>
                ))}
                <label className="check">
                  <input
                    type="checkbox"
                    checked={ambiguous}
                    onChange={(event) => {
                      clearOutput()
                      setAmbiguous(event.target.checked)
                    }}
                  />
                  {t('Exclude 0, O, 1, I and l', 'Excluir 0, O, 1, I e l')}
                </label>
              </fieldset>
            )}
            {id === 'regex' && (
              <>
                <label>
                  {t('Expression', 'Expressão')}
                  <input
                    className="code"
                    spellCheck={false}
                    maxLength={1000}
                    value={pattern}
                    onChange={(event) => {
                      clearOutput()
                      setPattern(event.target.value)
                    }}
                  />
                </label>
                <fieldset className="flagset">
                  <legend>Flags</legend>
                  {flags
                    .filter((flag) => {
                      try {
                        new RegExp('', flag)
                        return true
                      } catch {
                        return false
                      }
                    })
                    .map((flag) => (
                      <label className="check code" key={flag}>
                        <input
                          type="checkbox"
                          checked={activeFlags.includes(flag)}
                          onChange={(event) => {
                            clearOutput()
                            setActiveFlags(
                              event.target.checked
                                ? [...activeFlags, flag]
                                : activeFlags.filter((item) => item !== flag),
                            )
                          }}
                        />
                        {flag}
                      </label>
                    ))}
                </fieldset>
              </>
            )}
            {!generated && (
              <label>
                {id === 'jwt'
                  ? 'JWT'
                  : id === 'color'
                    ? t('Color value', 'Valor da cor')
                    : id === 'timestamp'
                      ? dateInput
                        ? t('Date and time', 'Data e hora')
                        : 'Timestamp'
                      : t('Text', 'Texto')}
                {id === 'color' || id === 'timestamp' ? (
                  <input
                    className="code"
                    type={dateInput ? 'datetime-local' : 'text'}
                    step={dateInput ? '0.001' : undefined}
                    value={input}
                    onChange={(event) => updateInput(event.target.value)}
                  />
                ) : (
                  <textarea
                    className="editor"
                    spellCheck={false}
                    autoCapitalize="off"
                    value={input}
                    onChange={(event) => updateInput(event.target.value)}
                  />
                )}
              </label>
            )}
            {id === 'color' && (
              <label>
                {t('Color picker', 'Seletor de cor')}
                <input
                  type="color"
                  value={
                    result?.swatch ??
                    (/^#[a-f\d]{6}$/i.test(input) ? input : '#96601f')
                  }
                  onChange={(event) => updateInput(event.target.value)}
                />
              </label>
            )}
            {id === 'timestamp' && (
              <button type="button" onClick={now}>
                {t('Use current time', 'Usar horário atual')}
              </button>
            )}
            {error && (
              <p className="error" role="alert">
                {errors[error]?.[language === 'pt' ? 1 : 0] ??
                  errors.operation[language === 'pt' ? 1 : 0]}
              </p>
            )}
            {!live && (
              <div className="actions">
                <button className="primary" type="submit" disabled={busy}>
                  {busy
                    ? t('Running…', 'Processando…')
                    : generated
                      ? t('Generate', 'Gerar')
                      : id === 'json'
                        ? [
                            t('Format', 'Formatar'),
                            t('Minify', 'Minificar'),
                            t('Validate', 'Validar'),
                          ][Number(mode)]
                        : id === 'base64' || id === 'url'
                          ? mode === '0'
                            ? t('Encode', 'Codificar')
                            : t('Decode', 'Decodificar')
                          : id === 'regex'
                            ? t('Test expression', 'Testar expressão')
                            : id === 'hash'
                              ? t('Calculate hash', 'Calcular hash')
                              : id === 'jwt'
                                ? t('Decode', 'Decodificar')
                                : t('Convert', 'Converter')}
                </button>
                {busy && id === 'regex' && (
                  <button type="button" onClick={clearOutput}>
                    {t('Cancel', 'Cancelar')}
                  </button>
                )}
              </div>
            )}
          </div>
        </form>
        <ToolResult
          id={id}
          language={language}
          finalResult={finalResult}
          copy={copy}
          feedback={feedback}
          transfer={transfer}
        />
      </div>
      {notes[id] && <p className="tool-note">{notes[id]}</p>}
    </>
  )
}
