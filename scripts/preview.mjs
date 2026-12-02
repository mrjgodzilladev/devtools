import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const types = {
  html: 'text/html; charset=utf-8',
  css: 'text/css; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  svg: 'image/svg+xml',
}
const root = new URL('../dist/', import.meta.url)

export function preview(port = 4173) {
  const server = createServer(async (request, response) => {
    const host = request.headers.host ?? ''
    if (!/^127\.0\.0\.1(?::\d+)?$/.test(host)) {
      response.writeHead(403).end()
      return
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405, { Allow: 'GET, HEAD' }).end()
      return
    }
    const pathname = (request.url ?? '/')
      .split('?')[0]
      .replace(/^\/devtools(?=\/)/, '')
    const file = pathname === '/' ? 'index.html' : pathname.slice(1)
    if (!/^(?:index\.html|mark\.svg|assets\/[\w.-]+\.(?:js|css))$/.test(file)) {
      response.writeHead(404).end()
      return
    }
    try {
      const body = await readFile(new URL(file, root))
      response
        .writeHead(200, {
          'Content-Type': types[file.split('.').at(-1)],
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'no-store',
        })
        .end(request.method === 'GET' ? body : undefined)
    } catch {
      response.writeHead(404).end()
    }
  })
  server.listen(port, '127.0.0.1', () =>
    console.log(
      `DevTools · http://127.0.0.1:${server.address().port}/devtools/`,
    ),
  )
  return server
}

if (process.argv[1] === fileURLToPath(import.meta.url)) preview()
