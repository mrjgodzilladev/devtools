# Publicação e hospedagem

Repositório pretendido `mrjgodzilladev/devtools`. Descrição sugerida: `A fast, privacy-first, open-source collection of essential developer tools.` Topics sugeridos: `developer-tools`, `devtools`, `typescript`, `react`, `open-source`, `privacy-first`, `productivity`, `frontend`, `github-pages`.

## GitHub Pages

1. Confirme o usuário autorizado com `gh auth status` e confirme que o destino está disponível ou foi criado expressamente para o projeto.
2. Em um diretório com acesso de escrita a `.git`, inicialize o código e confira os arquivos. O bloco abaixo pressupõe um repositório remoto novo, público e vazio. Em um repositório existente, clone-o e copie os arquivos de origem revisados antes de criar commits.
3. Em **Settings → Pages → Build and deployment**, escolha **GitHub Actions**. Em **Settings → Security**, habilite relatórios privados de vulnerabilidades. Para exigir aprovação de publicação, configure a proteção do ambiente `github-pages` conforme os recursos do plano.
4. Depois de aprovar a auditoria, dispare **Verify and deploy** na branch `main` com o parâmetro `publish` habilitado. O workflow publica a pasta `dist/` somente após auditoria de dependências, tipos, lint, formatação, testes, build e navegador. Confirme o resultado na aba Actions e abra a URL exibida pelo job de deploy. Teste recarregamento em `/devtools/#/tools/json`.
5. Após concluir todos os critérios em [AUDIT.md](AUDIT.md), crie a tag `v1.0.0` e a release, usando as notas do changelog.

```sh
git init -b main
git add .github docs public scripts src tests .editorconfig .gitignore .prettierignore .prettierrc.json AGENTS.md CHANGELOG.md CODE_OF_CONDUCT.md CONTRIBUTING.md LICENSE README.md README.pt-BR.md SECURITY.md index.html package.json package-lock.json tsconfig.json
git diff --cached --check
git diff --cached --stat
git commit -m "feat: initialize the DevTools workbench"
gh repo create mrjgodzilladev/devtools --public --description 'A fast, privacy-first, open-source collection of essential developer tools.' --source=. --remote=origin
git remote -v
git push -u origin main
gh repo edit mrjgodzilladev/devtools --add-topic developer-tools,devtools,typescript,react,open-source,privacy-first,productivity,frontend,github-pages
```

Revise o diff completo e procure segredos antes do commit. Depois da aprovação da release:

```sh
git tag -a v1.0.0 -m 'DevTools 1.0.0'
git push origin v1.0.0
gh release create v1.0.0 --verify-tag --title 'DevTools 1.0.0' --notes-file CHANGELOG.md
```

Clone após a publicação com `git clone https://github.com/mrjgodzilladev/devtools.git`. Execute `cd devtools && npm ci && npm run dev`.

## Outros hosts estáticos

- **Cloudflare Pages**. Configure Node 24, use `npm ci && npm run build` e selecione `dist` como pasta publicada.
- **Nginx**. Copie o conteúdo de `dist/` para o diretório raiz do site ou para o diretório `devtools/` sob a raiz. Sirva HTML como `text/html` e módulos JS como `text/javascript` ou `application/javascript`. Use HTTPS e faça a URL do subdiretório terminar em `/`. O hash das rotas chega somente ao navegador, portanto basta servir `index.html` para a raiz real da aplicação.

[Documentação oficial do GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
