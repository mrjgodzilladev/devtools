import test from 'node:test'
import assert from 'node:assert/strict'
import {
  caseModes,
  convertCase,
  decodeBase64,
  encodeBase64,
  formatJson,
  inspectJwt,
  textCounts,
  urlComponent,
} from '../src/tools/transforms.ts'
import { algorithms, hash, password, uuid } from '../src/tools/generators.ts'
import { color, timestamp } from '../src/tools/values.ts'
import { matchRegex } from '../src/tools/regex.ts'
import { findTool, searchTools, tools } from '../src/tools/registry.ts'
import {
  loadPreferences,
  savePreferences,
  storageKey,
} from '../src/preferences.ts'

test('JSON preserves duplicate keys, escaping, order and precision', () => {
  const original = String.raw`{ "a": 9007199254740993, "a":1e400, "n": -0, "emoji":"\u0041", "items": [ {}, [], true, null ] }`
  const compact = String.raw`{"a":9007199254740993,"a":1e400,"n":-0,"emoji":"\u0041","items":[{},[],true,null]}`
  assert.equal(formatJson(original, 0), compact)
  for (const indent of [2, 4, '\t']) {
    const expanded = formatJson(original, indent)
    assert.match(expanded, /^\{\n/)
    assert.equal(formatJson(expanded, 0), compact)
  }
  assert.equal(formatJson(' "foo" ', 2), '"foo"')
  assert.throws(() => formatJson('{x:1}', 2), /json/)
  assert.throws(() => formatJson('', 2), /json/)
  assert.throws(() => formatJson(' '.repeat(100_001), 0), /limit/)
  assert.throws(() => formatJson('['.repeat(101) + ']'.repeat(101), 2), /depth/)
})

test('Base64 validates alphabet, padding, trailing bits and UTF-8', () => {
  assert.equal(encodeBase64('foobar'), 'Zm9vYmFy')
  assert.equal(decodeBase64(' Zm9v\nYmFy '), 'foobar')
  for (const value of ['', 'Olá ☃ 𐐷', '\ufeffx'])
    assert.equal(decodeBase64(encodeBase64(value)), value)
  assert.equal(decodeBase64('YQ'), 'a')
  for (const bad of ['??', 'a', 'YQ=', 'YR==', '////'])
    assert.throws(() => decodeBase64(bad), /base64|utf8/)
  assert.throws(() => decodeBase64('A'.repeat(600_001)), /limit/)
})

test('URL component round trip and malformed escapes', () => {
  const value = 'a+b / café 🌈?x=y'
  const encoded = urlComponent(value, false)
  assert.equal(encoded, 'a%2Bb%20%2F%20caf%C3%A9%20%F0%9F%8C%88%3Fx%3Dy')
  assert.equal(urlComponent(encoded, true), value)
  assert.equal(urlComponent('', true), '')
  assert.equal(urlComponent('a+b', true), 'a+b')
  assert.throws(() => urlComponent('%FF', true), /url/)
  assert.throws(() => urlComponent('\ud800', false), /url/)
})

test('counts code points, words, line separators and bytes', () => {
  assert.deepEqual(textCounts(''), [0, 0, 0, 0])
  assert.deepEqual(textCounts('a 🌈\r\nb\u2028ç'), [8, 4, 3, 14])
  assert.deepEqual(textCounts('  '), [2, 0, 1, 2])
})

test('all seven casing modes handle symbols, numeric text and Unicode marks', () => {
  const input = 'áreaHTTP  42--Cafe\u0301'
  const output = [
    'ÁREAHTTP  42--CAFE\u0301',
    'áreahttp  42--cafe\u0301',
    'áreaHttp42Cafe\u0301',
    'ÁreaHttp42Cafe\u0301',
    'área_http_42_cafe\u0301',
    'área-http-42-cafe\u0301',
    'Área Http 42 Cafe\u0301',
  ]
  caseModes.forEach((mode, index) =>
    assert.equal(convertCase(input, mode), output[index]),
  )
  assert.equal(convertCase('★', 'camelCase'), '')
  assert.equal(convertCase('XMLParser', 'snake_case'), 'xml_parser')
})

test('JWT decodes object segments and reports recognized time claims', () => {
  const segment = (value) =>
    encodeBase64(value)
      .replace(/=/g, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
  const payload = segment('{"iat":0,"nbf":"invalid","exp":1e300,"user":"José"}')
  const header = segment('{"alg":"HS256"}')
  const inspected = inspectJwt(header + '.' + payload + '.AQ')
  assert.match(inspected.header, /HS256/)
  assert.match(inspected.payload, /José/)
  assert.deepEqual(inspected.times, [['iat', '1970-01-01T00:00:00.000Z']])
  assert.deepEqual(
    inspectJwt(segment('{"alg":"none"}') + '.' + payload + '.').times,
    inspected.times,
  )
  for (const bad of [
    'x',
    'x.y.z',
    'aa.aa.aa',
    header + '.' + payload + '.',
    header + '.' + segment('[]') + '.AQ',
    header + '.' + payload + '.AA=',
  ])
    assert.throws(() => inspectJwt(bad), /jwt/)
})

test('Web Crypto digest matches published abc vectors', async () => {
  const vectors = [
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    'cb00753f45a35e8bb5a03d699ac65007272c32ab0eded1631a8b605a43ff5bed8086072ba1e7cc2358baeca134c825a7',
    'ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f',
  ]
  for (const [index, algorithm] of algorithms.entries())
    assert.equal(await hash('abc', algorithm), vectors[index])
  await assert.rejects(hash('a'.repeat(100_001), 'SHA-256'), /limit/)
})

test('UUID v4 format and boundaries', () => {
  const values = uuid(100)
  assert.equal(new Set(values).size, 100)
  for (const value of values)
    assert.match(
      value,
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    )
  assert.equal(uuid(1).length, 1)
  for (const invalid of [0, 101, 1.2, Infinity])
    assert.throws(() => uuid(invalid), /range/)
})

test('password includes selected sets and excludes ambiguous characters', () => {
  const value = password(128, [true, true, true, true], true)
  assert.equal(value.length, 128)
  for (const pattern of [/[A-Z]/, /[a-z]/, /\d/, /[^\da-z]/i])
    assert.match(value, pattern)
  assert.doesNotMatch(value, /[0O1Il]/)
  assert.match(password(4, [false, false, true, false], false), /^\d{4}$/)
  assert.throws(() => password(4, [], true), /sets/)
  assert.throws(() => password(129, [true], true), /range/)
})

test('regex counts, captures, alternatives, empty Unicode matches and limits', () => {
  const match = (pattern, input, flags = 'g') =>
    matchRegex({ pattern, flags, input })
  assert.deepEqual(
    match('(?<first>a)(b)?', 'a ab').matches.map((result) => [
      result.index,
      result.value,
      result.named.first,
      result.groups[1],
    ]),
    [
      [0, 'a', 'a', undefined],
      [2, 'ab', 'a', 'b'],
    ],
  )
  assert.deepEqual(
    match('', '🌈', 'gu').matches.map((result) => result.index),
    [0, 2],
  )
  assert.equal(match('a', 'aa', '').matches.length, 1)
  assert.equal(match('a', 'a'.repeat(100)).truncated, false)
  assert.equal(match('a', 'a'.repeat(101)).truncated, true)
  assert.throws(() => match('(', 'a'), /regex/)
  assert.throws(() => match('a', 'a'.repeat(20_001)), /limit/)
})

test('color conversion handles positive and negative hue, RGB bounds and opaque hex', () => {
  assert.deepEqual(color('#f00'), {
    HEX: '#ff0000',
    RGB: 'rgb(255, 0, 0)',
    HSL: 'hsl(0, 100%, 50%)',
  })
  assert.equal(color('rgb(0, 255, 0)').HEX, '#00ff00')
  assert.equal(color('hsl(-120, 100%, 50%)').HEX, '#0000ff')
  assert.equal(color('hsl(720, 0%, 50%)').HEX, '#808080')
  assert.equal(color('#63e6be').RGB, 'rgb(99, 230, 190)')
  for (const bad of ['#0000', 'rgb(256,0,0)', 'hsl(0,101%,0%)', ''])
    assert.throws(() => color(bad), /color/)
})

test('timestamps preserve milliseconds, negative seconds, UTC and valid civil dates', () => {
  assert.equal(
    timestamp('0', false, false, false).toISOString(),
    '1970-01-01T00:00:00.000Z',
  )
  assert.equal(timestamp('-0.001', false, false, true).getTime(), -1)
  assert.equal(
    timestamp('+1234567890123', false, true, false).getTime(),
    1234567890123,
  )
  assert.equal(
    timestamp('2000-02-29T12:34:56.789', true, false, true).toISOString(),
    '2000-02-29T12:34:56.789Z',
  )
  assert.equal(
    timestamp('0099-12-01T01:01', true, false, true).getUTCFullYear(),
    99,
  )
  assert.equal(timestamp('2024-12-01T01:01', true, false, false).getHours(), 1)
  assert.throws(() => timestamp('2023-02-29T03:15', true, false, true), /date/)
  assert.throws(() => timestamp('1.01', false, true, false), /date/)
  assert.throws(() => timestamp('8640000000000001', false, true, false), /date/)
})

test('registry contains 20 unique tools and searches in both languages', () => {
  assert.equal(new Set(tools.map((tool) => tool.id)).size, 20)
  assert.equal(findTool('wrong'), undefined)
  assert.deepEqual(
    searchTools('gerador senha', 'security').map((tool) => tool.id),
    ['password'],
  )
  assert.ok(searchTools('CODIFICACAO').some((tool) => tool.id === 'base64'))
  assert.deepEqual(searchTools('json', 'web'), [])
  assert.equal(searchTools('').length, 20)
})

test('preferences store only supported fields and handle unavailable storage', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  let stored = ''
  const storage = {
    getItem: (key) => {
      assert.equal(key, storageKey)
      return stored
    },
    setItem: (key, value) => {
      assert.equal(key, storageKey)
      stored = value
    },
  }
  try {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: storage,
    })
    assert.equal(loadPreferences().theme, 'system')
    stored =
      '{"language":"pt","theme":"light","favorites":["uuid","uuid","invalid"],"recent":["hash"],"input":"secret"}'
    assert.deepEqual(loadPreferences(), {
      language: 'pt',
      theme: 'light',
      favorites: ['uuid'],
      recent: ['hash'],
    })
    savePreferences({ ...loadPreferences(), input: 'secret' })
    assert.doesNotMatch(stored, /secret|input/)
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('blocked')
      },
    })
    assert.deepEqual(loadPreferences().favorites, [])
    assert.doesNotThrow(() => savePreferences(loadPreferences()))
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
  }
})

