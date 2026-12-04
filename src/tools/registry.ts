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
    description: ['Generate UUID v4 identifiers.', 'Gere um ou mais UUIDs v4.'],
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
      'Find matches and see what each group captured.',
      'Encontre correspondências e veja o que cada grupo capturou.',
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
      'Change text to camelCase, snake_case, and other styles.',
      'Mude o texto para camelCase, snake_case e outros estilos.',
    ],
  },
  {
    id: 'jwt',
    category: 'security',
    icon: '◇',
    name: ['JWT Inspector', 'Inspetor de JWT'],
    description: [
      'Read the header, payload and timestamps.',
      'Leia o cabeçalho, o payload e os horários do token.',
    ],
  },
  {
    id: 'json-tree',
    category: 'data',
    icon: '⌘',
    name: ['JSON Tree Viewer', 'Árvore JSON'],
    description: [
      'Browse JSON values and types.',
      'Explore valores e tipos JSON.',
    ],
  },
  {
    id: 'json-path',
    category: 'data',
    icon: '/',
    name: ['JSON Path Inspector', 'Inspetor de caminhos JSON'],
    description: [
      'Resolve JSON Pointer paths.',
      'Consulte caminhos com JSON Pointer.',
    ],
  },
  {
    id: 'json-csv',
    category: 'data',
    icon: '↔',
    name: ['JSON/CSV Converter', 'Conversor JSON/CSV'],
    description: [
      'Convert string tables between JSON and CSV.',
      'Converta tabelas textuais entre JSON e CSV.',
    ],
  },
  {
    id: 'text-diff',
    category: 'text',
    icon: '±',
    name: ['Text Diff', 'Comparação de texto'],
    description: ['Compare text by line.', 'Compare textos por linha.'],
  },
  {
    id: 'json-diff',
    category: 'data',
    icon: '≠',
    name: ['JSON Diff', 'Comparação JSON'],
    description: [
      'Compare JSON values by structure.',
      'Compare valores JSON pela estrutura.',
    ],
  },
  {
    id: 'query-string',
    category: 'web',
    icon: '?',
    name: ['Query String Builder', 'Editor de query string'],
    description: [
      'Build and read ordered query pairs.',
      'Monte e leia pares ordenados de consulta.',
    ],
  },
  {
    id: 'string-escape',
    category: 'encoding',
    icon: '\\',
    name: ['String Escape', 'Escape de strings'],
    description: [
      'Escape or read a JSON string literal.',
      'Escape ou leia uma string literal JSON.',
    ],
  },
  {
    id: 'data-size',
    category: 'data',
    icon: 'B',
    name: ['Data Size Analyzer', 'Analisador de tamanho'],
    description: [
      'Measure UTF-8 bytes and Unicode lengths.',
      'Meça bytes UTF-8 e comprimentos Unicode.',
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
