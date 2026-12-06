# Comparativo V2 e V3

A comparação usa CachyOS, Node 26.13.1 e dados fictícios. A V2 foi extraída da revisão `7eeaea3470700764d46debe04e9f5e0788c52db3`. A medição gzip considera apenas as saídas do build identificadas pelo esbuild.

| Métrica                                   |        V2 |        V3 |
| ----------------------------------------- | --------: | --------: |
| Recursos iniciais gzip                    |  86.746 B |  89.173 B |
| Recursos totais gzip                      | 104.026 B | 105.818 B |
| Testes unitários / integração             |    21 / 4 |    24 / 4 |
| Cobertura de linhas nos módulos medidos   |    99,69% |    99,71% |
| Cobertura de branches nos módulos medidos |    91,97% |    91,99% |
| Cobertura de funções nos módulos medidos  |    93,81% |    93,27% |

Pipeline, Diff Studio e editores especializados conservam carregamento sob demanda.

## Benchmark original

Cinco aquecimentos e 30 amostras por caso. Tempos em ms.

| Caso                             | V2 p50 / p95 | V3 p50 / p95 |
| -------------------------------- | -----------: | -----------: |
| Pipeline JSON → Base64 → SHA-256 |  0,85 / 1,83 |  1,54 / 2,76 |
| Diff textual, 800 linhas         |  3,31 / 4,47 |  4,21 / 7,03 |
| Diff JSON, 1.000 objetos         |  3,14 / 5,25 |  3,59 / 6,12 |
| Conversão CSV, 1.000 linhas      |  0,50 / 0,85 |  0,48 / 1,19 |

## Entradas pequenas, médias e próximas dos limites

Cada caso usa cinco aquecimentos e 30 amostras. CPU agrega as 30 iterações. RSS e PSS são retratos do processo Node após cada caso, com efeitos acumulados dos casos anteriores. Tempos em ms, memória em KiB.

| Tamanho e operação           | V2 p50 / p95 |  V3 p50 / p95 |     CPU V2 / V3 |     RSS V2 / V3 |   PSS V2 / V3 |
| ---------------------------- | -----------: | ------------: | --------------: | --------------: | ------------: |
| Pequeno · Pipeline           |  0,03 / 0,08 |   0,04 / 0,07 |     2,56 / 3,53 |   85484 / 86304 | 59679 / 60542 |
| Pequeno · Diff               |  0,02 / 0,02 |   0,02 / 0,02 |     0,63 / 0,82 |   85612 / 86448 | 59849 / 60848 |
| Pequeno · Regex              |     0 / 0,01 |      0 / 0,01 |     0,16 / 0,17 |   85612 / 86576 | 59913 / 60932 |
| Médio · Pipeline             |  0,24 / 0,94 |      0,29 / 1 |   23,49 / 22,79 |   93076 / 94064 | 67065 / 68136 |
| Médio · Diff                 |  3,22 / 4,42 |   3,12 / 4,45 |    99,55 / 99,4 |   99092 / 99568 | 73153 / 73808 |
| Médio · Regex                |     0 / 0,01 |      0 / 0,01 |     0,15 / 0,16 |   99092 / 99568 | 73157 / 73808 |
| Próximo do limite · Pipeline |   0,81 / 1,4 |   0,78 / 1,04 |   28,58 / 25,74 | 109972 / 110448 | 84169 / 84796 |
| Próximo do limite · Diff     | 26,1 / 30,47 | 27,24 / 29,71 | 791,95 / 800,57 | 118300 / 118928 | 92653 / 93264 |
| Próximo do limite · Regex    |  0,01 / 0,01 |   0,01 / 0,01 |     0,25 / 0,25 | 118300 / 118928 | 92653 / 93264 |

A medição isolada é sensível ao escalonamento e à frequência da CPU. A coluna Node mede as funções diretamente. O E2E mede a experiência com workers e renderização React.

## Navegador V3

No Chromium 158, 30 execuções consecutivas da receita curta mediram 9,2 ms de mediana e 12,2 ms no p95 entre o clique e o status de conclusão. O renderer reportou 19.434.024 bytes de heap JavaScript ao fim da série. A navegação medida atingiu DOM Interactive em 9,2 ms. A instrumentação registrou zero workers de pipeline ativos após cancelamento, reinício e conclusão. Esse contador rastreia instâncias criadas e encerradas pelo aplicativo. O teste não coleta heap por worker e o retrato de heap não estabelece ausência de vazamentos. A baseline de navegador reproduziu a jornada, mas não usava a mesma instrumentação.
