import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as pause } from 'node:timers/promises'
import { resolve } from 'node:path'
import { preview } from '../scripts/preview.mjs'

const elementKey = 'element-6066-11e4-a52e-4f735466cecf'
const commandTimeout = 10_000
const sessionTimeout = 30_000
const output = resolve(process.env.E2E_OUTPUT_DIR ?? 'artifacts/e2e')

async function until(assertion) {
  const deadline = performance.now() + 5_000
  for (;;) {
    try {
      return await assertion()
    } catch (error) {
      if (error.code !== 'ERR_ASSERTION' || performance.now() >= deadline)
        throw error
      await pause(100)
    }
  }
}

function webdriver(base, signal, record = () => {}) {
  return async function driver(
    path,
    data,
    method = data === undefined ? 'GET' : 'POST',
    timeout = path === '/session' && method === 'POST'
      ? sessionTimeout
      : commandTimeout,
  ) {
    const endpoint = path
      .replace(/(\/session\/)[^/]+/, '$1:id')
      .replace(/(\/element\/)[^/]+/, '$1:id')
    const started = performance.now()
    try {
      const response = await fetch(base() + path, {
        method,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(data),
        signal: AbortSignal.any([signal, AbortSignal.timeout(timeout)]),
      })
      const { value } = await response.json()
      if (!response.ok) {
        const error = new Error(value?.message ?? response.statusText)
        if (value?.stacktrace) error.stack += '\n' + value.stacktrace
        throw error
      }
      return value
    } catch (cause) {
      throw new Error(`WebDriver ${method} ${endpoint} failed`, { cause })
    } finally {
      record({
        method,
        endpoint,
        durationMs: Math.round(performance.now() - started),
      })
    }
  }
}

