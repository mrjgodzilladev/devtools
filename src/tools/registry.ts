export const categories = [
  'data',
  'encoding',
  'security',
  'text',
  'web',
] as const
export type Category = (typeof categories)[number]
export type Pair = readonly [string, string]
export const tools = [
  {
    id: 'json',
    category: 'data',
    icon: '{ }',
    name: ['JSON Formatter', 'Formatador JSON'],
    description: [
      'Format, minify and validate JSON.',
      'Formate, minifique e valide JSON.',
    ],
  },
  {
    id: 'base64',
    category: 'encoding',
    icon: '64',
    name: ['Base64', 'Base64'],
    description: [
      'Encode and decode UTF-8 text.',
      'Codifique e decodifique texto UTF-8.',
    ],
  },
  {
    id: 'uuid',
    category: 'data',
    icon: '#',
    name: ['UUID Generator', 'Gerador de UUID'],
    description: [
      'Generate UUID v4 identifiers.',
      'Gere identificadores UUID v4.',
    ],
  },
  {
    id: 'hash',
    category: 'security',
    icon: '⊞',
    name: ['Hash Generator', 'Gerador de hash'],
    description: [
      'Compute SHA-256, SHA-384 and SHA-512.',
      'Calcule SHA-256, SHA-384 e SHA-512.',
    ],
  },
  {
    id: 'regex',
    category: 'text',
    icon: '.*',
    name: ['Regex Tester', 'Testador de regex'],
    description: [
      'Find matches and inspect capture groups.',
      'Encontre correspondências e inspecione grupos.',
    ],
  },
  {
    id: 'color',
    category: 'web',
    icon: '◈',
    name: ['Color Converter', 'Conversor de cores'],
    description: [
      'Convert between HEX, RGB and HSL.',
      'Converta entre HEX, RGB e HSL.',
    ],
  },
  {
    id: 'url',
    category: 'encoding',
    icon: '%/',
    name: ['URL Encoder / Decoder', 'Codificação de URL'],
    description: [
      'Encode and decode URL components.',
      'Codifique e decodifique componentes de URL.',
    ],
  },
  {
    id: 'timestamp',
    category: 'web',
    icon: '◷',
    name: ['Unix Timestamp Converter', 'Conversor de timestamp Unix'],
    description: [
      'Convert Unix time to local and UTC dates.',
      'Converta tempo Unix em datas locais e UTC.',
    ],
  },
  {
    id: 'password',
    category: 'security',
    icon: '•••',
    name: ['Password Generator', 'Gerador de senhas'],
    description: [
      'Generate passwords with Web Crypto.',
      'Gere senhas com Web Crypto.',
    ],
  },
  {
    id: 'text-counter',
    category: 'text',
    icon: '¶',
    name: ['Text Counter', 'Contador de texto'],
    description: [
      'Count Unicode characters, words, lines and bytes.',
      'Conte caracteres Unicode, palavras, linhas e bytes.',
    ],
  },
  {
    id: 'case-converter',
    category: 'text',
    icon: 'Aa',
    name: ['Case Converter', 'Conversor de caixa'],
    description: [
      'Switch between seven text casing styles.',
      'Alterne entre sete estilos de caixa.',
    ],
  },
  {
    id: 'jwt',
    category: 'security',
    icon: '◇',
    name: ['JWT Inspector', 'Inspetor de JWT'],
    description: [
      'Read the header, payload and timestamps.',
      'Leia o cabeçalho, o payload e as datas.',
    ],
  },
] as const satisfies readonly {
  id: string
  category: Category
  icon: string
  name: Pair
  description: Pair
}[]

export type Tool = (typeof tools)[number]
export type ToolId = Tool['id']
export const categoryNames = {
  data: ['Data', 'Dados'],
  encoding: ['Encoding', 'Codificação'],
  security: ['Security', 'Segurança'],
  text: ['Text', 'Texto'],
  web: ['Web', 'Web'],
} as const

export function findTool(id: string) {
  return tools.find((tool) => tool.id === id)
}

const normalize = (input: string) =>
  input.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
export function searchTools(query: string, category: Category | 'all' = 'all') {
  const terms = normalize(query).trim().split(/\s+/)
  return tools.filter((tool) => {
    const haystack = normalize(
      [
        tool.id,
        ...tool.name,
        ...tool.description,
        ...categoryNames[tool.category],
      ].join(' '),
    )
    return (
      (category === 'all' || tool.category === category) &&
      terms.every((term) => haystack.includes(term))
    )
  })
}
