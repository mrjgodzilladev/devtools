import { readJson, type Json } from './data.ts'
import { checkSize } from '../tools/transforms.ts'

export type Change = {
  kind: 'added' | 'removed' | 'changed'
  path: string
  before?: string
  after?: string
}
export function diffJson(left: string, right: string): Change[] {
  const result: Change[] = []
  function visit(
    before: Json | undefined,
    after: Json | undefined,
    path: string,
  ) {
    if (result.length >= 1_000 || path.length > 2_048) throw new Error('limit')
    if (before === after) return
    if (
      before &&
      after &&
      typeof before === 'object' &&
      typeof after === 'object' &&
      Array.isArray(before) === Array.isArray(after)
    ) {
      for (const key of new Set([
        ...Object.keys(before),
        ...Object.keys(after),
      ])) {
        visit(
          Object.hasOwn(before, key)
            ? (before as Record<string, Json>)[key]
            : undefined,
          Object.hasOwn(after, key)
            ? (after as Record<string, Json>)[key]
            : undefined,
          path + '/' + key.replace(/~/g, '~0').replace(/\//g, '~1'),
        )
      }
    } else
      result.push({
        kind:
          before === undefined
            ? 'added'
            : after === undefined
              ? 'removed'
              : 'changed',
        path,
        before: JSON.stringify(before),
        after: JSON.stringify(after),
      })
  }
  visit(readJson(left), readJson(right), '')
  return result
}

export function diffText(left: string, right: string): Change[] {
  checkSize(left)
  checkSize(right)
  const a = left ? left.split(/\r\n|\n|\r/) : []
  const b = right ? right.split(/\r\n|\n|\r/) : []
  if (a.length > 1_000 || b.length > 1_000) throw new Error('limit')
  const stride = b.length + 1
  const scores = new Uint16Array((a.length + 1) * stride)
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--) {
      const at = i * stride + j
      scores[at] =
        a[i] === b[j]
          ? scores[at + stride + 1] + 1
          : Math.max(scores[at + 1], scores[at + stride])
    }
  const result: Change[] = []
  let i = 0
  let j = 0
  let pendingRemoval: Change | undefined
  while (i < a.length || j < b.length) {
    if (a[i] === b[j]) {
      pendingRemoval = undefined
      i++
      j++
      continue
    }
    const removed =
      i < a.length &&
      (j === b.length ||
        scores[(i + 1) * stride + j] >= scores[i * stride + j + 1])
    if (removed) {
      pendingRemoval = { kind: 'removed', path: String(i + 1), before: a[i++] }
      result.push(pendingRemoval)
    } else if (pendingRemoval) {
      pendingRemoval.kind = 'changed'
      pendingRemoval.after = b[j++]
      pendingRemoval = undefined
    } else result.push({ kind: 'added', path: String(j + 1), after: b[j++] })
  }
  return result
}
