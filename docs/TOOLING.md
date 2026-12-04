# Registro de ferramentas

Na primeira sessão, a inspeção encontrou Node 26.13.1, npm 12.2.3, Chromium 158, ChromeDriver 158, Firefox 161, Git, GitHub CLI, Python e cache npm. O workspace começou sem arquivos de projeto ou instruções AGENTS.md locais. `.git`, `.agents` e `.codex` estavam vazios e protegidos pela sessão. A lista de ferramentas expunha conectores Firecrawl, Sites, PostHog, Pages e outros serviços de trabalho.

Foram lidas as skills Firecrawl e Read Docs. O Firecrawl retornou a documentação oficial de publicação estática do Vite. A busca web complementou o levantamento das referências, dos avisos de dependências e dos commits de GitHub Actions. O projeto tem identidade própria e o destino solicitado é GitHub Pages. Nenhum serviço externo executa a aplicação. [Guia de publicação estática](https://vite.dev/guide/static-deploy)

As skills de terceiros citadas na especificação e HyperResearch não apareceram na lista ativa de skills locais. Nenhum script remoto foi executado. PostHog estava exposto como conector, sem uso no projeto. Não houve delegação a agentes.

DNS do registry npm e portas de escuta locais estavam bloqueados. O cache conseguiu resolver React, TypeScript, Prettier e esbuild. Vitest e ESLint tinham arquivos parciais sem resolução consistente do grafo. Playwright e Testing Library não estavam disponíveis no cache. A implementação usa Node Test, cobertura V8 nativa, WebDriver e lint AST focado em APIs, preservando o lockfile com pacotes obtidos do cache npm.

No refinamento, a skill Firecrawl foi consultada e usada para recuperar a página pública de DevToys. A ferramenta web abriu as nove referências solicitadas. A inspeção local voltou a encontrar Chromium, Firefox e ChromeDriver. A prévia e a execução direta do Chromium permaneceram bloqueadas. As skills de terceiros nomeadas no pedido não apareceram no inventário ativo. Nenhum componente, fonte ou script de terceiros foi incorporado.

O Vite 7.1.12 disponível no cache foi descartado após a consulta aos avisos de segurança. O esbuild compila os arquivos estáticos. A prévia escuta em loopback. [Avisos do Vite](https://github.com/vitejs/vite/security) · [Releases do esbuild](https://github.com/evanw/esbuild/releases)
