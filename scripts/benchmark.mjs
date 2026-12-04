import { executeOperation } from '../src/studio/operations.ts'
import { diffJson, diffText } from '../src/studio/diff.ts'
import { csvToJson } from '../src/studio/data.ts'

const json =
  '[ ' +
  Array.from({ length: 1_000 }, (_, id) =>
    JSON.stringify({ id, name: 'Amostra Unicode 雪' }),
  ).join(', ') +
  ' ]'
const text = Array.from({ length: 800 }, (_, index) => 'line ' + index).join(
  '\n',
)
const csv =
  'name,id\n' +
  Array.from({ length: 1_000 }, (_, index) => 'Amostra 雪,' + index).join('\n')
const cases = {
  'Pipeline JSON → Base64 → SHA-256': async () =>
    executeOperation(
      'digest',
      await executeOperation(
        'base64.encode',
        await executeOperation('json.minify', json),
      ),
      'SHA-256',
    ),
  'Text diff (800 lines)': () =>
    diffText(text, text.replace('line 400', 'changed')),
  'JSON diff (1,000 rows)': () =>
    diffJson(json, json.replace('Amostra Unicode 雪', 'Example')),
  'CSV to JSON (1,000 rows)': () => csvToJson(csv),
}
for (const [name, run] of Object.entries(cases)) {
  for (let count = 0; count < 5; count++) await run()
  const times = []
  for (let count = 0; count < 30; count++) {
    const start = performance.now()
    await run()
    times.push(performance.now() - start)
  }
  times.sort((left, right) => left - right)
  console.log(name, {
    p50Ms: +times[14].toFixed(2),
    p95Ms: +times[28].toFixed(2),
  })
}