test('text inputs enforce their bounds and handle empty values', async () => {
  const large = 'x'.repeat(100_001)
  for (const operation of [
    encodeBase64,
    textCounts,
    (value) => urlComponent(value, false),
    (value) => convertCase(value, 'lowercase'),
    inspectJwt,
  ])
    assert.throws(() => operation(large), /limit/)
  assert.equal(encodeBase64(''), '')
  assert.equal(convertCase('', 'PascalCase'), '')
  assert.throws(() => inspectJwt(''), /jwt/)
  assert.throws(() => timestamp('', false, false, true), /date/)
  assert.throws(
    () => matchRegex({ pattern: 'x'.repeat(1_001), input: '', flags: '' }),
    /limit/,
  )
  assert.equal(
    await hash('', 'SHA-256'),
    'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
  )
})

test('V2 operation contracts validate options, compatibility and recipe payloads', async () => {
  const { executeOperation, incompatibleStage, parseRecipe, serializeRecipe } =
    await import('../src/studio/operations.ts')
  const stages = [
    { id: 'json.minify', option: '', enabled: true },
    { id: 'base64.encode', option: '', enabled: true },
    { id: 'digest', option: 'SHA-256', enabled: true },
  ]
  assert.equal(incompatibleStage(stages), -1)
  assert.equal(incompatibleStage([stages[1], stages[0]]), 1)
  assert.equal(
    incompatibleStage([stages[1], { ...stages[0], enabled: false }]),
    -1,
  )
  assert.deepEqual(parseRecipe(serializeRecipe(stages)), stages)
  assert.throws(
    () =>
      parseRecipe(
        JSON.stringify({
          version: 1,
          input: 'private',
          stages: [{ ...stages[0], value: 'private' }],
        }),
      ),
    /recipe/,
  )
  assert.throws(
    () => parseRecipe(serializeRecipe([{ ...stages[0], id: 'unregistered' }])),
    /recipe/,
  )
  assert.throws(
    () => parseRecipe(serializeRecipe(Array(13).fill(stages[0]))),
    /recipe/,
  )
  assert.throws(() => executeOperation('digest', 'abc', 'MD5'), /operation/)
  assert.equal(
    await executeOperation('digest', 'abc', 'SHA-256'),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  )
})

