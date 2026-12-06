# Hotfix de confiabilidade do DevTools V3

Revisão de referência `ec6dbfce4701cbc2911b0d0398691530638c0133`, branch `feature/devtools-v3`, versão `3.0.0-beta.1`. A validação remota do hotfix depende de uma nova execução do workflow.

## DT-09 e DT-02

O job 145895520749 do PR #7 falhou na etapa E2E. O servidor já havia anunciado o endereço e o ChromeDriver havia iniciado. O cliente aguardou 10 s pelo retorno de `POST /session`. Nenhum ID de sessão chegou ao teste e a primeira navegação ainda não havia sido enviada. Os logs antigos deixam o estado interno do navegador indeterminado. Tipos, lint, testes unitários e integração, build, cobertura e auditoria passaram antes do E2E. [Log do job](https://github.com/mrjgodzilladev/devtools/actions/runs/47590506142/job/145895520749)

```text
Error: WebDriver POST /session failed
    at file:///home/runner/work/devtools/devtools/tests/browser.test.mjs:39:11
    at process.processTicksAndRejections (node:internal/process/task_queues:104:5)
    at async driver (file:///home/runner/work/devtools/devtools/tests/browser.test.mjs:33:20)
    at async TestContext.<anonymous> (file:///home/runner/work/devtools/devtools/tests/browser.test.mjs:64:27)
    at async Test.run (node:internal/test_runner/test:1409:7)
    at async startSubtestAfterBootstrap (node:internal/test_runner/harness:387:3) {
  [cause]: [DOMException [TimeoutError]: The operation was aborted due to timeout]
}
```

