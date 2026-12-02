# DevTools project instructions

DevTools is MRJGodzilla's MIT-licensed frontend workbench. Keep processing local. Production is static, with React and strict TypeScript bundled by esbuild. The intended host is GitHub Pages at `/devtools/`.

- Keep tool inputs and results in React memory. Persist only validated preferences and tool IDs through `src/preferences.ts`.
- Use `src/tools/registry.ts` for tool metadata. Translate interface changes into English and Brazilian Portuguese.
- Render user inputs as text. Keep regex execution in its worker with timeout, cancellation and resource bounds.
- Preserve hash routes and relative assets. Keep third-party URLs out of the app runtime.
- Use Node.js 24 LTS or 26. Run `npm run check` and use `npm run test:e2e` after building when browser execution is available.
- Add relevant limitations to `docs/AUDIT.md`. Confirm security, browser results and deployment before cutting a release.
