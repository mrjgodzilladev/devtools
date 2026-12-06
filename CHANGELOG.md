# Changelog

## 3.0.0-beta.1 · candidate

- Preserve the 20-tool catalog and refine Unicode, CSV, query string and text diff behavior.
- Import and download validated recipe files, duplicate stages and bound aggregate intermediate output.
- Save named workspace layouts and filter structural and textual changes.
- Verify the build on Node.js 24 and 26 in GitHub Actions.
- Give Chromium session startup its own deadline and publish browser diagnostics on E2E failures.
- Guard recipe import against concurrent reads and discard pending imports when the workspace is cleared.
- Check the stylesheet side-effect import with a file-specific TypeScript declaration.

## Previous changes

- Rewrite the READMEs, tool labels, and help text in English and Brazilian Portuguese.
- Keep test history in the audit and put everyday commands in the guides.

- Show validation errors in the input pane and allow keyboard focus on scrollable results.
- Bind browser checks to the rendered tool and require an explicit GitHub Pages dispatch.

- Open directly on a grouped tool index and streamline navigation on narrow screens.
- Introduce the Developer Workshop palette, wordmark and task-specific workspace proportions.
- Use operation-specific buttons and show copy feedback next to the result.
- Extend browser checks and screenshot targets for the refined layout.
- Implement twelve local developer tools and a bilingual workspace.
- Add instant search, category filters, favorites, recent tools, command palette and themes.
- Preserve JSON number lexemes and run regex evaluation in a cancellable worker.
- Add unit tests, worker integration tests, a browser journey and a gated static deployment workflow.
- Document hosting, privacy, architecture and release verification.
