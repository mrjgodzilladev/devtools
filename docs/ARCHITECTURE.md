# Arquitetura

O projeto tem três pontos de entrada operacionais. `src/main.tsx` monta o shell React, `src/tools/ToolWorkspace.tsx` carrega ao abrir uma ferramenta, e `src/tools/regex.worker.ts` roda as expressões em um worker dedicado. `src/tools/registry.ts` define IDs, categorias e descrições bilíngues e atende ao catálogo, à paleta e à navegação. As funções em `transforms.ts`, `generators.ts`, `values.ts` e `regex.ts` podem ser testadas independentemente da interface.

O shell mantém rota, preferências e estado da paleta. Cada sessão de ferramenta mantém o texto na memória do componente. O módulo de preferências valida IDs e grava uma lista fixa de quatro campos. A navegação usa hash para que a hospedagem sempre sirva `index.html`; a contrapartida são URLs com `#` e indexação limitada para páginas individuais.

O cache disponível tinha Vite 7.1.12, afetado por avisos públicos. O projeto usa esbuild 0.28.2 para compilar arquivos estáticos, TypeScript 5.9.3 para tipos e um servidor de prévia restrito a loopback. As dependências de produção são React e React DOM 19.3.1 e seu requisito transitivo. O cache incompleto também levou à adoção de Node Test, cobertura V8 nativa, ChromeDriver e uma verificação estática focada nas APIs proibidas. A justificativa e as limitações ficam em [TOOLING.md](TOOLING.md).

## Adicionar uma ferramenta

1. Escolha um ID estável e cadastre nome, descrição, ícone e categoria em `src/tools/registry.ts`. Inclua inglês e português.
2. Implemente a transformação com funções testáveis e valide limites antes de alocar memória ou iniciar operações caras.
3. Ligue opções e execução à área compartilhada em `ToolWorkspace.tsx`. Use textos traduzidos e os controles de entrada, saída, cópia e erros existentes.
4. Adicione vetores em `tests/logic.test.mjs` e estenda o fluxo de navegador se a ferramenta introduzir um comportamento novo.
5. Rode `npm run check` e confirme que a nova rota abre diretamente em `/devtools/#/tools/<id>`.

O mesmo registro abastece busca, categorias, favoritas, recentes e paleta. Se a matriz de campos crescer, extraia um componente específico da ferramenta antes de aumentar o workspace compartilhado.