Os quatro jobs usaram Ubuntu 24.04, imagem `20261129.29.1`, runner `20261111.635`, binário `/usr/bin/google-chrome` e ChromeDriver 158.0.8127.88 efetivamente registrado. A imagem declara Google Chrome 158.0.8127.88. O log antigo carece de confirmação por `--version` ou capabilities. Cada versão de Node teve o mesmo npm no push e no PR, respectivamente 24.22.3 com 11.19.1 e 26.13.1 com 11.20.0. O push testou `ec6dbfc` e o PR testou o merge sintético `737618b`. A mesma combinação de Node e driver do job reprovado completou o push em 39,217 s. [Push](https://github.com/mrjgodzilladev/devtools/actions/runs/47590481396) · [PR](https://github.com/mrjgodzilladev/devtools/actions/runs/47590506142) · [Inventário da imagem](https://github.com/actions/runner-images/blob/ubuntu24/20261129.29/images/ubuntu/Ubuntu2404-Readme.md#browsers-and-drivers)

O timeout prematuro é confirmado. A origem da lentidão no runner continua desconhecida. O teste antigo passou em 26,08 s localmente. Com um atraso artificial de 11 s antes de chamar o Chromium, a revisão publicada falhou em `POST /session` com a mesma exceção após 10,15 s. O hotfix criou uma sessão em 11,24 s sob o mesmo atraso. O wrapper encaminha `--version` imediatamente e executa `/usr/bin/chromium "$@"` após o atraso, desde que o processo pai ainda exista. Esse teste reproduz o limite do cliente. DT-02 fica em observação. As evidências do job não implicam portas fixas, navegação, módulos assíncronos, animações, captura ou encerramento.

## Mudanças

- `tests/browser.test.mjs` verifica o build via HEAD e exige `ready: true` do ChromeDriver. Usa `preview(0)`, já suportado em `scripts/preview.mjs`, e `--port=0` no driver. A criação da sessão tem 30 s e comandos comuns continuam com 10 s. As condições de DOM esperam até 5 s entre tentativas, e erros de protocolo interrompem a espera. O limite global segue em 120 s.
- O próprio teste exige que o navegador reconheça movimento reduzido. As capturas aguardam o conteúdo do roteiro e a atualização de layout, evitando promessas de animação sem prazo próprio. Em caso de falha, a coleta tenta registrar etapa, rota, método, endpoint com IDs ocultos, duração, erro, causa, stack, versões, saída do driver, log do Chromium, console e screenshot quando houver sessão acessível. Falhas de coleta preservam a exceção original. O encerramento tem prazos próprios para a sessão e o grupo do driver. O servidor e o perfil temporário são limpos também em falhas de inicialização.
- `src/studio/Pipeline.tsx` rejeita uma segunda leitura concorrente e descarta a conclusão de uma leitura invalidada pelo desmonte. A jornada entrega dois eventos de arquivo na mesma tarefa e confere que só a primeira leitura é iniciada. A revisão também conferiu limites individuais e acumulados, cancelamento e nova execução, associação de resposta à instância ativa, limpeza do workspace, layout, migração, Unicode, diff, mensagens de erro e privacidade.
- `tests/logic.test.mjs` restaura o descritor original de `localStorage`. O trace do warning apontava a leitura direta de `globalThis.localStorage` na preparação do teste, que acionava o getter experimental do Node. Foram cobertos recuperação de JSON inválido, migração, falha de quota, nomes inválidos e duplicados, validação de opções, limites de receita e Unicode.
- `src/styles.d.css.ts` declara apenas o arquivo real `styles.css`. Em `tsconfig.json`, `allowArbitraryExtensions` habilita a resolução dessa declaração enquanto `noUncheckedSideEffectImports` exige resolução para imports de efeito colateral. DT-03 foi reproduzido com TypeScript 7.0.2 separado e a configuração passou com 5.9.3 e 7.0.2. O lockfile continua com 5.9.3. [Referência TypeScript](https://www.typescriptlang.org/tsconfig/allowArbitraryExtensions.html)
- `.github/workflows/ci.yml` publica diagnósticos em falhas E2E. `.gitignore` e `.prettierignore` excluem `artifacts/`. Atualizações de documentação em `docs/` e `CHANGELOG.md` registram os resultados e as limitações.

## Testes e desempenho

O baseline tinha 24 testes unitários. O hotfix tem 26 unitários, quatro de integração e a jornada E2E. A cobertura medida passou de 99,71% para 99,86% em linhas e de 91,99% para 93,50% em branches. Preferências passaram de 75,68% para 83,72% em branches, operações de 92,50% para 100% e transforms de 97% para 98%. O tratamento defensivo da exceção de `atob` permanece sem cobertura direta. O carregamento inicial permaneceu em 89.173 B gzip sob o orçamento de 100 KiB. O total mudou de 105.818 para 105.867 B gzip.

| Benchmark Node 26               | Antes p50/p95 (ms) | Depois p50/p95 (ms) |
| ------------------------------- | -----------------: | ------------------: |
| Pipeline JSON, Base64 e SHA-256 |        1,34 / 2,50 |         1,38 / 2,29 |
| Diff textual de 800 linhas      |        3,59 / 4,98 |         3,72 / 5,43 |
| Diff JSON de 1.000 linhas       |        3,01 / 4,34 |         3,14 / 4,80 |
| CSV para JSON de 1.000 linhas   |        0,53 / 1,31 |         0,46 / 0,93 |

Cada série tem cinco aquecimentos e 30 amostras por caso. As diferenças de uma série local refletem variação de medição em rotinas preservadas.

### Repetições E2E

CachyOS, Chromium e ChromeDriver 158.0.8127.107, com sandbox ativo. Os tempos abaixo são a duração total do executor Node. A imagem Ubuntu 24.04 do GitHub não foi reproduzida localmente.

| Repetição | Node 24.23.0     | Node 26.13.1     |
| --------- | ---------------- | ---------------- |
| 1         | 14,510 s, passou | 13,950 s, passou |
| 2         | 14,997 s, passou | 13,817 s, passou |
| 3         | 14,232 s, passou | 14,921 s, passou |
| 4         | 14,222 s, passou | 13,626 s, passou |
| 5         | 13,922 s, passou | 13,876 s, passou |

As execuções finais tiveram zero falhas. A primeira medição no Node 24 coincidiu com a jornada que simulava atraso, cujos processos estavam ativos no snapshot. A conferência posterior dos PIDs mostrou que todos haviam encerrado. Nos outros nove snapshots não apareceram novos PIDs de Chromium, ChromeDriver ou Crashpad após as jornadas. Uma série de desenvolvimento anterior expôs um erro na leitura da pontuação do anúncio da porta do ChromeDriver. Os relatórios registraram o estágio de prontidão e o stdout. A correção foi aplicada antes da série final.

A jornada com atraso artificial passou em 26,23 s. Para repetir a regressão, use um wrapper executável como `CHROME_BINARY` no comando E2E, primeiro na revisão publicada e depois no hotfix. O atraso se aplica apenas ao lançamento do navegador.

```sh
#!/bin/bash
if [[ $1 != --version ]]; then
  driver_pid=$PPID
  sleep 11
  kill -0 "$driver_pid" 2>/dev/null || exit 1
fi
exec /usr/bin/chromium "$@"
```

A falha proposital com `CHROME_BINARY=/usr/bin/false` registrou a exceção original, o stack e a etapa de criação da sessão. Em uma cópia temporária do build, retirar `app.js` validou a coleta de console e screenshot após a sessão ser criada. Um import de CSS inexistente falhou na checagem dos dois compiladores.

### Verificações e entrega

`npm ci --ignore-scripts`, `npm run check` em Node 24 e 26, `npm run test:coverage`, `npm audit`, `node scripts/build.mjs --measure`, `node scripts/benchmark.mjs` e `git diff --check` foram executados. A auditoria npm reportou zero vulnerabilidades.

A entrega anterior foi localizada em `/tmp/devtools-v3-delivery/devtools-3.0.0-beta.1.zip`. A entrega do hotfix fica em `artifacts/devtools-v3.0.0-beta.1-source.zip`, com o checksum ao lado e o build estático em `artifacts/devtools-v3.0.0-beta.1-static/`. O ZIP contém somente a árvore-fonte do projeto. A validação da entrega verifica CRC, SHA-256, instalação pelo lockfile, build comparado byte a byte e testes na extração.

DT-01 permanece indeterminado. O fechamento de DT-09 e a publicação dependem de nova execução da matriz no GitHub, inclusive confirmação dos artefatos no runner. A origem do atraso inicial permanece sem evidência direta. Firefox, Safari, leitor de tela, contraste manual e hospedagem ativa continuam fora da validação local deste hotfix.
