import { parentPort } from 'node:worker_threads'

globalThis.self = {
  addEventListener(_type, listener) {
    parentPort.on('message', (data) => listener({ data }))
  },
  postMessage(value) {
    parentPort.postMessage(value)
  },
}
await import('../dist/assets/regex.worker.js')