test('JSON tree and pointer preserve types and restrict paths to own properties', async () => {
  const { readJson, jsonTree, resolvePointer } =
    await import('../src/studio/data.ts')
  const json = readJson('{"a/b":{"~key":[null,true,"Olá"]},"__proto__":"data"}')
  assert.equal(
    jsonTree(json).find((node) => node.path === '/a~1b/~0key/0').type,
    'null',
  )
  assert.equal(resolvePointer(json, '/a~1b/~0key/2').value, '"Olá"')
  assert.equal(resolvePointer(json, '/__proto__').value, '"data"')
  assert.throws(() => resolvePointer(json, '/constructor'), /pointer/)
  assert.throws(() => resolvePointer(json, '/a~1b/~0key/length'), /pointer/)
  assert.throws(() => readJson('{"a":1,"\\u0061":2}'), /duplicate/)
  assert.throws(() => readJson('{"large":9007199254740993}'), /precision/)
  assert.throws(() => readJson('['.repeat(41) + '0' + ']'.repeat(41)), /depth/)
})

test('CSV round-trips Unicode, quotes, line endings, and empty strings without coercion', async () => {
  const { csvToJson, jsonToCsv, parseCsv } =
    await import('../src/studio/data.ts')
  const records = [
    { name: 'Olá, "mundo"', note: 'first\nsecond', id: '0001' },
    { name: '', note: '', id: '2' },
  ]
  assert.deepEqual(
    JSON.parse(csvToJson(jsonToCsv(JSON.stringify(records)))),
    records,
  )
  assert.deepEqual(
    JSON.parse(csvToJson('name,id\r\nAna,9007199254740993\r\n')),
    [{ name: 'Ana', id: '9007199254740993' }],
  )
  assert.throws(() => parseCsv('name\n"unterminated'), /csv/)
  assert.throws(() => csvToJson('name,id\nAlice'), /csv/)
  assert.throws(() => jsonToCsv('[{"n":1}]'), /table/)
  assert.throws(() => jsonToCsv('[{"n":" =1+1"}]'), /formula/)
})

