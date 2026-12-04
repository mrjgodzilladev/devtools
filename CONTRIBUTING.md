# Contributing to DevTools

Found a bug? Tell us which tool you used, what you expected, and what happened. A small example goes a long way. Use sample data in issues, tests, screenshots, and logs.

## Make a change

1. Install Node.js 24 LTS or 26, then run `npm ci` and `npm run dev`.
2. Run `npm run check` before opening a pull request. Format changed files with `npx prettier --write <files>`.
3. For changes that affect the interface or a tool, run the browser test and say what you verified in the pull request. [Test guide](docs/TESTING.md)

Keep transformations separate from the interface. Add both English and Brazilian Portuguese strings when changing UI copy. Note changes users will notice in the changelog. [Adding a tool](docs/ARCHITECTURE.md#adicionar-uma-ferramenta)

For security reports, use the private channel described in the [security policy](SECURITY.md).
