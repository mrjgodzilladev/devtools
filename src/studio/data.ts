import { checkSize, formatJson, requireUnicode } from '../tools/transforms.ts'

export type Json =
  null | boolean | number | string | Json[] | { [key: string]: Json }
export type Node = { path: string; type: string; value: string }

export function readJson(input: string): Json {
  const compact = formatJson(input, 0)
  // Inspect tokens before JSON.parse so unsupported numbers and duplicate keys fail explicitly.
  const tokens =
    compact.match(/"(?:\\[\s\S]|[^"\\])*"|[^\s{}\[\]:,"]+|[{}\[\]:,]/g) ?? []
  const stack: (Set<string> | null)[] = []
  for (const [index, token] of tokens.entries()) {
    if (token === '{' || token === '[') {
      stack.push(token === '{' ? new Set() : null)
      if (stack.length > 40) throw new Error('depth')
    } else if (token === '}' || token === ']') stack.pop()
    else if (token.startsWith('"') && tokens[index + 1] === ':') {
      const key = JSON.parse(token) as string
      const keys = stack.at(-1)
      if (keys?.has(key)) throw new Error('duplicate')
      keys?.add(key)
    } else if (/^-?\d/.test(token)) {
      const number = Number(token)
      if (
        !Number.isFinite(number) ||
        (Number.isInteger(number) && !Number.isSafeInteger(number))
      )
        throw new Error('precision')
    }
  }
  return JSON.parse(compact) as Json
}

function node(path: string, value: Json): Node {
  if (value === null) return { path, type: 'null', value: 'null' }
  const type = Array.isArray(value) ? 'array' : typeof value
  return {
    path,
    type,
    value:
      typeof value === 'object'
        ? String(Object.keys(value).length)
        : JSON.stringify(value),
  }
}
const escapePointer = (key: string) =>
  key.replace(/~/g, '~0').replace(/\//g, '~1')

export function jsonTree(value: Json): Node[] {
  const nodes: Node[] = []
  function visit(item: Json, path: string) {
    if (nodes.length >= 2_000 || path.length > 2_048) throw new Error('limit')
    nodes.push(node(path, item))
    if (item !== null && typeof item === 'object')
      for (const [key, child] of Object.entries(item))
        visit(child, path + '/' + escapePointer(key))
  }
  visit(value, '')
  return nodes
}

export function resolvePointer(value: Json, path: string): Node {
  checkSize(path, 2_048)
  if (path && (!path.startsWith('/') || /~(?![01])/.test(path)))
    throw new Error('pointer')
  for (const segment of path ? path.slice(1).split('/') : []) {
    const key = segment.replace(/~1/g, '/').replace(/~0/g, '~')
    if (
      value === null ||
      typeof value !== 'object' ||
      !Object.hasOwn(value, key) ||
      (Array.isArray(value) && !/^(0|[1-9]\d*)$/.test(key))
    )
      throw new Error('pointer')
    value = (value as Record<string, Json>)[key]
  }
  return { ...node(path, value), value: JSON.stringify(value, null, 2) }
}

export function parseCsv(input: string): string[][] {
  checkSize(input)
  if (!input) throw new Error('csv')
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let state: 'start' | 'plain' | 'quoted' | 'closed' = 'start'
  function finishField() {
    row.push(field)
    if (row.length > 100) throw new Error('limit')
    field = ''
    state = 'start'
  }
  function finishRow() {
    finishField()
    rows.push(row)
    if (rows.length > 2_001) throw new Error('limit')
    row = []
  }
  for (let index = 0; index < input.length; index++) {
    const char = input[index]
    if (state === 'quoted') {
      if (char !== '"') field += char
      else if (input[index + 1] === '"') {
        field += '"'
        index++
      } else state = 'closed'
    } else if (char === ',') finishField()
    else if (char === '\n' || char === '\r') {
      if (char === '\r' && input[index + 1] === '\n') index++
      finishRow()
      if (index === input.length - 1) return rows
    } else if (char === '"' && state === 'start') state = 'quoted'
    else {
      if (char === '"' || state === 'closed') throw new Error('csv')
      field += char
      state = 'plain'
    }
  }
  if (state === 'quoted') throw new Error('csv')
  finishRow()
  return rows
}

export function csvToJson(input: string) {
  const [header, ...rows] = parseCsv(input)
  if (header.some((name) => !name) || new Set(header).size !== header.length)
    throw new Error('csv')
  if (rows.some((row) => row.length !== header.length)) throw new Error('csv')
  const result = JSON.stringify(
    rows.map((row) =>
      Object.fromEntries(header.map((name, index) => [name, row[index]])),
    ),
    null,
    2,
  )
  checkSize(result, 500_000)
  return result
}

export function jsonToCsv(input: string) {
  const value = readJson(input)
  if (!Array.isArray(value) || !value.length) throw new Error('table')
  const first = value[0]
  if (!first || typeof first !== 'object' || Array.isArray(first))
    throw new Error('table')
  const header = Object.keys(first)
  if (
    !header.length ||
    header.length > 100 ||
    header.some((key) => !key) ||
    value.length > 2_000
  )
    throw new Error('table')
  function quote(text: string) {
    if (/^[\s\p{Cc}\p{Cf}]*[=+@\-＝＋＠－]|^[\s\p{Cf}]*\p{Cc}/u.test(text))
      throw new Error('formula')
    return '"' + text.replace(/"/g, '""') + '"'
  }
  return [
    header.map(quote).join(','),
    ...value.map((row) => {
      if (
        !row ||
        typeof row !== 'object' ||
        Array.isArray(row) ||
        Object.keys(row).length !== header.length
      )
        throw new Error('table')
      return header
        .map((key) => {
          const cell = row[key]
          if (!Object.hasOwn(row, key) || typeof cell !== 'string')
            throw new Error('table')
          return quote(cell)
        })
        .join(',')
    }),
  ].join('\r\n')
}

export function queryString(input: string, decode: boolean) {
  checkSize(input)
  if (decode) {
    const query = input.startsWith('?') ? input.slice(1) : input
    requireUnicode(query)
    const decodeField = (value: string) =>
      decodeURIComponent(value.replaceAll('+', ' '))
    const pairs = query
      .split('&')
      .filter(Boolean)
      .map((field) => {
        const separator = field.indexOf('=')
        return separator < 0
          ? [decodeField(field), '']
          : [
              decodeField(field.slice(0, separator)),
              decodeField(field.slice(separator + 1)),
            ]
      })
    return JSON.stringify(pairs, null, 2)
  }
  const pairs = readJson(input)
  if (!Array.isArray(pairs) || pairs.length > 2_000) throw new Error('query')
  const query = new URLSearchParams()
  for (const pair of pairs) {
    if (
      !Array.isArray(pair) ||
      pair.length !== 2 ||
      typeof pair[0] !== 'string' ||
      typeof pair[1] !== 'string'
    )
      throw new Error('query')
    requireUnicode(pair[0])
    requireUnicode(pair[1])
    query.append(pair[0], pair[1])
  }
  return query.toString()
}

export function escapeString(input: string, decode: boolean) {
  checkSize(input)
  if (!decode) return JSON.stringify(input)
  const value = readJson(input)
  if (typeof value !== 'string') throw new Error('string')
  return value
}

export function dataSize(input: string) {
  checkSize(input)
  return {
    utf8: new TextEncoder().encode(input).length,
    utf16: input.length,
    codePoints: Array.from(input).length,
  }
}
