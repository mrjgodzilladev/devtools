import { checkSize, requireUnicode } from './transforms.ts'

export const algorithms = ['SHA-256', 'SHA-384', 'SHA-512'] as const
export async function hash(
  input: string,
  algorithm: (typeof algorithms)[number],
) {
  checkSize(input)
  requireUnicode(input)
  const result = await crypto.subtle.digest(
    algorithm,
    new TextEncoder().encode(input),
  )
  return Array.from(new Uint8Array(result), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('')
}

function bounded(value: number, minimum: number, maximum: number) {
  if (!Number.isSafeInteger(value) || value < minimum || value > maximum)
    throw new Error('range')
  return value
}

export function uuid(count: number) {
  return Array.from({ length: bounded(count, 1, 100) }, () =>
    crypto.randomUUID(),
  )
}

export const characterSets = [
  'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  'abcdefghijklmnopqrstuvwxyz',
  '0123456789',
  '!@#$%^&*()-_=+[]{};:,.?',
]

function randomIndex(size: number) {
  const byte = new Uint8Array(1)
  const ceiling = 256 - (256 % size)
  do {
    crypto.getRandomValues(byte)
  } while (byte[0] >= ceiling)
  return byte[0] % size
}

export function password(
  length: number,
  enabled: boolean[],
  excludeAmbiguous: boolean,
) {
  bounded(length, 4, 128)
  const sets = characterSets
    .filter((_, index) => enabled[index])
    .map((set) => (excludeAmbiguous ? set.replace(/[0O1Il]/g, '') : set))
  if (!sets.length) throw new Error('sets')
  const all = sets.join('')
  // Reject candidates missing a selected set. Each accepted password has
  // equal probability among all strings meeting the selected constraints.
  for (;;) {
    const candidate = Array.from({ length }, () => all[randomIndex(all.length)])
    if (sets.every((set) => candidate.some((char) => set.includes(char))))
      return candidate.join('')
  }
}
