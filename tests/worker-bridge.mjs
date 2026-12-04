import { parentPort, workerData } from 'node:worker_threads'

globalThis.self = {
  addEventListener(_type, listener) {
    parentPort.on('message', (data) => listener({ data }))
  },
  set onmessage(listener) {
    parentPort.on('message', (data) => listener({ data }))
  },
  postMessage(value) {
    parentPort.postMessage(value)
  },
}
await import('../dist/assets/' + (workerData ?? 'regex.worker.js'))
