import {
  executeOperation,
  findOperation,
  incompatibleStage,
  parseRecipe,
  pipelineLimit,
  pipelineResultsLimit,
  type Stage,
} from './operations.ts'

self.onmessage = async ({
  data,
}: MessageEvent<{ recipe: string; input: string }>) => {
  let index = -1
  let operationErrors: readonly string[] = []
  try {
    const stages = parseRecipe(data.recipe)
    index = incompatibleStage(stages)
    if (index >= 0) throw new Error('compatibility')
    if (data.input.length > pipelineLimit) throw new Error('limit')
    index = -1
    let value = data.input
    let total = 0
    for (const [position, stage] of stages.entries() as Iterable<
      [number, Stage]
    >) {
      if (!stage.enabled) continue
      index = position
      operationErrors = findOperation(stage.id)?.errors ?? []
      value = await executeOperation(stage.id, value, stage.option)
      total += value.length
      if (value.length > pipelineLimit || total > pipelineResultsLimit)
        throw new Error('limit')
      self.postMessage({ type: 'stage', index, value })
    }
    self.postMessage({ type: 'done' })
  } catch (error) {
    const code = error instanceof Error ? error.message : ''
    self.postMessage({
      type: 'error',
      index,
      code:
        code === 'compatibility' ||
        code === 'limit' ||
        operationErrors.includes(code)
          ? code
          : 'operation',
    })
  }
}
