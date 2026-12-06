export const INPUT_LIMIT = 100_000
export type Language = 'en' | 'pt'
export function checkSize(value: string, limit = INPUT_LIMIT) {
  if (value.length > limit) throw new Error('limit')
}

export function formatJson(input: string, width: 0 | 2 | 4 | '\t'): string {
  checkSize(input)
  // Validate the grammar, then retain the original lexemes, including duplicate
  // keys, escaped characters, precision and exponent spelling.
  try {
    JSON.parse(input)
  } catch {
    throw new Error('json')
  }
  const tokens =
    input.match(/"(?:\\[\s\S]|[^"\\])*"|[^\s{}\[\]:,"]+|[{}\[\]:,]/g) ?? []
  if (!width) return tokens.join('')
  const indent = width === '\t' ? width : ' '.repeat(width)
  let depth = 0
  let output = ''
  const newline = () => '\n' + indent.repeat(depth)
  tokens.forEach((token, index) => {
    const previous = tokens[index - 1]
    const next = tokens[index + 1]
    if (token === '{' || token === '[') {
      depth++
      if (depth > 100) throw new Error('depth')
      output += token
      if (next !== '}' && next !== ']') output += newline()
    } else if (token === '}' || token === ']') {
      depth--
      if (previous !== '{' && previous !== '[') output += newline()
      output += token
    } else if (token === ',') output += token + newline()
    else output += token === ':' ? ': ' : token
    if (output.length > 500_000) throw new Error('limit')
  })
  return output
}

export function requireUnicode(input: string) {
  if (/[\uD800-\uDFFF]/u.test(input)) throw new Error('unicode')
}

const encoder = new TextEncoder()
export function encodeBase64(input: string) {
  checkSize(input)
  requireUnicode(input)
  const bytes = encoder.encode(input)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

export function decodeBase64(input: string) {
  checkSize(input, 600_000)
  const clean = input.replace(/[\t\n\f\r ]/g, '')
  if (
    !/^[A-Za-z0-9+/]*={0,2}$/.test(clean) ||
    clean.length % 4 === 1 ||
    (clean.includes('=') && clean.length % 4 !== 0)
  )
    throw new Error('base64')
  let decoded: string
  try {
    decoded = atob(clean)
  } catch {
    throw new Error('base64')
  }
  if (btoa(decoded).replace(/=+$/, '') !== clean.replace(/=+$/, ''))
    throw new Error('base64')
  try {
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(
      Uint8Array.from(decoded, (char) => char.charCodeAt(0)),
    )
  } catch {
    throw new Error('utf8')
  }
}

export function urlComponent(input: string, decode: boolean) {
  checkSize(input)
  try {
    requireUnicode(input)
    return decode ? decodeURIComponent(input) : encodeURIComponent(input)
  } catch {
    throw new Error('url')
  }
}

export function textCounts(input: string) {
  checkSize(input)
  let characters = 0
  for (const character of input) {
    if (character) characters++
  }
  return [
    characters,
    input.trim().split(/\s+/u).filter(Boolean).length,
    input ? input.split(/\r\n|[\n\r\u2028\u2029]/u).length : 0,
    encoder.encode(input).length,
  ]
}

export const caseModes = [
  'UPPERCASE',
  'lowercase',
  'camelCase',
  'PascalCase',
  'snake_case',
  'kebab-case',
  'Title Case',
] as const
export function convertCase(input: string, mode: (typeof caseModes)[number]) {
  checkSize(input)
  if (mode === 'UPPERCASE') return input.toUpperCase()
  if (mode === 'lowercase') return input.toLowerCase()
  const words = (
    input
      .replace(/([\p{Ll}\p{N}\p{M}])(\p{Lu})/gu, '$1 $2')
      .replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu, '$1 $2')
      .match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}]*/gu) ?? []
  ).map((word) => word.toLowerCase())
  const title = (word: string) =>
    word.replace(/^./u, (char) => char.toUpperCase())
  if (mode === 'snake_case') return words.join('_')
  if (mode === 'kebab-case') return words.join('-')
  if (mode === 'Title Case') return words.map(title).join(' ')
  return words
    .map((word, index) =>
      mode === 'camelCase' && index === 0 ? word : title(word),
    )
    .join('')
}

export function inspectJwt(input: string) {
  checkSize(input, 24_000)
  const parts = input.trim().split('.')
  if (
    parts.length !== 3 ||
    !parts[0] ||
    !parts[1] ||
    parts.some(
      (part) => !/^[A-Za-z0-9_-]*$/.test(part) || part.length % 4 === 1,
    )
  )
    throw new Error('jwt')
  const fromUrl = (segment: string) =>
    segment.replace(/-/g, '+').replace(/_/g, '/')
  const parse = (segment: string) => {
    const raw = decodeBase64(fromUrl(segment))
    const value: unknown = JSON.parse(raw)
    if (!value || typeof value !== 'object' || Array.isArray(value))
      throw new Error('jwt')
    return { raw: formatJson(raw, 2), value: value as Record<string, unknown> }
  }
  try {
    const header = parse(parts[0])
    const { raw: payload, value } = parse(parts[1])
    if (
      typeof header.value.alg !== 'string' ||
      !header.value.alg ||
      (header.value.alg === 'none') !== (parts[2] === '')
    )
      throw new Error('jwt')
    const times = ['iat', 'nbf', 'exp'].flatMap((key) => {
      const valueAtKey = value[key]
      if (typeof valueAtKey !== 'number') return []
      const date = new Date(valueAtKey * 1000)
      return Number.isFinite(date.getTime())
        ? [[key, date.toISOString()] as const]
        : []
    })
    return { header: header.raw, payload, times }
  } catch {
    throw new Error('jwt')
  }
}
