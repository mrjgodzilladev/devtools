# Arquitetura

`src/main.tsx` inicia o React. O catálogo, a paleta e a navegação leem os nomes, as categorias e os IDs de `src/tools/registry.ts`. Ao abrir uma ferramenta, o app carrega `ToolWorkspace.tsx`. As transformações de `transforms.ts`, `generators.ts`, `values.ts` e `regex.ts` podem ser testadas sem a interface. A regex roda no worker `regex.worker.ts`.

Cada ferramenta mantém seus dados na memória. O módulo de preferências valida e grava quatro campos: idioma, tema, favoritas e recentes. As rotas usam `#` para funcionar em hospedagem estática sob `/devtools/`. O custo é a indexação limitada das páginas individuais.

React e React DOM são as dependências diretas de produção. TypeScript verifica os tipos e esbuild gera o site estático. As decisões de build e testes estão no [registro de ferramentas](TOOLING.md).

## Adicionar uma ferramenta

1. Cadastre um ID estável, categoria, nome e descrição em `src/tools/registry.ts`. Escreva os nomes e as descrições em inglês e português.
2. Escreva a transformação fora da interface. Aplique os limites antes de alocar memória ou começar uma operação cara.
3. Ligue os controles e o resultado em `ToolWorkspace.tsx`. Reuse os controles de cópia e os códigos de erro.
4. Adicione casos em `tests/logic.test.mjs`. Se a ferramenta mudar um fluxo da interface, cubra esse fluxo no teste de navegador.
5. Rode `npm run check` e abra `/devtools/#/tools/<id>` diretamente.

Quando os controles de uma ferramenta crescerem, mova-os para um componente próprio.

Na V3, layouts nomeados migram o layout único legado. O pipeline usa 400.000 unidades UTF-16 acumuladas nos resultados intermediários. Consulte os [contratos atuais](TOOL-CONTRACTS.md).
