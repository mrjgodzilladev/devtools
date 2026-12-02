import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

const sizes = new Map()
function visit(name, group) {
  if (sizes.has(name)) return
  const buffer = readFileSync(
    new URL('../dist/assets/' + name, import.meta.url),
  )
  sizes.set(name, {
    group,
    bytes: buffer.length,
    gzip: gzipSync(buffer, { level: 9 }).length,
  })
  const js = buffer.toString()
  for (const dependency of js.matchAll(
    /(?:from|import)\s*["']\.\/([^"']+\.js)["']/g,
  )) {
    visit(dependency[1], group)
  }
  if (group === 'initial') {
    for (const dependency of js.matchAll(
      /import\(["']\.\/([^"']+\.js)["']\)/g,
    )) {
      deferred.add(dependency[1])
    }
  }
}
const deferred = new Set()
visit('app.js', 'initial')
visit('app.css', 'css')
for (const name of deferred) visit(name, 'tool')
visit('regex.worker.js', 'worker')
console.table(Object.fromEntries(sizes))
console.log(
  'Initial JS gzip bytes:',
  [...sizes.values()]
    .filter((file) => file.group === 'initial')
    .reduce((total, file) => total + file.gzip, 0),
)
