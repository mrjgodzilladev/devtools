import { build, context } from 'esbuild'
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { preview } from './preview.mjs'

const output = new URL('../dist/', import.meta.url)
await mkdir(output, { recursive: true })

const csp =
  "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; worker-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'; object-src 'none'"
const options = {
  entryPoints: {
    app: 'src/main.tsx',
    'regex.worker': 'src/tools/regex.worker.ts',
  },
  outdir: 'dist/assets',
  bundle: true,
  format: 'esm',
  splitting: true,
  jsx: 'automatic',
  target: ['chrome110', 'firefox115', 'safari16.4'],
  minify: true,
  define: { 'process.env.NODE_ENV': '"production"' },
  plugins: [
    {
      name: 'static-entry',
      setup(builder) {
        builder.onEnd(async (result) => {
          if (result.errors.length) return
          const template = await readFile(
            new URL('../index.html', import.meta.url),
            'utf8',
          )
          const html = template
            .replace(
              '<meta charset="UTF-8" />',
              `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${csp}" />`,
            )
            .replace(
              '</head>',
              '<link rel="stylesheet" href="./assets/app.css" />\n  </head>',
            )
            .replace('/src/main.tsx', './assets/app.js')
          await Promise.all([
            writeFile(new URL('index.html', output), html),
            copyFile(
              new URL('../public/mark.svg', import.meta.url),
              new URL('mark.svg', output),
            ),
          ])
        })
      },
    },
  ],
}

if (process.argv.includes('--watch')) {
  const session = await context(options)
  await session.rebuild()
  await session.watch()
  preview(5173)
} else {
  await build(options)
}
