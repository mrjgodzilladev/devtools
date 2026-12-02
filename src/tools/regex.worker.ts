import { matchRegex, type RegexRequest } from './regex'

self.addEventListener('message', (event: MessageEvent<RegexRequest>) => {
  try {
    self.postMessage({ ok: true, value: matchRegex(event.data) })
  } catch (error) {
    self.postMessage({
      ok: false,
      code: error instanceof Error ? error.message : 'operation',
    })
  }
})
