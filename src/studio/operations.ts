import { algorithms, hash } from '../tools/generators.ts'
import {
  decodeBase64,
  encodeBase64,
  formatJson,
  urlComponent,
} from '../tools/transforms.ts'
import { readJson } from './data.ts'
import type { Category, Pair } from '../tools/registry.ts'

export type DataType = 'text' | 'json' | 'base64' | 'hex'
export interface Operation {
  id: string
  version: 1
  name: Pair
  description: Pair
  category: Category
  example: string
  input: readonly DataType[]
  output: DataType
  options: readonly string[]
  pipeline: boolean
  errors: readonly string[]
  limit: number
  execute: (text: string, option: string) => string | Promise<string>
}

export const pipelineLimit = 100_000
export const stageLimit = 12
export const pipelineResultsLimit = 400_000
const allText: DataType[] = ['text', 'json', 'base64', 'hex']
export const operations: readonly Operation[] = [
  {
    id: 'json.minify',
    errors: ['json', 'depth', 'limit'],
    version: 1,
    name: ['Minify JSON', 'Minificar JSON'],
    description: [
      'Validate and remove insignificant whitespace.',
      'Valida e remove espaços insignificantes.',
    ],
    category: 'data',
    example: '{ "ready": true }',
    input: ['text', 'json'],
    output: 'json',
    options: [],
    pipeline: true,
    limit: pipelineLimit,
    execute: (text) => formatJson(text, 0),
  },
  {
    id: 'json.format',
    errors: ['json', 'depth', 'limit'],
    version: 1,
    name: ['Format JSON', 'Formatar JSON'],
    description: [
      'Validate and indent JSON.',
      'Valida e aplica recuo ao JSON.',
    ],
    category: 'data',
    example: '{"ready":true}',
    input: ['text', 'json'],
    output: 'json',
    options: ['2', '4', 'tab'],
    pipeline: true,
    limit: pipelineLimit,
    execute: (text, option) =>
      formatJson(text, option === 'tab' ? '\t' : option === '4' ? 4 : 2),
  },
  {
    id: 'base64.encode',
    errors: ['unicode', 'limit'],
    version: 1,
    name: ['Encode Base64', 'Codificar Base64'],
    description: [
      'Encode UTF-8 text as Base64.',
      'Codifica texto UTF-8 em Base64.',
    ],
    category: 'encoding',
    example: 'Olá!',
    input: allText,
    output: 'base64',
    options: [],
    pipeline: true,
    limit: pipelineLimit,
    execute: encodeBase64,
  },
  {
    id: 'base64.decode',
    errors: ['base64', 'utf8', 'limit'],
    version: 1,
    name: ['Decode Base64', 'Decodificar Base64'],
    description: [
      'Decode Base64 into UTF-8 text.',
      'Decodifica Base64 em texto UTF-8.',
    ],
    category: 'encoding',
    example: 'T2zDoSE=',
    input: ['text', 'base64'],
    output: 'text',
    options: [],
    pipeline: true,
    limit: 600_000,
    execute: decodeBase64,
  },
  {
    id: 'digest',
    errors: ['unicode', 'limit', 'operation'],
    version: 1,
    name: ['Compute digest', 'Calcular hash'],
    description: [
      'Compute a hexadecimal Web Crypto digest.',
      'Calcula um hash hexadecimal com Web Crypto.',
    ],
    category: 'security',
    example: 'abc',
    input: allText,
    output: 'hex',
    options: algorithms,
    pipeline: true,
    limit: pipelineLimit,
    execute: (text, option) =>
      hash(
        text,
        algorithms.find((value) => value === option)!,
      ),
  },
  {
    id: 'url.encode',
    errors: ['url', 'limit'],
    version: 1,
    name: ['Encode URL component', 'Codificar componente de URL'],
    description: [
      'Percent-encode a single URL component.',
      'Codifica um componente de URL.',
    ],
    category: 'web',
    example: 'olá mundo',
    input: allText,
    output: 'text',
    options: [],
    pipeline: true,
    limit: pipelineLimit,
    execute: (text) => urlComponent(text, false),
  },
  {
    id: 'url.decode',
    errors: ['url', 'limit'],
    version: 1,
    name: ['Decode URL component', 'Decodificar componente de URL'],
    description: [
      'Decode percent escapes in a URL component.',
      'Decodifica escapes em um componente de URL.',
    ],
    category: 'web',
    example: 'ol%C3%A1',
    input: ['text'],
    output: 'text',
    options: [],
    pipeline: true,
    limit: pipelineLimit,
    execute: (text) => urlComponent(text, true),
  },
]

export const findOperation = (id: string) =>
  operations.find((item) => item.id === id)

export function executeOperation(id: string, text: string, option = '') {
  const operation = findOperation(id)
  if (
    !operation ||
    (operation.options.length
      ? !operation.options.includes(option)
      : option !== '')
  )
    throw new Error('operation')
  if (text.length > operation.limit) throw new Error('limit')
  return operation.execute(text, option)
}

export interface Stage {
  id: string
  enabled: boolean
  option: string
}

export const recipeLimit = 8_192
export function parseRecipe(raw: string): Stage[] {
  if (raw.length > recipeLimit) throw new Error('limit')
  const value = readJson(raw)
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.keys(value).length !== 2 ||
    value.version !== 1 ||
    !Array.isArray(value.stages) ||
    value.stages.length > stageLimit
  )
    throw new Error('recipe')
  return value.stages.map((stage) => {
    if (
      !stage ||
      typeof stage !== 'object' ||
      Array.isArray(stage) ||
      Object.keys(stage).length !== 3 ||
      typeof stage.id !== 'string' ||
      typeof stage.enabled !== 'boolean' ||
      typeof stage.option !== 'string'
    )
      throw new Error('recipe')
    const operation = findOperation(stage.id)
    if (
      !operation?.pipeline ||
      (operation.options.length
        ? !operation.options.includes(stage.option)
        : stage.option !== '')
    )
      throw new Error('recipe')
    return { id: operation.id, enabled: stage.enabled, option: stage.option }
  })
}

export const serializeRecipe = (stages: Stage[]) =>
  JSON.stringify(
    {
      version: 1,
      stages: stages.map(({ id, option, enabled }) => ({
        id,
        option,
        enabled,
      })),
    },
    null,
    2,
  )

export function incompatibleStage(stages: Stage[]) {
  let type: DataType = 'text'
  return stages.findIndex((stage) => {
    if (!stage.enabled) return false
    const operation = findOperation(stage.id)
    if (!operation || !operation.input.includes(type)) return true
    type = operation.output
    return false
  })
}
