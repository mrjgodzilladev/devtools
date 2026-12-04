import {
  executeOperation,
  incompatibleStage,
  parseRecipe,
  pipelineLimit,
  type Stage,
} from './operations.ts'

self.onmessage = async ({
  data,
}: MessageEvent<{ recipe: string; input: string }>) => {
  let index = -1
  try {
    const stages = parseRecipe(data.recipe)
    index = incompatibleStage(stages)
    if (index >= 0) throw new Error('compatibility')
    if (data.input.length > pipelineLimit) throw new Error('limit')
    let value = data.input
    for (const [position, stage] of stages.entries() as Iterable<
      [number, Stage]
    >) {
      if (!stage.enabled) continue
      index = position
      value = await executeOperation(stage.id, value, stage.option)
      if (value.length > pipelineLimit) throw new Error('limit')
      self.postMessage({ type: 'stage', index, value })
    }
    self.postMessage({ type: 'done' })
  } catch (error) {
    const code = error instanceof Error ? error.message : ''
    self.postMessage({
      type: 'error',
      index,
      code: [
        'json',
        'depth',
        'base64',
        'utf8',
        'url',
        'limit',
        'compatibility',
      ].includes(code)
        ? code
        : 'operation',
    })
  }
}