test('query, escaped string and data size tools handle Unicode and invalid input', async () => {
  const { queryString, escapeString, dataSize } =
    await import('../src/studio/data.ts')
  const pairs = [
    ['q', 'a+b á'],
    ['q', ''],
    ['δοκιμή', '🪐'],
  ]
  assert.deepEqual(
    JSON.parse(queryString(queryString(JSON.stringify(pairs), false), true)),
    pairs,
  )
  assert.throws(() => queryString('q=%ff', true), URIError)
  const original = 'A🪐\n"\\'
  assert.equal(escapeString(escapeString(original, false), true), original)
  assert.throws(() => escapeString('5', true), /string/)
  assert.deepEqual(dataSize('é🪐'), { utf8: 6, utf16: 3, codePoints: 2 })
})

test('text and JSON diff report additions, removals and changes within limits', async () => {
  const { diffJson, diffText } = await import('../src/studio/diff.ts')
  assert.deepEqual(diffJson('{"a":1,"b":2}', '{ "b":2,"a":1 }'), [])
  assert.deepEqual(
    diffJson('{"a":1,"b":2}', '{"a":3,"c":4}').map((item) => [
      item.kind,
      item.path,
    ]),
    [
      ['changed', '/a'],
      ['removed', '/b'],
      ['added', '/c'],
    ],
  )
  assert.deepEqual(
    diffText('a\nb\nc', 'a\nB\nc\nd').map((item) => item.kind),
    ['changed', 'added'],
  )
  assert.equal(diffText('a\nb', 'a')[0].kind, 'removed')
  assert.throws(() => diffText('x\n'.repeat(1001), ''), /limit/)
})

test('studio preferences save only registered recipe options and tool IDs', async () => {
  const { loadStudioPreferences, saveStudioPreferences, studioKey } =
    await import('../src/preferences.ts')
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  let stored
  const storage = {
    getItem: () => stored,
    setItem: (key, value) => {
      assert.equal(key, studioKey)
      stored = value
    },
  }
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: storage,
  })
  try {
    const stages = [{ id: 'json.minify', enabled: true, option: '' }]
    assert.deepEqual(loadStudioPreferences(), { recipes: [], layouts: [] })
    assert.equal(
      saveStudioPreferences({
        layouts: [
          {
            name: ' Layout ',
            tools: ['json', 'unknown', 'json', 'json-csv'],
            secret: 'ignore',
          },
        ],
        recipes: [
          {
            id: 1,
            input: 'secret',
            stages: [{ ...stages[0], output: 'secret' }],
          },
        ],
      }),
      true,
    )
    assert.doesNotMatch(stored, /secret/)
    assert.deepEqual(loadStudioPreferences(), {
      layouts: [{ name: 'Layout', tools: ['json', 'json-csv'] }],
      recipes: [{ id: 1, stages }],
    })
    assert.equal(
      saveStudioPreferences({
        layouts: [],
        recipes: [{ id: 1, stages: [{ ...stages[0], option: 'secret' }] }],
      }),
      false,
    )
    stored =
      '{"recipes":[{"id":1,"stages":[{"id":"unknown"}]}],"workspace":["hash"]}'
    assert.deepEqual(loadStudioPreferences(), {
      layouts: [{ name: 'Workspace', tools: ['hash'] }],
      recipes: [],
    })
    stored = '{"layouts":[],"workspace":["hash"]}'
    assert.deepEqual(loadStudioPreferences().layouts, [])
    stored =
      '{"layouts":[{"name":"Unicode 雪","tools":["hash"]},{"name":"Unicode 雪","tools":["json"]},{"name":"\\u202ebad","tools":["json"]}]}'
    assert.deepEqual(loadStudioPreferences().layouts, [
      { name: 'Unicode 雪', tools: ['hash'] },
    ])
    stored = 'invalid JSON'
    assert.deepEqual(loadStudioPreferences(), { recipes: [], layouts: [] })
    storage.setItem = () => {
      throw new Error('quota')
    }
    assert.equal(saveStudioPreferences({ recipes: [], layouts: [] }), false)
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else delete globalThis.localStorage
  }
})

