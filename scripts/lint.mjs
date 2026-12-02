import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import ts from 'typescript'

function check(folder) {
  for (const item of readdirSync(folder, { withFileTypes: true })) {
    const file = join(folder, item.name)
    if (item.isDirectory()) {
      check(file)
      continue
    }
    if (!/\.tsx?$/.test(file)) continue
    const source = ts.createSourceFile(
      file,
      readFileSync(file, 'utf8'),
      ts.ScriptTarget.Latest,
      true,
    )
    function reject(node, message) {
      const { line, character } = source.getLineAndCharacterOfPosition(
        node.getStart(source),
      )
      console.error(`${file}:${line + 1}:${character + 1}: ${message}`)
      process.exitCode = 1
    }
    function visit(node) {
      if (
        ts.isJsxAttribute(node) &&
        node.name.getText(source) === 'dangerouslySetInnerHTML'
      )
        reject(node, 'Render content as text.')
      if (ts.isCallExpression(node) || ts.isNewExpression(node)) {
        const callee = node.expression.getText(source)
        if (
          /^(?:(?:globalThis|window)\.)?(?:eval|Function|fetch|XMLHttpRequest|WebSocket)$/.test(
            callee,
          ) ||
          callee === 'Math.random'
        )
          reject(node, 'Disallowed API in DevTools source.')
      }
      ts.forEachChild(node, visit)
    }
    visit(source)
  }
}
check('src')
