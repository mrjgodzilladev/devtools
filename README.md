# DevTools 3 · Toolset Consolidation

[Leia em português](README.pt-BR.md)

DevTools 3 is a local-first developer productivity studio with 20 tools, work tabs, reusable data pipelines, and text and JSON comparisons.

[V3 documentation and tool contracts](docs/DEVTOOLS-V3.md)

| If you need to…                              | Use                                               |
| -------------------------------------------- | ------------------------------------------------- |
| Work with JSON or IDs                        | JSON Formatter, UUID Generator                    |
| Encode or decode text                        | Base64, URL Encoder / Decoder                     |
| Generate a hash or password, or read a token | Hash Generator, Password Generator, JWT Inspector |
| Work with text                               | Regex Tester, Text Counter, Case Converter        |
| Convert colors or times                      | Color Converter, Unix Timestamp Converter         |

## Use it

Pick a tool from the catalog or press **Ctrl+K** (**⌘K** on Mac) to open the search palette. Star the tools you reach for often. You can switch between English and Brazilian Portuguese and choose light, dark, or system theme.

## Run it locally

You'll need Node.js 24 LTS or Node.js 26 and npm. In the project directory:

```sh
npm ci --ignore-scripts
npm run dev
```

Open [the local app](http://127.0.0.1:5173/devtools/). Refresh after editing a file to see the rebuilt app.

The app uses React and TypeScript, with esbuild producing static files. To check the code and run the local test suite, use `npm run check`. For a production preview, run `npm run build`, then `npm run preview`.

## What stays on your device

Inputs and results stay in browser memory. DevTools saves your theme, language, the IDs of favorite and recent tools, and validated recipe and workspace layout settings. There are no accounts or analytics. If you copy a result or export UUIDs, the clipboard or downloaded file can keep that data.

## Contribute

Found a bug or have an idea? Open an issue or send a pull request. Use sample data when sharing an example. [Contributing guide](CONTRIBUTING.md)

[Code and tools](docs/ARCHITECTURE.md) · [Tests](docs/TESTING.md) · [Hosting](docs/PUBLISHING.md) · [Security](SECURITY.md)

Created by MRJGodzilla. [MIT license](LICENSE)