function startDriver(binary, logFile) {
  const child = spawn(binary, ['--port=0'], {
    detached: true,
    env: { ...process.env, CHROME_LOG_FILE: logFile },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  let log = ''
  let port
  let spawnError
  child.on('error', (error) => {
    spawnError = error
  })
  for (const stream of [child.stdout, child.stderr]) {
    stream.setEncoding('utf8')
    stream.on('data', (chunk) => {
      log = (log + chunk).slice(-16_384)
      port ??= log.match(/started successfully on port (\d+)\.\r?\n/)?.[1]
    })
  }
  const closed = new Promise((resolve) => child.once('close', resolve))
  const signalGroup = (signal) => {
    if (!child.pid) return
    try {
      process.kill(-child.pid, signal)
    } catch (error) {
      if (error.code !== 'ESRCH') throw error
    }
  }
  return {
    log: () => log,
    async address() {
      const deadline = AbortSignal.timeout(5_000)
      while (!port) {
        if (spawnError) throw spawnError
        if (child.exitCode !== null || child.signalCode)
          throw new Error('ChromeDriver exited before binding a port')
        await pause(25, undefined, { signal: deadline })
      }
      return `http://127.0.0.1:${port}`
    },
    async close() {
      signalGroup('SIGTERM')
      await Promise.race([closed, pause(2_000, undefined, { ref: false })])
      signalGroup('SIGKILL')
      await Promise.race([
        closed,
        pause(2_000, undefined, { ref: false }).then(() => {
          throw new Error('ChromeDriver did not close')
        }),
      ])
    },
  }
}

function withBrowser(journey) {
  return async () => {
    const signal = AbortSignal.timeout(105_000)
    const chrome = process.env.CHROME_BINARY ?? '/usr/bin/chromium'
    const driverBinary = process.env.CHROMEDRIVER ?? 'chromedriver'
    const version = (binary) => {
      try {
        return execFileSync(binary, ['--version'], {
          encoding: 'utf8',
          timeout: 2_000,
        }).trim()
      } catch (error) {
        return error.message
      }
    }
    const environment = {
      node: process.version,
      platform: process.platform,
      chrome: version(chrome),
      chromedriver: version(driverBinary),
    }
    console.log(JSON.stringify(environment))
    let directory
    let server
    let service
    let address
    let main
    let session
    let operation
    let route = null
    let stage = 'preview'
    let failed = false
    const driver = webdriver(
      () => address,
      signal,
      (value) => {
        operation = value
      },
    )
    const cleanupDriver = webdriver(() => address, new AbortController().signal)
    try {
      directory = await mkdtemp(join(tmpdir(), 'devtools-e2e-'))
      server = preview(0)
      await once(server, 'listening', { signal: AbortSignal.timeout(5_000) })
      main = `http://127.0.0.1:${server.address().port}/devtools/`
      const response = await fetch(main, {
        method: 'HEAD',
        signal: AbortSignal.timeout(2_000),
      })
      assert.equal(
        response.status,
        200,
        'production preview must serve the built index',
      )
      stage = 'ChromeDriver readiness'
      service = startDriver(driverBinary, join(directory, 'chrome.log'))
      address = await service.address()
      assert.equal(
        (await driver('/status', undefined, 'GET', 2_000)).ready,
        true,
      )
      stage = 'create Chromium session'
      const { sessionId, capabilities } = await driver('/session', {
        capabilities: {
          alwaysMatch: {
            browserName: 'chrome',
            'goog:chromeOptions': {
              prefs: {
                'download.default_directory': directory,
                'download.prompt_for_download': false,
              },
              binary: chrome,
              args: [
                '--headless',
                '--disable-dev-shm-usage',
                '--force-prefers-reduced-motion',
                '--enable-logging',
                `--user-data-dir=${join(directory, 'profile')}`,
                '--window-size=1440,1000',
              ],
            },
            'goog:loggingPrefs': { browser: 'ALL' },
          },
        },
      })
      session = '/session/' + sessionId
      environment.browserVersion = capabilities.browserVersion
      console.log(
        `Chromium session created in ${operation.durationMs} ms (browser ${capabilities.browserVersion})`,
      )
      assert.ok(sessionId)
      await journey({
        driver,
        session,
        main,
        directory,
        checkpoint(next, nextRoute = route) {
          stage = next
          route = nextRoute
        },
      })
      stage = 'close Chromium session'
      await driver(session, undefined, 'DELETE', 3_000)
      session = undefined
    } catch (error) {
      failed = true
      const report = {
        environment,
        stage,
        route,
        operation,
        error: error.stack ?? String(error),
        cause: error.cause?.stack,
        driverLog: service?.log(),
      }
      try {
        const failures = join(output, 'failure')
        await mkdir(failures, { recursive: true })
        if (directory)
          report.chromeLog = await readFile(
            join(directory, 'chrome.log'),
            'utf8',
          ).then(
            (log) => log.slice(-16_384),
            () => undefined,
          )
        if (session) {
          const diagnostics = [
            [
              'currentUrl',
              () => cleanupDriver(session + '/url', undefined, 'GET', 1_000),
            ],
            [
              'browserLog',
              () =>
                cleanupDriver(
                  session + '/log',
                  { type: 'browser' },
                  'POST',
                  1_000,
                ),
            ],
            [
              'screenshot',
              async () => {
                const png = await cleanupDriver(
                  session + '/screenshot',
                  undefined,
                  'GET',
                  2_000,
                )
                await writeFile(
                  join(failures, 'failure.png'),
                  Buffer.from(png, 'base64'),
                )
                return 'failure.png'
              },
            ],
          ]
          for (const [key, collect] of diagnostics)
            report[key] = await collect().catch((failure) => failure.message)
        }
        await writeFile(
          join(failures, 'report.json'),
          JSON.stringify(report, null, 2),
        )
      } catch (diagnosticError) {
        console.error('Diagnostic collection failed:', diagnosticError)
      }
      console.error(JSON.stringify(report))
      throw error
    } finally {
      if (session)
        await cleanupDriver(session, undefined, 'DELETE', 2_000).catch(() => {})
      const cleanup = []
      if (service) cleanup.push(service.close())
      if (server)
        cleanup.push(
          new Promise((resolve) => {
            server.close(resolve)
            server.closeAllConnections()
          }),
        )
      const results = await Promise.allSettled(cleanup)
      if (directory)
        results.push(
          ...(await Promise.allSettled([
            rm(directory, { recursive: true, force: true, maxRetries: 2 }),
          ])),
        )
      const errors = results
        .filter(({ status }) => status === 'rejected')
        .map(({ reason }) => reason)
      if (errors.length) {
        console.error('E2E cleanup failed:', errors)
        if (!failed) throw new AggregateError(errors, 'E2E cleanup failed')
      }
    }
  }
}

const browserTest = (name, journey) =>
  test(name, { timeout: 120_000 }, withBrowser(journey))

browserTest(
  'production journey, privacy and responsive layout',
  async ({ driver, session, main, directory: downloads, checkpoint }) => {
    const execute = (script, ...args) =>
      driver(session + '/execute/sync', { script, args })
    const navigate = (route) => {
      checkpoint('navigate', route || '/')
      return driver(session + '/url', { url: main + route })
    }
    const located = (selector) =>
      until(async () => {
        checkpoint('visible element ' + selector)
        const entries = await driver(session + '/elements', {
          using: 'css selector',
          value: selector,
        })
        for (const entry of entries) {
          const id = entry[elementKey]
          if (await driver(session + '/element/' + id + '/displayed')) return id
        }
        assert.fail('Visible element unavailable: ' + selector)
      })
    const click = async (selector) =>
      driver(session + '/element/' + (await located(selector)) + '/click', {})
    const type = async (selector, text) =>
      driver(session + '/element/' + (await located(selector)) + '/value', {
        text,
      })
    const body = (text) =>
      until(async () => {
        checkpoint('wait for rendered text ' + text)
        assert.match(await execute('return document.body.innerText'), text)
      })
    const screenshots = join(output, 'success')
    await mkdir(screenshots, { recursive: true })
    const capture = async (file) => {
      checkpoint('capture ' + file)
      await execute(
        'return document.documentElement.getBoundingClientRect().width',
      )
      return writeFile(
        `${screenshots}/${file}.png`,
        Buffer.from(await driver(session + '/screenshot'), 'base64'),
      )
    }

    await navigate('')
    await body(/Productivity Studio/)
    assert.equal(
      await execute(
        "return matchMedia('(prefers-reduced-motion: reduce)').matches",
      ),
      true,
    )

    await navigate('#/tools')
    await body(/All tools/)
    assert.equal(
      await execute("return document.querySelectorAll('.tool-entry').length"),
      20,
    )
    await click('.filters button:nth-child(2)')
    assert.equal(
      await execute("return document.querySelectorAll('.tool-entry').length"),
      7,
    )
    await type('.catalog-search input', 'no such tool')
    await body(/No tools match/)
    await click('.catalog-empty button')
    assert.equal(
      await execute("return document.querySelectorAll('.tool-entry').length"),
      20,
    )
    await capture('home-light')
    await execute(
      "window.dispatchEvent(new KeyboardEvent('keydown',{key:'k',ctrlKey:true}))",
    )
    await type('dialog input', 'JSON')
    await type('dialog input', '\uE007')
    await body(/JSON Formatter/)
    await located('textarea')
    await click('.pane-head button')
    await click('button[type=submit]')
    await body(/9007199254740993/)
    await execute(
      "Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value=>{window.copied=value}}})",
    )
    await click('[data-result-pane] .pane-head button')
    await body(/Copied\./)
    assert.match(await execute('return window.copied'), /9007199254740993/)
    await execute(
      "Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw Error('denied')}}})",
    )
    await click('[data-result-pane] .pane-head button')
    await body(/Select and copy the result manually/)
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

    await located('textarea')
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
    await located('textarea')
    await click('.pane-head button')
    await click('button[type=submit]')
    await body(/2 correspondências/)
    await capture('tool-regex')
    await execute(
      'window.Worker=class { postMessage() {} terminate() { window.terminated=true } }',
    )
    await click('button[type=submit]')
    await body(/demorou demais/)
    await located('form [role=alert]')
    await capture('regex-timeout')
    assert.equal(await execute('return window.terminated'), true)
    await click('button[type=submit]')
    await click('.pane-body .actions button[type=button]')
    assert.equal(
      await execute(
        "return document.querySelector('.workbench[data-tool=regex] button[type=submit]').disabled",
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
      await located(bench)
      if (input !== null) {
        const control = ['color', 'timestamp'].includes(id)
          ? 'input[type=text]'
          : 'textarea'
        await type(bench + ' ' + control, input)
      }
      if (id !== 'text-counter') await click(bench + ' button[type=submit]')
      await until(async () => {
        const output = await execute(
          'return Array.from(document.querySelectorAll(".results pre"), el => el.closest("[hidden]") ? "" : el.textContent).filter(Boolean).join(String.fromCharCode(10))',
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
          privacy: /O processamento roda neste dispositivo/,
          about: /Sobre o DevTools/,
          shortcuts: /Atalhos de teclado/,
        }[route],
      )
      if (route === 'favorites')
        await located('.catalog a[href="#/tools/json"]')
      await capture(route)
    }

    await navigate('#/')
    await body(/Developer/)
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
      for (const route of [
        '#/',
        '#/tools',
        '#/tools/json',
        '#/tools/text-counter',
      ]) {
        await navigate(route)
        await until(() =>
          located(
            route === '#/'
              ? '.studio-hero'
              : route === '#/tools'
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
    const action = async (label) => {
      checkpoint('action ' + label)
      const selector = await execute(
        `
        const button = [...document.querySelectorAll('button')].find(item =>
          item.textContent.trim() === arguments[0] && !item.closest('[hidden]') && item.getClientRects().length)
        if (!button) return null
        button.dataset.testAction = 'active'
        return 'button[data-test-action="active"]'
      `,
        label,
      )
      assert.ok(selector, label)
      try {
        await click(selector)
      } finally {
        await execute(
          "document.querySelector('[data-test-action=active]')?.removeAttribute('data-test-action')",
        )
      }
    }
    const selectOption = (selector, value) =>
      execute(
        `
      const select = document.querySelector(arguments[0])
      select.value = arguments[1]
      select.dispatchEvent(new Event('change', { bubbles: true }))
    `,
        selector,
        value,
      )
    await driver(session + '/refresh', {})
    await navigate('#/workspace')
    await body(/Workspace/)
    await selectOption('[aria-label=Idioma]', 'en')
    await selectOption('[aria-label=Theme]', 'light')
    await action('New tab')
    await located('.workbench[data-tool=json] textarea')
    await type(
      '.workbench[data-tool=json] textarea',
      '{"fictional":"orchard-sample","count":3}',
    )
    await selectOption('.workbench[data-tool=json] select', '2')
    await click('.workbench[data-tool=json] button[type=submit]')
    await body(/Valid JSON/)
    await capture('v3-workspace-validation')
    await body(/orchard-sample/)
    await type('input[maxlength="40"]', 'Sample layout')
    await action('Save tool layout')
    await body(/Workspace layout saved/)
    assert.equal(
      await execute(
        "return JSON.parse(localStorage.getItem('devtools.studio.v1')).layouts[0].name",
      ),
      'Sample layout',
    )
    await action('Send to Pipeline Studio')
    await body(/Pipeline input/)
    await action('Add step')
    await selectOption('select[aria-label=Operation]', 'base64.encode')
    await action('Add step')
    await selectOption('select[aria-label=Operation]', 'digest')
    await action('Add step')
    await action('Run pipeline')
    await body(/Pipeline completed/)
    const first = await execute(
      "return document.querySelector('[data-testid=pipeline-result]').textContent",
    )
    assert.match(first, /^[a-f0-9]{64}$/)
    await click('details summary')
    await body(/orchard-sample/)
    await capture('v3-pipeline-result')
    await action('Save recipe')
    await body(/Recipe saved/)
    assert.equal(
      await execute(
        "return JSON.stringify(localStorage).includes('orchard-sample')",
      ),
      false,
    )
    assert.equal(
      await execute(
        'return JSON.stringify(localStorage).includes(arguments[0])',
        first,
      ),
      false,
    )
    await driver(session + '/refresh', {})
    await body(/Open recipe 1/)
    assert.equal(
      await execute(
        "return document.querySelector('[data-testid=pipeline-input]').value",
      ),
      '',
    )
    await execute(`
      const NativeWorker = window.Worker
      const active = new Set()
      window.testWorkers = active
      window.Worker = class extends NativeWorker {
        constructor(...args) {
          super(...args)
          active.add(this)
        }
        terminate() {
          active.delete(this)
          return super.terminate()
        }
      }
    `)
    await action('Open recipe 1 · 3 steps')
    await type('[data-testid=pipeline-input]', 'invalid')
    await action('Run pipeline')
    await body(/Step 1.*Invalid JSON/)
    const input = await located('[data-testid=pipeline-input]')
    await driver(session + '/element/' + input + '/clear', {})
    await type('[data-testid=pipeline-input]', '{"fictional":"harbor-sample"}')
    await action('Run pipeline')
    await body(/Pipeline completed/)
    const second = await execute(
      "return document.querySelector('[data-testid=pipeline-result]').textContent",
    )
    assert.notEqual(first, second)
    await action('Send to Diff Studio')
    await body(/Comparison type|Compare/)
    await execute(
      `
      const field = [...document.querySelectorAll('textarea')].filter(item => !item.closest('[hidden]')).at(-1)
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(field, arguments[0])
      field.dispatchEvent(new Event('input', { bubbles: true }))
    `,
      first,
    )
    await action('Compare')
    await body(/Changed/)
    await capture('v3-diff-result')
    await navigate('#/pipeline')
    await body(/Pipeline input/)
    // Same browser turn starts a real worker and cancels it before its event is delivered.
    assert.equal(
      await execute(`
      const buttons = [...document.querySelectorAll('button')]
      const run = buttons.find(item => item.textContent === 'Run pipeline')
      const cancel = buttons.find(item => item.textContent === 'Cancel run')
      run.click()
      return new Promise(resolve => queueMicrotask(() => { cancel.click(); resolve(!cancel.disabled) }))
    `),
      true,
    )
    await body(/Run cancelled/)
    await action('Run pipeline')
    await body(/Pipeline completed/)
    assert.equal(
      await execute(
        "return document.querySelector('[data-testid=pipeline-result]').textContent",
      ),
      second,
    )
    assert.equal(await execute('return window.testWorkers.size'), 0)
    const browserMetrics = await driver(session + '/execute/async', {
      script: `
        const done = arguments[arguments.length - 1]
        const result = document.querySelector('[data-testid=pipeline-result]').textContent
        const run = [...document.querySelectorAll('button')].find(button => button.textContent === 'Run pipeline')
        const status = run.closest('.studio-stack').querySelector('[role=status]')
        const times = []
        const start = () => {
          const at = performance.now()
          const watch = new MutationObserver(() => {
            if (status.textContent.trim() !== 'Pipeline completed.') return
            watch.disconnect()
            const value = document.querySelector('[data-testid=pipeline-result]')?.textContent
            if (value !== result || window.testWorkers.size) return done({ error: 'Unexpected result or worker count' })
            times.push(performance.now() - at)
            if (times.length < 30) setTimeout(start, 0)
            else {
              times.sort((a, b) => a - b)
              done({ p50Ms: times[14], p95Ms: times[28],
                workersRemaining: window.testWorkers.size,
                heapBytes: performance.memory?.usedJSHeapSize ?? null,
                navigationDomInteractiveMs: performance.getEntriesByType('navigation')[0]?.domInteractive })
            }
          })
          watch.observe(status, { childList: true, subtree: true, characterData: true })
          run.click()
        }
        start()
      `,
      args: [],
    })
    assert.equal(
      browserMetrics.workersRemaining,
      0,
      JSON.stringify(browserMetrics),
    )
    console.log(JSON.stringify({ browserMetrics }))
    await action('Download JSON')
    const recipeFile = join(downloads, 'devtools-recipe.json')
    const recipe = await until(async () => {
      checkpoint('download recipe')
      const raw = await readFile(recipeFile, 'utf8').catch((error) => {
        if (error.code !== 'ENOENT') throw error
        assert.fail('The recipe download has not finished')
      })
      return JSON.parse(raw)
    })
    assert.equal(recipe.version, 1)
    assert.deepEqual(
      recipe.stages.map(({ id }) => id),
      ['json.minify', 'base64.encode', 'digest'],
    )
    await type('input[type=file]', recipeFile)
    await body(/Recipe loaded for review/)
    assert.equal(
      await execute(
        "return !!document.querySelector('[data-testid=pipeline-result]')",
      ),
      false,
    )
    checkpoint('concurrent recipe import')
    assert.equal(
      await execute(
        `
        const input = document.querySelector('input[type=file]')
        let reads = 0
        const first = new File([], 'sample.json')
        const second = new File([], 'ignored.json')
        first.arrayBuffer = () => {
          reads++
          return new Promise(resolve => {
            window.finishRecipeRead = () => resolve(new TextEncoder().encode(arguments[0]).buffer)
          })
        }
        second.arrayBuffer = async () => {
          reads++
          return new TextEncoder().encode('invalid recipe').buffer
        }
        for (const file of [first, second]) {
          const files = new DataTransfer()
          files.items.add(file)
          input.files = files.files
          input.dispatchEvent(new Event('change', { bubbles: true }))
        }
        return reads
      `,
        JSON.stringify(recipe),
      ),
      1,
    )
    await execute('window.finishRecipeRead()')
    await body(/Recipe loaded for review/)
    await navigate('#/privacy')
    await action('Clear workspace')
    await body(/Workspace cleared/)
    await navigate('#/pipeline')
    await body(/Pipeline input/)
    assert.equal(
      await execute(
        "return document.querySelector('[data-testid=pipeline-input]').value",
      ),
      '',
    )
    for (const theme of ['light', 'dark']) {
      await selectOption('[aria-label=Theme]', theme)
      for (const [width, height] of [
        [1440, 960],
        [768, 1024],
        [390, 844],
      ]) {
        await viewport(width, height)
        for (const [route, title] of [
          ['', /Productivity Studio/],
          ['workspace', /Workspace/],
          ['tools', /All tools/],
          ['data', /Data input/],
          ['pipeline', /Pipeline input/],
          ['diff', /Compare/],
          ['privacy', /Processing runs/],
          ['settings', /Choose language/],
        ]) {
          await navigate('#/' + route)
          await body(title)
          assert.equal(
            await execute(
              'return document.documentElement.scrollWidth <= innerWidth',
            ),
            true,
            route + ' ' + width,
          )
          await capture(`v3-${route || 'overview'}-${theme}-${width}`)
        }
      }
    }
    if (process.env.AXE_SOURCE) {
      const source = await readFile(process.env.AXE_SOURCE, 'utf8')
      const report = []
      for (const route of ['workspace', 'pipeline', 'diff', 'privacy']) {
        await navigate('#/' + route)
        await until(async () =>
          assert.equal(
            await execute('return !!document.querySelector("main h1")'),
            true,
          ),
        )
        const result = await driver(session + '/execute/async', {
          script: `${source}
const done = arguments[arguments.length - 1];
            axe.run({ runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })
              .then(result => done({ violations: result.violations.map(({ id, impact, nodes }) =>
                ({ id, impact, targets: nodes.map(node => node.target) })),
                incomplete: result.incomplete.map(rule => rule.id) }))
              .catch(error => done({ error: String(error) }));`,
          args: [],
        })
        report.push({ route, ...result })
      }
      console.log(JSON.stringify({ axe: report }))
      assert.ok(
        report.every((item) => item.violations?.length === 0),
        JSON.stringify(report),
      )
    }
    await selectOption('[aria-label=Language]', 'pt')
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
