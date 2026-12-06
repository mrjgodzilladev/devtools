import { diffJson, diffText } from './diff.ts'

self.onmessage = ({
  data,
}: MessageEvent<{ left: string; right: string; json: boolean }>) => {
  try {
    self.postMessage({
      changes: (data.json ? diffJson : diffText)(data.left, data.right),
    })
  } catch (error) {
    const code = error instanceof Error ? error.message : ''
    self.postMessage({
      code: ['limit', 'depth', 'json', 'duplicate', 'precision'].includes(code)
        ? code
        : 'operation',
    })
  }
}
