# Publicação e hospedagem

O repositório é [mrjgodzilladev/devtools](https://github.com/mrjgodzilladev/devtools). A candidata está descrita no [guia V3](DEVTOOLS-V3.md).

## GitHub Pages

1. Confirme o usuário autorizado com `gh auth status` e confirme que o destino está disponível ou foi criado expressamente para o projeto.
2. Trabalhe no clone do repositório. Confira o diff e a lista de arquivos antes de enviar alterações.
3. Em **Settings → Pages → Build and deployment**, escolha **GitHub Actions**. Em **Settings → Security**, habilite relatórios privados de vulnerabilidades. Para exigir aprovação de publicação, configure a proteção do ambiente `github-pages` conforme os recursos do plano.
4. Depois de aprovar a auditoria, dispare **Verify and deploy** na branch `main` com o parâmetro `publish` habilitado. O workflow publica a pasta `dist/` somente após auditoria de dependências, tipos, lint, formatação, testes, build e navegador. Confirme o resultado na aba Actions e abra a URL exibida pelo job de deploy. Teste recarregamento em `/devtools/#/tools/json`.
   Confira a árvore de trabalho e o destino antes de autorizar qualquer publicação.

```sh
git status --short
git diff --check
git remote -v
```

## Outros hosts estáticos

- **Cloudflare Pages**. Configure Node 24, use `npm ci --ignore-scripts && npm run build` e selecione `dist` como pasta publicada.
- **Nginx**. Copie o conteúdo de `dist/` para o diretório raiz do site ou para o diretório `devtools/` sob a raiz. Sirva HTML como `text/html` e módulos JS como `text/javascript` ou `application/javascript`. Use HTTPS e faça a URL do subdiretório terminar em `/`. O hash das rotas chega somente ao navegador, portanto basta servir `index.html` para a raiz real da aplicação.

[Documentação oficial do GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

Na V3, a matriz verifica Node.js 24 e 26. Apenas o job Node 24 empacota Pages após um dispatch explícito na main. O job de publicação exige sucesso da matriz inteira. Consulte o [relatório de CI](CI-V3.md).

## Cabeçalhos para hospedagem configurável

Sirva HTML, scripts e estilos com o tipo MIME correto e `X-Content-Type-Options: nosniff`. No documento, replique a CSP do build e acrescente `frame-ancestors 'none'` quando o produto não precisar de incorporação. Em respostas de workers, limite imports à origem local e desabilite conexões e avaliação dinâmica. Uma política inicial para os workers está abaixo.

```http
Content-Security-Policy: default-src 'none'; script-src 'self'; connect-src 'none'
```

No GitHub Pages, a meta CSP cobre o documento. O host não oferece configuração equivalente para `frame-ancestors` ou para as respostas dos workers.
