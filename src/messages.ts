import type { Pair } from './tools/registry'

export const errors: Record<string, Pair> = {
  limit: [
    'Too much data. Try a smaller input.',
    'O tamanho passou do limite. Tente com menos dados.',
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
    'Base64 inválido. Confira os caracteres, o tamanho e os sinais de = no fim.',
  ],
  unicode: [
    'Text contains an unpaired UTF-16 surrogate.',
    'O texto contém um substituto UTF-16 sem par.',
  ],
  utf8: [
    'The decoded bytes do not form valid UTF-8 text.',
    'Os bytes decodificados não formam texto UTF-8 válido.',
  ],
  url: [
    'Invalid URL component. Check any % escapes.',
    'Componente de URL inválido. Confira as sequências com %.',
  ],
  jwt: [
    'Invalid JWT. Check the header, payload, and signature segments.',
    'JWT inválido. Confira os trechos de cabeçalho, payload e assinatura.',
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
    'A expressão demorou demais. Tente um padrão mais simples.',
  ],
  operation: [
    'Could not process the input. Check browser support and use HTTPS or localhost.',
    'Não foi possível processar a entrada. Confira se o navegador é compatível e use HTTPS ou localhost.',
  ],
}
