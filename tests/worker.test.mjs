import test from 'node:test'
import assert from 'node:assert/strict'
import { Worker } from 'node:worker_threads'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'

test('production entry applies CSP and uses relative assets', async () => {
  const html = await readFile(
    new URL('../dist/index.html', import.meta.url),
    'utf8',
  )
  assert.match(html, /connect-src 'none'/)
  assert.match(html, /worker-src 'self'/)
  assert.match(html, /href="\.\/assets\/app\.css"/)
  assert.match(html, /src="\.\/assets\/app\.js"/)
})

test(
  'dedicated bundle handles messages and reports invalid expressions',
  { timeout: 5_000 },
  async (context) => {
    const worker = new Worker(new URL('./worker-bridge.mjs', import.meta.url))
    context.after(() => worker.terminate())
    const request = async (message) => {
      const response = once(worker, 'message')
      worker.postMessage(message)
      return (await response)[0]
    }
    const result = await request({ pattern: '(a)', input: 'ab ab', flags: 'g' })
    assert.deepEqual(result, {
      ok: true,
      value: {
        matches: [
          { index: 0, value: 'a', groups: ['a'], named: undefined },
          { index: 3, value: 'a', groups: ['a'], named: undefined },
        ],
        truncated: false,
      },
    })
    assert.deepEqual(await request({ pattern: '(', input: 'a', flags: 'g' }), {
      ok: false,
      code: 'regex',
    })
    assert.deepEqual(
      await request({ pattern: 'a', input: 'a'.repeat(20_001), flags: 'g' }),
      { ok: false, code: 'limit' },
    )
  },
)

test(
  'production pipeline worker emits bounded results and identifies a failing stage',
  { timeout: 5_000 },
  async (context) => {
    const worker = new Worker(new URL('./worker-bridge.mjs', import.meta.url), {
      workerData: 'pipeline.worker.js',
    })
    context.after(() => worker.terminate())
    const stages = [
      { id: 'json.minify', option: '', enabled: true },
      { id: 'base64.encode', option: '', enabled: true },
      { id: 'digest', option: 'SHA-256', enabled: true },
    ]
    const request = (input, steps = stages) =>
      new Promise((resolve) => {
        const replies = []
        function receive(message) {
          replies.push(message)
          if (message.type !== 'stage') {
            worker.off('message', receive)
            resolve(replies)
          }
        }
        worker.on('message', receive)
        worker.postMessage({
          input,
          recipe: JSON.stringify({ version: 1, stages: steps }),
        })
      })
    const result = await request('{ "name": "Olá" }')
    assert.deepEqual(result.slice(0, 2), [
      { type: 'stage', index: 0, value: '{"name":"Olá"}' },
      { type: 'stage', index: 1, value: 'eyJuYW1lIjoiT2zDoSJ9' },
    ])
    assert.match(result[2].value, /^[a-f0-9]{64}$/)
    assert.deepEqual(result[3], { type: 'done' })
    const bounded = await request(
      'a'.repeat(90_000),
      Array.from({ length: 12 }, () => ({
        id: 'url.encode',
        option: '',
        enabled: true,
      })),
    )
    assert.equal(bounded.length, 5)
    assert.deepEqual(bounded.at(-1), { type: 'error', index: 4, code: 'limit' })
    assert.deepEqual(await request('broken'), [
      { type: 'error', index: 0, code: 'json' },
    ])
    assert.deepEqual(await request('雪'.repeat(30_000), [stages[1]]), [
      { type: 'error', index: 0, code: 'limit' },
    ])
  },
)

test(
  'production diff worker distinguishes JSON structure from formatting',
  { timeout: 5_000 },
  async (context) => {
    const worker = new Worker(new URL('./worker-bridge.mjs', import.meta.url), {
      workerData: 'diff.worker.js',
    })
    context.after(() => worker.terminate())
    const response = once(worker, 'message')
    worker.postMessage({
      left: '{"a":1,"b":2}',
      right: '{ "b": 2, "a": 1 }',
      json: true,
    })
    assert.deepEqual((await response)[0], { changes: [] })
  },
)
