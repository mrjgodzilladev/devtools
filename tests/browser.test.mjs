import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, writeFile } from 'node:fs/promises'
import { setTimeout as pause } from 'node:timers/promises'
import { preview } from '../scripts/preview.mjs'

const base = 'http://127.0.0.1:9515'
const main = 'http://127.0.0.1:4173/devtools/'
const elementKey = 'element-6066-11e4-a52e-4f735466cecf'

async function until(assertion) {
  const deadline = Date.now() + 5_000
  for (;;) {
    try {
      return await assertion()
    } catch (error) {
      if (Date.now() >= deadline) throw error
      await pause(100)
    }
  }
}

async function driver(
  path,
  data,
  method = data === undefined ? 'GET' : 'POST',
) {
  const response = await fetch(base + path, {
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(10_000),
  })
  const { value } = await response.json()
  if (!response.ok)
    throw new Error(value?.message ?? 'WebDriver request failed.')
  return value
}

test(
  'production journey, privacy and responsive layout',
  { timeout: 120_000 },
  async (context) => {
    const server = preview()
    context.after(() => server.close())
    await once(server, 'listening')
    const child = spawn(
      process.env.CHROMEDRIVER ?? 'chromedriver',
      ['--port=9515'],
      { stdio: 'ignore' },
    )
    context.after(() => child.kill())
    await once(child, 'spawn')
    await until(() => driver('/status'))
    const { sessionId } = await driver('/session', {
      capabilities: {
        alwaysMatch: {
          browserName: 'chrome',
          'goog:chromeOptions': {
            binary: process.env.CHROME_BINARY ?? '/usr/bin/chromium',
            args: [
              '--headless',
              '--no-sandbox',
              '--disable-dev-shm-usage',
              '--window-size=1440,1000',
            ],
          },
          'goog:loggingPrefs': { browser: 'ALL' },
        },
      },
    })
    const session = '/session/' + sessionId
    context.after(() => driver(session, undefined, 'DELETE').catch(() => {}))
    const execute = (script, ...args) =>
      driver(session + '/execute/sync', { script, args })
    const navigate = (route) => driver(session + '/url', { url: main + route })
    const located = async (selector) =>
      (
        await driver(session + '/element', {
          using: 'css selector',
          value: selector,
        })
      )[elementKey]
    const click = async (selector) =>
      driver(session + '/element/' + (await located(selector)) + '/click', {})
    const type = async (selector, text) =>
      driver(session + '/element/' + (await located(selector)) + '/value', {
        text,
      })
    const body = (text) =>
      until(async () =>
        assert.match(await execute('return document.body.innerText'), text),
      )
    const screenshots = 'docs/screenshots'
    await mkdir(screenshots, { recursive: true })
    const capture = async (file) =>
      writeFile(
        `${screenshots}/${file}.png`,
        Buffer.from(await driver(session + '/screenshot'), 'base64'),
      )

    await navigate('')
    await body(/All tools/)
    assert.equal(
      await execute("return document.querySelectorAll('.tool-entry').length"),
      12,
    )
    await click('.filters button:nth-child(2)')
    assert.equal(
      await execute("return document.querySelectorAll('.tool-entry').length"),
      2,
    )
    await type('.catalog-search input', 'no such tool')
    await body(/No tools match/)
    await click('.catalog-empty button')
    assert.equal(
      await execute("return document.querySelectorAll('.tool-entry').length"),
      12,
    )
    await capture('home-light')
    await execute(
      "window.dispatchEvent(new KeyboardEvent('keydown',{key:'k',ctrlKey:true}))",
    )
    await type('dialog input', 'JSON')
    await type('dialog input', '\uE007')
    await body(/JSON Formatter/)
    await until(() => located('textarea'))
    await click('.pane-head button')
    await click('button[type=submit]')
    await body(/9007199254740993/)
    await execute(
      "Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value=>{window.copied=value}}})",
    )
    await click('section[aria-labelledby=result-title] .pane-head button')
    await body(/Copied\./)
    assert.match(await execute('return window.copied'), /9007199254740993/)
    await execute(
      "Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw Error('denied')}}})",
    )
    await click('section[aria-labelledby=result-title] .pane-head button')
    await body(/Clipboard unavailable/)
    await click('.tool-title .star')

    await execute(
      "const select=document.querySelector('[aria-label=Theme]');select.value='dark';select.dispatchEvent(new Event('change',{bubbles:true}))",
    )
    await capture('json-dark')
    await execute(
      "const select=document.querySelector('[aria-label=Language]');select.value='pt';select.dispatchEvent(new Event('change',{bubbles:true}))",
    )
    await body(/Formatador JSON/)
    const stored = await execute(
      'return JSON.parse(localStorage.getItem("devtools.preferences.v1"))',
    )
    assert.deepEqual(stored, {
      language: 'pt',
      theme: 'dark',
      favorites: ['json'],
      recent: ['json'],
    })
    await driver(session + '/refresh', {})
    await body(/Formatador JSON/)
    assert.equal(
      await execute("return document.querySelector('textarea')?.value ?? ''"),
      '',
    )
    assert.equal(
      await execute('return document.documentElement.dataset.theme'),
      'dark',
    )

    await until(() => located('textarea'))
    await type(
      'textarea',
      '{"value":"<em data-devtools-probe>plain text</em>"}',
    )
    await click('button[type=submit]')
    await body(/<em data-devtools-probe>/)
    assert.equal(
      await execute(
        'return document.querySelector(".results [data-devtools-probe]") === null',
      ),
      true,
    )
    const requests = await execute(
      "return performance.getEntriesByType('resource').map(item=>item.name)",
    )
    assert.ok(
      requests.every(
        (url) => url.startsWith(main) && !url.includes('devtools-probe'),
      ),
    )

    await navigate('#/tools/regex')
    await body(/Testador de regex/)
    await until(() => located('textarea'))
    await click('.pane-head button')
    await click('button[type=submit]')
    await body(/2 correspondências/)
    await capture('tool-regex')
    await execute(
      'window.Worker=class { postMessage() {} terminate() { window.terminated=true } }',
    )
    await click('button[type=submit]')
    await body(/excedeu o tempo/)
    await until(() => located('form [role=alert]'))
    await capture('regex-timeout')
    assert.equal(await execute('return window.terminated'), true)
    await click('button[type=submit]')
    await click('.pane-body .actions button[type=button]')
    assert.equal(
      await execute(
        "return document.querySelector('button[type=submit]').disabled",
      ),
      false,
    )

    const cases = [
      ['base64', 'Oi', /T2k=/],
      ['uuid', null, /[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}/],
      ['hash', 'abc', /ba7816bf8f01cfea/],
      ['color', '#f00', /#ff0000/],
      ['url', 'olá mundo', /ol%C3%A1%20mundo/],
      ['timestamp', '0', /1970-01-01T00:00:00.000Z/],
      ['password', null, /^.{24}$/],
      ['text-counter', 'Olá!', /4/],
      ['case-converter', 'Olá', /OLÁ/],
      ['jwt', 'eyJhbGciOiJub25lIn0.eyJpYXQiOjB9.', /1970-01-01T00:00:00.000Z/],
    ]
    for (const [id, input, expected] of cases) {
      await navigate('#/tools/' + id)
      const bench = `.workbench[data-tool="${id}"]`
      await until(() => located(bench))
      if (input !== null) {
        const control = ['color', 'timestamp'].includes(id)
          ? 'input[type=text]'
          : 'textarea'
        await type(bench + ' ' + control, input)
      }
      if (id !== 'text-counter') await click(bench + ' button[type=submit]')
      await until(async () => {
        const output = await execute(
          'return Array.from(document.querySelectorAll(".results pre"), el => el.textContent).join(String.fromCharCode(10))',
        )
        assert.match(output, expected, id)
      })
      await capture('tool-' + id)
    }

    for (const route of ['favorites', 'privacy', 'about', 'shortcuts']) {
      await navigate('#/' + route)
      await body(
        {
          favorites: /Favoritas/,
          privacy: /Entradas e resultados ficam na memória/,
          about: /Sobre o DevTools/,
          shortcuts: /Atalhos de teclado/,
        }[route],
      )
      if (route === 'favorites')
        await until(() => located('.catalog a[href="#/tools/json"]'))
      await capture(route)
    }

    await navigate('#/')
    await body(/Todas as ferramentas/)
    const viewport = (width, height) =>
      driver(session + '/goog/cdp/execute', {
        cmd: 'Emulation.setDeviceMetricsOverride',
        params: { width, height, deviceScaleFactor: 1, mobile: false },
      })
    for (const [width, height] of [
      [320, 800],
      [360, 800],
      [375, 812],
      [390, 844],
      [768, 1024],
      [1024, 768],
      [1280, 720],
      [1440, 900],
      [1920, 1080],
    ]) {
      await viewport(width, height)
      for (const route of ['#/', '#/tools/json', '#/tools/text-counter']) {
        await navigate(route)
        await until(() =>
          located(
            route === '#/'
              ? '.tool-index'
              : `.workbench[data-tool="${route.split('/').at(-1)}"]`,
          ),
        )
        assert.equal(
          await execute(
            'return document.documentElement.scrollWidth <= innerWidth',
          ),
          true,
          `overflow on ${route} at ${width}×${height}`,
        )
        if ([360, 390, 768, 1280, 1920].includes(width))
          await capture(
            (route.split('/').at(-1) || 'catalog') + `-${width}x${height}`,
          )
      }
    }
    await navigate('#/invalid')
    await body(/Página não encontrada/)
    await capture('not-found')
    const logs = await driver(session + '/log', { type: 'browser' })
    assert.deepEqual(
      logs.filter(({ level }) => level === 'SEVERE'),
      [],
    )
  },
)
