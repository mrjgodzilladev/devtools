# Publicação e hospedagem

O repositório é [mrjgodzilladev/devtools](https://github.com/mrjgodzilladev/devtools). Para a descrição, os tópicos e as notas da versão, consulte o [rascunho da release](RELEASE-1.0.0.md).

## GitHub Pages

1. Confirme o usuário autorizado com `gh auth status` e confirme que o destino está disponível ou foi criado expressamente para o projeto.
2. Trabalhe no clone do repositório. Confira o diff e a lista de arquivos antes de enviar alterações.
3. Em **Settings → Pages → Build and deployment**, escolha **GitHub Actions**. Em **Settings → Security**, habilite relatórios privados de vulnerabilidades. Para exigir aprovação de publicação, configure a proteção do ambiente `github-pages` conforme os recursos do plano.
4. Depois de aprovar a auditoria, dispare **Verify and deploy** na branch `main` com o parâmetro `publish` habilitado. O workflow publica a pasta `dist/` somente após auditoria de dependências, tipos, lint, formatação, testes, build e navegador. Confirme o resultado na aba Actions e abra a URL exibida pelo job de deploy. Teste recarregamento em `/devtools/#/tools/json`.
5. Após concluir todos os critérios em [AUDIT.md](AUDIT.md), crie a tag `v1.0.0` e a release, usando as notas do changelog.

```sh
git status --short
git diff --check
git remote -v
```

Revise o diff completo e procure segredos antes do commit. Depois da aprovação da release:

```sh
git tag -a v1.0.0 -m 'DevTools 1.0.0'
git push origin v1.0.0
gh release create v1.0.0 --verify-tag --title 'DevTools 1.0.0' --notes-file CHANGELOG.md
```

Para obter o código, rode `git clone https://github.com/mrjgodzilladev/devtools.git`. Execute `cd devtools && npm ci && npm run dev`.

## Outros hosts estáticos

- **Cloudflare Pages**. Configure Node 24, use `npm ci && npm run build` e selecione `dist` como pasta publicada.
- **Nginx**. Copie o conteúdo de `dist/` para o diretório raiz do site ou para o diretório `devtools/` sob a raiz. Sirva HTML como `text/html` e módulos JS como `text/javascript` ou `application/javascript`. Use HTTPS e faça a URL do subdiretório terminar em `/`. O hash das rotas chega somente ao navegador, portanto basta servir `index.html` para a raiz real da aplicação.

[Documentação oficial do GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
