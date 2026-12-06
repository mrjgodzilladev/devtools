# CI da V3

| Execução    | Revisão | Evidência observada                                          | Decisão                                             |
| ----------- | ------- | ------------------------------------------------------------ | --------------------------------------------------- |
| 46941217581 | main    | E2E terminou com DOMException TimeoutError                   | Instrumentar o comando WebDriver que excede o prazo |
| 47038417108 | PR #1   | TypeScript 7.0.2 produziu TS2882 na importação de styles.css | Manter 5.9.3 até validar migração                   |
| 47038928165 | PR #2   | Timeout no E2E, upload Pages condicional sem execução        | Manter upload Pages 4.0.0                           |
| 47038935920 | PR #3   | Timeout no E2E, publicação sem execução                      | Manter deploy Pages 4.0.5                           |
| 47038937760 | PR #4   | Verificação completa verde, incluindo artefato de capturas   | Adotar upload-artifact 7.0.2 para capturas          |
| 47038946038 | PR #5   | Verificação completa verde                                   | Adotar setup-node 7.1.0                             |
| 47409961231 | PR #6   | V2 verde, incluindo E2E                                      | Usar como baseline                                  |

Os sete logs integrais foram consultados via GitHub CLI. Os três timeouts aparecem dentro do E2E e os logs históricos não incluem o endpoint WebDriver que excedeu o prazo. Os PRs de Pages não exercitam publicação. A combinação mantida transmite o artefato `github-pages` previsto pelos contratos de upload e deploy. A matriz publica um único artefato em dispatch explícito na main, a partir da verificação Node 24, e o deploy depende do sucesso da matriz inteira.

Pushes em branches `feature/**` antecipam a verificação e execuções superadas do mesmo ref são canceladas. O evento de PR testa a revisão de integração gerada pelo GitHub. O workflow revisado aguarda execução remota autorizada.

## Hotfix 3.0.0-beta.1

| Execução    | Evento | Node    | Resultado E2E                                          |
| ----------- | ------ | ------- | ------------------------------------------------------ |
| 47590481396 | Push   | 24.22.3 | Aprovado, 37,715 s                                     |
| 47590481396 | Push   | 26.13.1 | Aprovado, 39,217 s                                     |
| 47590506142 | PR     | 24.22.3 | Aprovado, 36,834 s                                     |
| 47590506142 | PR     | 26.13.1 | Job 145895520749, timeout em `POST /session` após 10 s |

A etapa E2E agora publica `browser-screenshots-node-*` em caso de sucesso e `browser-diagnostics-node-*` em caso de falha. Ambos expiram após sete dias. Os resultados históricos e a investigação local constam no [relatório do hotfix](HOTFIX-V3.md). A matriz do hotfix aguarda execução no GitHub.
