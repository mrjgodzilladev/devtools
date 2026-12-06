# DevTools 2 · Developer Productivity Studio

[English](DEVTOOLS-V2.md) · [Checkpoint](IMPLEMENTATION-STATUS.md)

| V1                             | V2                                                                                        |
| ------------------------------ | ----------------------------------------------------------------------------------------- |
| 12 ferramentas individuais     | 20 ferramentas com abas e transferência explícita                                         |
| Transformações isoladas        | Receitas versionadas com execução cancelável em worker e resultados intermediários        |
| Formatador JSON                | Árvore, JSON Pointer e conversão JSON/CSV bidirecional                                    |
| Comparação manual              | Comparação por linha e estrutural em worker                                               |
| Paleta e página de privacidade | Central de comandos com módulos, operações e receitas, além de controles de armazenamento |

## Fluxo

Abra uma aba do Formatador JSON, escolha **Validar** e envie o resultado ao Pipeline Studio. Adicione **Minificar JSON**, **Codificar Base64** e **Calcular hash** com SHA-256. Execute, expanda os resultados intermediários e salve a receita para repetir o processo com novos dados. Envie duas saídas ao Diff Studio para preencher os editores de comparação em ordem.

A navegação, o idioma e o tema preservam o estado dos editores abertos. Avisos de resultados anteriores ficam no idioma em que foram gerados. Fechar uma aba descarta seu estado. Limpar o workspace descarta as sessões temporárias. Recarregar descarta entradas e resultados. O navegador armazena tema, idioma, IDs de favoritas e recentes, até 12 IDs num layout salvo e até 12 receitas. Receitas guardam apenas operações registradas, etapas ativas e opções fixas. Cada receita tem até 12 etapas e 8.192 unidades UTF-16 no formato JSON versionado. Entradas e resultados intermediários do pipeline têm limite de 100.000 unidades UTF-16 e o worker tem prazo de quatro segundos. A troca de receitas usa JSON editável por copiar e colar. A execução exige ação explícita.

## Contratos de dados

- Formatação, minificação e validação preservam a escrita dos números e chaves duplicadas. Funções estruturais rejeitam chaves duplicadas após decodificação, inteiros inseguros e números não finitos, aceitam 40 níveis de profundidade e usam ponto flutuante JavaScript para frações.
- JSON Pointer usa segmentos separados por barras e escapados. O caminho vazio seleciona a raiz. A árvore aceita 2.000 nós e caminhos de até 2.048 unidades UTF-16.
- CSV usa vírgulas, campos entre aspas e aspas duplicadas como escape. LF, CRLF e CR separam registros. Os cabeçalhos devem ser únicos e não vazios, e cada linha deve corresponder ao cabeçalho. Registros JSON precisam das mesmas chaves e valores textuais. Strings vazias são preservadas. A saída CSV rejeita campos com aparência de fórmula.
- Diff de texto aceita 1.000 linhas e 100.000 unidades UTF-16 por lado. Estilos de quebra de linha são equivalentes. O diff JSON ignora a ordem das chaves e compara arrays por índice. O worker tem prazo de três segundos.
- Query strings preservam a ordem e nomes repetidos. O analisador distingue bytes UTF-8, unidades UTF-16 e pontos de código Unicode.

## CachyOS

Use Node 24 ou 26 e versões correspondentes de Chromium e ChromeDriver. O E2E precisa de TCP local e sandbox funcional. A CI usa Node 24 e Chrome no Ubuntu.

```sh
chromium --version
chromedriver --version
npm ci --ignore-scripts
npm run check
npm run test:coverage
CHROME_BINARY=/usr/bin/chromium CHROMEDRIVER=/usr/bin/chromedriver npm run test:e2e
npm audit --audit-level=high
node scripts/build.mjs --measure
node scripts/benchmark.mjs
```

## Backlog da V3

Vários layouts salvos, ampliação do catálogo compartilhado de operações, troca de receitas por arquivo, navegação de diff mais granular e medições com tecnologias assistivas e de memória no navegador.

Nome sugerido **devtools**. Descrição **Studio local para desenvolvedores com workspace em abas, pipelines de dados reutilizáveis e comparação de texto e JSON.**

Pré-release sugerida **2.0.0-beta.1** e commit `feat: introduce DevTools 2 productivity studio`.
