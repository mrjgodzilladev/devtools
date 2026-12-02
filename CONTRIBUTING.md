# Contributing to DevTools

Use Node.js 24 LTS or 26. Install with `npm ci`, develop with `npm run dev` and run `npm run check` before opening a pull request. Format changed files with `npx prettier --write <files>`. Run the ChromeDriver journey for changes that affect navigation, accessibility, preferences or tools.

Keep transformation logic independent of the UI. Use synthetic values in issues, tests, screenshots and logs. Supply English and Brazilian Portuguese strings for new interface copy. Record observable behavior changes in the changelog.

See the [tool contribution guide](docs/ARCHITECTURE.md#adicionar-uma-ferramenta) and [test guide](docs/TESTING.md). Send security reports through the channel described in [SECURITY.md](SECURITY.md).