test('recipe files reject unexpected and duplicate fields even in disabled steps', async () => {
  const { parseRecipe } = await import('../src/studio/operations.ts')
  for (const raw of [
    '{"version":1,"version":1,"stages":[]}',
    '{"version":1,"stages":[],"__proto__":{}}',
    '{"version":1,"stages":[{"id":"url.encode","enabled":false,"option":"","url":"https://example.invalid"}]}',
  ])
    assert.throws(() => parseRecipe(raw))
})

test('UTF-8 transforms reject unpaired surrogates and keep valid surrogate pairs', async () => {
  const { encodeBase64, decodeBase64 } =
    await import('../src/tools/transforms.ts')
  const { hash } = await import('../src/tools/generators.ts')
  const { queryString, jsonToCsv } = await import('../src/studio/data.ts')
  for (const input of ['\uD800', 'A\uDC00']) {
    assert.throws(() => encodeBase64(input), /unicode/)
    await assert.rejects(hash(input, 'SHA-256'), /unicode/)
    assert.throws(
      () => queryString(JSON.stringify([['key', input]]), false),
      /unicode/,
    )
  }
  for (const symbol of ['😀', '雪', '\uFEFF', '\u0000']) {
    assert.equal(decodeBase64(encodeBase64(symbol)), symbol)
  }
  assert.deepEqual(JSON.parse(queryString('??name=a+b&name=%2B', true)), [
    ['?name', 'a b'],
    ['name', '+'],
  ])
  for (const prefix of ['  \t', '\u0000=', '\u200b+', '＝', ' \r']) {
    assert.throws(
      () => jsonToCsv(JSON.stringify([{ cell: prefix + '123' }])),
      /formula/,
    )
  }
})

test('diff keeps edits separated by an unchanged anchor and bounds dense comparisons', async () => {
  const { diffText } = await import('../src/studio/diff.ts')
  assert.deepEqual(diffText('removed\nanchor', 'anchor\nadded'), [
    { kind: 'removed', path: '1', before: 'removed' },
    { kind: 'added', path: '2', after: 'added' },
  ])
  const sample = (char) => Array(1000).fill(char.repeat(98)).join('\n')
  const changes = diffText(sample('a'), sample('b'))
  assert.equal(changes.length, 1999)
})

test('operation dispatch rejects invalid options and enforces operation limits', async () => {
  const { executeOperation, parseRecipe, recipeLimit, stageLimit } =
    await import('../src/studio/operations.ts')
  assert.throws(() => executeOperation('unknown', ''), { message: 'operation' })
  assert.throws(() => executeOperation('url.encode', 'a', 'extra'), {
    message: 'operation',
  })
  assert.throws(() => executeOperation('url.encode', 'a'.repeat(100_001)), {
    message: 'limit',
  })
  assert.throws(() => parseRecipe(' '.repeat(recipeLimit + 1)), {
    message: 'limit',
  })
  const stage = { id: 'url.encode', enabled: true, option: '' }
  const raw = (count) =>
    JSON.stringify({ version: 1, stages: Array(count).fill(stage) })
  assert.equal(parseRecipe(raw(stageLimit)).length, stageLimit)
  assert.throws(() => parseRecipe(raw(stageLimit + 1)), { message: 'recipe' })
})

test('Unicode transformations preserve valid pairs and classify malformed input', () => {
  assert.equal(encodeBase64('𐐷'), '8JCQtw==')
  assert.throws(() => encodeBase64('\udfff'), { message: 'unicode' })
  assert.throws(() => decodeBase64('////'), { message: 'utf8' })
  assert.throws(() => decodeBase64('YR=='), { message: 'base64' })
  assert.throws(
    () =>
      formatJson('['.repeat(90) + '0,'.repeat(2_000) + '0' + ']'.repeat(90), 4),
    { message: 'limit' },
  )
})
