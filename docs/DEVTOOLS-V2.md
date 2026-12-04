# DevTools 2 · Developer Productivity Studio

[Português](DEVTOOLS-V2.pt-BR.md) · [Implementation checkpoint](IMPLEMENTATION-STATUS.md)

| V1                            | V2                                                                            |
| ----------------------------- | ----------------------------------------------------------------------------- |
| 12 individual tools           | 20 tools, work tabs and explicit result transfer                              |
| Individual transformations    | Versioned recipes and cancellable worker execution with intermediate results  |
| JSON formatter                | JSON tree, JSON Pointer and bidirectional JSON/CSV conversion                 |
| Manual visual comparison      | Line and structural JSON diff in a worker                                     |
| Tool palette and privacy page | Command Center with modules, operations and recipes, plus local-data controls |

## Workflow

Open a JSON Formatter tab, choose **Validate**, and send the result to Pipeline Studio. Add **Minify JSON**, **Encode Base64** and **Compute digest** with SHA-256. Run, expand the intermediate results and save the recipe for new input. Send two outputs to Diff Studio to populate its comparison editors in order.

Navigation, language and theme changes retain open editor state. Output notices retain the language used when generated. Closing a tab releases its component state. Clear workspace resets the transient sessions and reload discards them. The browser stores theme, language, favorite and recent IDs, up to 12 tool IDs in one saved layout, and up to 12 recipes. Recipes save registered operations, enabled state and fixed options. Each recipe allows 12 steps and 8,192 UTF-16 units in its versioned JSON representation. The pipeline permits 100,000 UTF-16 units per input or intermediate result and runs with a four-second worker deadline. Recipe import and export use editable JSON that can be copied or pasted. Imported recipes wait for explicit execution.

## Data contracts

- JSON format, minify and validate preserve number spelling and duplicate keys. Structural features reject duplicate decoded keys, unsafe integers and nonfinite numbers, allow 40 levels of nesting and use JavaScript floating-point for fractions.
- JSON Pointer accepts escaped slash-separated segments and an empty root path. Tree view accepts 2,000 nodes and paths up to 2,048 UTF-16 units.
- CSV uses commas, quoted fields and doubled quotes. LF, CRLF and CR are valid record separators. Headers must be unique and nonempty and rows must match the header. JSON records must contain exactly the same field names and string values. Empty strings stay empty. Formula-like cells are rejected when producing CSV.
- Text diff accepts up to 1,000 lines and 100,000 UTF-16 units per side. Line separator styles compare as equivalent. JSON diff ignores object key order and compares arrays by index. The comparison worker has a three-second deadline.
- Query strings use ordered string pairs with duplicate names preserved. UTF-8 bytes, UTF-16 units and Unicode code points are distinct measures.

## CachyOS verification

Run with Node 24 or 26 and matching Chromium and ChromeDriver. E2E requires local TCP access and a functioning Chromium sandbox. CI uses Node 24 and Chrome on Ubuntu.

```sh
chromium --version
chromedriver --version
npm ci --ignore-scripts
npm run check
npm run test:coverage
CHROME_BINARY=/usr/bin/chromium CHROMEDRIVER=/usr/bin/chromedriver npm run test:e2e
npm audit --audit-level=high
node scripts/build.mjs --measure
node scripts/benchmark.mjs
```

## V3 backlog

Multiple saved workspace layouts, a larger shared operation catalog, recipe file import/export, finer diff navigation, and browser memory and assistive-technology profiling.

Suggested repository name **devtools**. Description **Local-first developer productivity studio with a tabbed workspace, reusable data pipelines, and text and JSON comparison.**

Suggested prerelease **2.0.0-beta.1** and commit `feat: introduce DevTools 2 productivity studio`.

## Security review

Browser-local input and output, restrictive CSP, worker deadlines, explicit clipboard writes and allowlisted recipe options were verified. Structured JSON uses own-property path traversal and rejects duplicate keys and unsafe integers. CSV generation rejects risky spreadsheet prefixes. The npm registry audit reported zero vulnerabilities on December 4, 2026. GitHub Actions and Pages deployment were inspected locally. Firefox, Safari, full assistive-technology coverage and renderer memory were outside the completed matrix. See the [Portuguese security record](AUDIT.md).
