# Testes

| Comando                    | O que verifica                                                                               |
| -------------------------- | -------------------------------------------------------------------------------------------- |
| `npm run check`            | Tipos, APIs proibidas, formatação, testes unitários, build e integração                      |
| `npm test`                 | As 12 ferramentas, a busca e as preferências                                                 |
| `npm run test:integration` | CSP, caminhos relativos e troca de mensagens com o bundle do worker. Rode o build primeiro   |
| `npm run test:coverage`    | Cobertura da lógica TypeScript exercitada. A interface e o navegador ficam fora dessa medida |

## No navegador

Use versões compatíveis de Chromium e ChromeDriver. Se Chromium estiver em outro caminho, ajuste `CHROME_BINARY`.

```sh
npm run build
CHROME_BINARY=/usr/bin/chromium npm run test:e2e
```

O roteiro abre a prévia em `/devtools/`, percorre as ferramentas e verifica busca, filtros, paleta, favoritas, tema, idioma, recarga, armazenamento e rota inexistente. Usa dados de exemplo para testar a renderização como texto e verifica os recursos carregados. Os casos de cópia e timeout usam substituições controladas.

O teste verifica larguras de 320 a 1920 px e salva capturas em `docs/screenshots/`. No CI, procure o artefato `browser-screenshots`. Use apenas dados de exemplo em imagens públicas.

Para resultados, números de cobertura e falhas observadas em cada etapa, consulte o [registro de verificações](AUDIT.md).

## CachyOS e Fish

Execute o E2E com Chromium e ChromeDriver do mesmo major. O comando preserva o sandbox do navegador.

```fish
npm ci --ignore-scripts
npm run check
npm run test:coverage
env CHROME_BINARY=/usr/bin/chromium CHROMEDRIVER=/usr/bin/chromedriver npm run test:e2e
npm audit --audit-level=high
node scripts/build.mjs --measure
node scripts/benchmark.mjs
```

O E2E aceita `AXE_SOURCE=/caminho/axe.min.js` para auditoria automatizada opcional. O script do axe é injetado pelo WebDriver apenas durante os testes. A jornada também mede 30 execuções do pipeline e verifica o encerramento dos workers.
