import type { Pair } from './tools/registry'

export const errors: Record<string, Pair> = {
  limit: [
    'The input or output exceeds the size limit.',
    'A entrada ou saída excede o limite de tamanho.',
  ],
  depth: [
    'JSON formatting supports up to 100 nested levels.',
    'A formatação aceita até 100 níveis de aninhamento.',
  ],
  json: [
    'Invalid JSON. Check quotes, commas and brackets.',
    'JSON inválido. Confira aspas, vírgulas e delimitadores.',
  ],
  base64: [
    'Invalid Base64 alphabet, length or padding.',
    'Alfabeto, comprimento ou preenchimento Base64 inválido.',
  ],
  utf8: [
    'The decoded bytes do not form valid UTF-8 text.',
    'Os bytes decodificados não formam texto UTF-8 válido.',
  ],
  url: [
    'Invalid URL component or percent escape.',
    'Componente de URL ou sequência percentual inválida.',
  ],
  jwt: [
    'Malformed compact JWT header, payload or signature segment.',
    'Segmento de cabeçalho, conteúdo ou assinatura do JWT malformado.',
  ],
  color: [
    'Use #RGB, #RRGGBB, rgb(0, 0, 0) or hsl(0, 0%, 0%).',
    'Use #RGB, #RRGGBB, rgb(0, 0, 0) ou hsl(0, 0%, 0%).',
  ],
  date: [
    'Enter a valid date or timestamp in the selected unit.',
    'Informe uma data ou um timestamp válido na unidade selecionada.',
  ],
  sets: [
    'Select at least one character set.',
    'Selecione pelo menos um conjunto de caracteres.',
  ],
  range: [
    'Enter a whole number within the indicated range.',
    'Informe um inteiro dentro do intervalo indicado.',
  ],
  regex: [
    'Invalid regular expression or flags.',
    'Expressão regular ou flags inválidas.',
  ],
  timeout: [
    'The expression exceeded the time limit. Try a simpler pattern.',
    'A expressão excedeu o tempo limite. Tente um padrão mais simples.',
  ],
  operation: [
    'This operation failed. Check browser support and use HTTPS or localhost.',
    'A operação falhou. Confira o suporte do navegador e use HTTPS ou localhost.',
  ],
}
