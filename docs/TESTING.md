# Testes

`npm run check` executa TypeScript estrito, a verificação estática de APIs, formatação, testes unitários, build e testes de integração. A suíte unitária cobre as doze ferramentas, busca e armazenamento. A integração verifica CSP e caminhos relativos no HTML gerado e usa um worker real de Node para exercitar as mensagens do bundle de regex.

`npm run test:coverage` mede os módulos de lógica TypeScript que a suíte exercita. Os números não incluem interface React, CSS ou caminhos do navegador.

## Jornada no navegador

Com Chromium e ChromeDriver instalados e nas versões compatíveis, execute:

```sh
npm run build
CHROME_BINARY=/usr/bin/chromium npm run test:e2e
```

O cenário usa a prévia em loopback com o subdiretório `/devtools/`. Ele exercita paleta, entrada, formatação, cópia simulada com sucesso e erro, favoritas, temas, idioma, recarregamento, armazenamento, renderização de texto contendo markup, recursos carregados, regex, cancelamento, timeout simulado e rota inexistente. Verifica larguras entre 320 e 1920 px e grava PNGs do catálogo e de ferramentas em múltiplos tamanhos em `docs/screenshots/`. O CI prepara um artefato de capturas. Use dados sintéticos para as capturas que entrarem nos READMEs.

O ambiente inicial bloqueou abertura da porta de prévia com `EPERM`. Chromium 158 abortou e Firefox 161 encerrou com falha ao iniciar em headless. A inspeção visual, WebKit, medições Lighthouse, tecnologia assistiva e cópia nativa real continuam pendentes. Veja os resultados executados em [AUDIT.md](AUDIT.md).

## Developer Workshop

A suíte de navegador cobre também filtro de categoria, busca sem resultados, limpeza de filtros e retorno de cópia contextual. O roteiro verifica overflow em nove tamanhos e prepara capturas do catálogo, JSON e contador em 360 × 800, 390 × 844, 768 × 1024, 1280 × 720 e 1920 × 1080. Nesta sessão, WebDriver não chegou a iniciar devido ao bloqueio da porta. `npm run check` e `npm run test:coverage` passaram novamente. A cobertura da lógica foi de 99,69% de linhas, 95,41% de branches e 100% de funções.

Na auditoria de release, `npm ci`, `npm run check`, `npm run test:coverage` e `npm run build` passaram. A cobertura de linhas, branches e funções dos módulos exercitados foi 99,69%, 95,48% e 100%, respectivamente. A suíte E2E passou a incluir saídas das 12 ferramentas e captura vinculada à rota efetivamente montada. Sua execução continuou bloqueada por `EPERM` na abertura da prévia. Os testes de cópia no roteiro usam substituições da API.
