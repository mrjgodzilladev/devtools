# Performance

O catálogo usa fontes do sistema, uma folha CSS e módulos JavaScript. O editor carrega ao abrir uma ferramenta. Expressões regulares rodam no worker. A aplicação tem limites de 100.000 unidades UTF-16 para entradas comuns, 20.000 para texto de regex e 24.000 para JWT. Base64 permite até 600.000 unidades na decodificação. JSON formatado e resultados do worker têm limites próprios.

Para medir o build, execute `npm run build` e `node scripts/measure.mjs`. O script lê os bytes do grafo inicial e dos artefatos diferidos e mede gzip nível 9 com Node. As medidas representam tamanho de arquivo, sem overhead HTTP ou cache.

Consulte o [registro de verificações](AUDIT.md) para ver as medições e as pendências de cada rodada. Registre versão, viewport, CPU, rede e número de repetições ao medir. Para INP, use interações reais ou uma metodologia que documente a métrica como estimativa.

## Comparação do refinamento

| Gzip nível 9       | Baseline | Developer Workshop |
| ------------------ | -------: | -----------------: |
| JavaScript inicial | 75.673 B |           75.584 B |
| CSS                |  3.126 B |            3.409 B |
| Módulos diferidos  |  8.707 B |            8.845 B |
| Entrada do worker  |    197 B |              197 B |

O CSS ganhou estilos para índice por categoria, três composições de bancada e feedback contextual. A diferença total no carregamento inicial é de 194 B comprimidos. O refinamento usa apenas fontes locais e um SVG de marca. Os números de execução e de experiência de carregamento dependem de uma sessão de navegador.

Na auditoria de release, o build mediu 75.583 B de JavaScript inicial, 3.401 B de CSS, 8.855 B de módulos diferidos e 197 B para a entrada do worker. Em relação ao Developer Workshop, as diferenças gzip foram −1 B, −8 B, +10 B e 0 B, respectivamente. Lighthouse, memória do renderer, tarefas longas e métricas de navegação ficaram bloqueados neste ambiente.

## DevTools V2

Node 26.13.1 · CachyOS. Gzip padrão do Node por artefato, sem cabeçalhos, HTML ou imagem de marca. O grafo inicial inclui os imports estáticos e o CSS. O total inclui todos os chunks e workers emitidos pelo build. V1 reconstruída a partir de `b1847cb` com o patch local anterior preservado.

| Métrica      | Baseline V1 |        V2 |
| ------------ | ----------: | --------: |
| Inicial gzip |    79.822 B |  86.746 B |
| Total gzip   |    88.952 B | 104.026 B |

O teto experimental inicial é 120.000 B gzip. Rode `node scripts/build.mjs --measure` para reproduzir os tamanhos.

Microbenchmarks de lógica em Node com cinco aquecimentos e 30 execuções por caso. Os tempos abaixo não incluem inicialização de worker, clonagem de mensagens, renderização ou latência de interação. Nenhuma medição de heap do navegador foi coletada.

| Operação                         |     p50 |     p95 |
| -------------------------------- | ------: | ------: |
| Pipeline JSON → Base64 → SHA-256 | 1,01 ms | 2,17 ms |
| Diff de texto, 800 linhas        | 4,04 ms | 5,72 ms |
| Diff JSON, 1.000 registros       | 3,45 ms | 5,22 ms |
| CSV para JSON, 1.000 registros   | 0,48 ms | 0,66 ms |

Reprodução com `node scripts/benchmark.mjs`.
