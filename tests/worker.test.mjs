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
