import { checkSize } from './transforms.ts'

export const REGEX_TIMEOUT = 800
export const MATCH_LIMIT = 100
export interface RegexRequest {
  pattern: string
  flags: string
  input: string
}

export function validateRegex({ pattern, input }: RegexRequest) {
  checkSize(pattern, 1_000)
  checkSize(input, 20_000)
}

export function matchRegex(request: RegexRequest) {
  validateRegex(request)
  const { pattern, flags, input } = request
  let regex: RegExp
  try {
    regex = new RegExp(pattern, flags)
  } catch {
    throw new Error('regex')
  }
  const matches = []
  let outputSize = 0
  for (;;) {
    const match = regex.exec(input)
    if (!match) return { matches, truncated: false }
    if (matches.length === MATCH_LIMIT) return { matches, truncated: true }
    const groups = Array.from(match).slice(1)
    outputSize +=
      match[0].length +
      groups.reduce((size, group) => size + (group?.length ?? 0) + 1, 0)
    if (outputSize > 80_000) return { matches, truncated: true }
    matches.push({
      index: match.index,
      value: match[0],
      groups,
      named: match.groups,
    })
    if (!regex.global) return { matches, truncated: false }
    if (!match[0]) {
      const point = input.codePointAt(regex.lastIndex)
      regex.lastIndex +=
        flags.includes('u') && point !== undefined && point > 0xffff ? 2 : 1
    }
  }
}
