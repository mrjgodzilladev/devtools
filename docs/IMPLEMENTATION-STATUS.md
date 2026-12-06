# DevTools V3 · checkpoint

## Onda 1 · baseline e CI

- Workspace limpo na branch `feature/devtools-v3` em `7eeaea3470700764d46debe04e9f5e0788c52db3`, mesma revisão da V2.
- CachyOS, Node 26.13.1, npm 12.2.3 e Chromium/ChromeDriver 158.0.8127.107. React 19.3.1, TypeScript 5.9.3, esbuild 0.28.2 e Prettier 3.10.1 confirmados.
- A linha de base passou com 21 testes unitários, quatro de integração e 99,69% de linhas nos módulos TypeScript medidos. Recursos inicial e total, respectivamente, com 86.746 e 104.026 bytes gzip.
- Matriz Node 24 e 26, verificações em branches de desenvolvimento e atualização seletiva das Actions. Evidência dos sete runs em [CI-V3.md](CI-V3.md).

## Ondas 2 e 3 · contratos e Studio

- Revisão dos 20 contratos, pesquisa do identificador DT-01 e regressões de Unicode, fórmulas CSV e alinhamento do diff.
- Receitas com importação/exportação de arquivo, validação estrita e limite de resultados agregados do pipeline.
- Layouts nomeados com migração da V2, filtros no Diff Studio e proteção contra mensagens atrasadas dos workers.

## Onda 4 · candidatas

- Quatro candidatas avaliadas e encaminhadas ao [backlog V4](BACKLOG-V4.md). O catálogo atual preserva 20 ferramentas.

## Ondas 5 e 6 · medição e verificação

- Comparativo de gzip, latência, CPU e RSS/PSS no [relatório de desempenho](COMPARATIVO-V2-V3.md). A candidata ficou em 89.173 bytes gzip no carregamento inicial.
- Node 24.23.0 e 26.13.1 passaram nos checks com 24 testes unitários e quatro de integração. Chromium/ChromeDriver 158 passou no E2E com sandbox, em `/devtools/`. Axe-core executado em quatro telas.
- A investigação de CI e a candidata estão prontas para revisão local. A próxima ação externa, quando autorizada, é executar o workflow no GitHub e conferir os dois jobs da matriz. Contraste manual, Firefox, Safari, leitor de tela e medidas por processo de worker seguem pendentes.

## Hotfix 3.0.0-beta.1

- Diagnóstico da falha remota localizada em `POST /session`, orçamento específico de inicialização e artefatos de falha no workflow.
- Regressões de importação concorrente, preferências, limites e Unicode. A prática de execução e os resultados ficam no [relatório do hotfix](HOTFIX-V3.md).
- A aprovação remota do hotfix depende de uma nova execução da matriz.

## Histórico de referência

### Checkpoint V2

## Onda 1 · baseline concluída

- Raiz canônica: `/home/mrjgodzilla/Documentos/Github/DevTools`. Origem conferida. HEAD `b1847cb`, versão 1.0.0 no manifest, nenhuma tag local. Branch de trabalho `feature/devtools-v2`.
- Refinamento anterior: 24 arquivos modificados. Preservados o PNG em `docs/images` e os dois arquivos locais `h -u origin main` e `release candidate"`. Diff inicial guardado em `/tmp/devtools-v1-local.patch`.
- Node 26.13.1. `npm run check` passou com 15 testes unitários e 2 de integração. Cobertura de linhas 99,69% nos módulos medidos.
- Chromium e ChromeDriver 158.0.8127.107. Dentro do ambiente restrito, E2E falhou em `listen EPERM 127.0.0.1:4173`. Após autorização, com sandbox do navegador ativo, o fluxo original passou em 6,8 s. Alteração no harness: retirar o argumento de desativação do sandbox e expor logs do driver.
- JavaScript inicial com imports estáticos e CSS: 79.820 bytes gzip. O diretório dist preexistente continha chunks antigos, então o total daquela pasta não é uma medida da V1.
- Próximo passo: ligar operações compartilhadas e receitas versionadas ao Pipeline Studio.

## Conselho de produto

| Perspectiva | Decisão                                                                                   |
| ----------- | ----------------------------------------------------------------------------------------- |
| Iniciante   | Etapas explícitas, exemplos fictícios e erro associado à etapa.                           |
| Sênior      | IDs estáveis e receita JSON inspecionável.                                                |
| Frontend    | Preservar abas pela identidade do componente React e respeitar foco e movimento reduzido. |
| Backend     | Tipos de operação explícitos e CSV com contrato textual.                                  |
| Engenharia  | Reutilizar funções existentes e manter os módulos sob demanda.                            |
| Performance | Limitar entradas e encerrar workers no cancelamento.                                      |
| Segurança   | Persistir configuração validada, sem payloads, e renderizar saída como texto.             |
| UX          | Transferência explícita e feedback perto da ação.                                         |
| Design      | Grafite, prata e dourado com foco nos editores.                                           |
| SaaS        | Studio local sem conta ou dependência de integração.                                      |
| Qualidade   | Testar recarga, cancelamento, falhas e subdiretório no build real.                        |
| Open source | Manter dependências existentes, documentação bilíngue e CI verificável.                   |

A conveniência de salvar sessões completas cede à privacidade. A flexibilidade de parâmetros livres cede à importação restrita. Comparação limitada preserva responsividade antes de oferecer algoritmos mais caros.

## Ondas 2 a 5 · implementação integrada

- Onda 2: registro de operações, execução em worker, receitas validadas e Pipeline Studio. JSON, Base64, hash e componentes de URL compartilham execução com as telas originais. Os geradores, regex e outros utilitários especializados ainda usam seus módulos dedicados.
- Onda 3: abas transitórias, transferências, Data Studio e comparações em worker. JSON Pointer usa propriedades próprias. CSV trabalha com colunas textuais explícitas.
- Onda 4: 20 ferramentas no registro, busca de módulos, operações e receitas, e controles de privacidade.
- Onda 5: visão geral e navegação para os módulos, identidade grafite/prata/dourado e desenho responsivo reutilizando a base existente.
- Arquivos: `src/studio/`, `src/App.tsx`, `src/preferences.ts`, `src/styles.css`, `src/tools/` e `scripts/build.mjs`.
- Verificação direcionada: TypeScript passou durante a construção dos módulos.
- Próximo passo: validar percurso V2 no Chromium, ampliar cobertura e medir a distribuição.

## Onda 6 · validação e entrega local

- `npm run check` passou com 21 testes unitários e 4 de integração. Cobertura nos módulos medidos: 99,69% de linhas, 91,97% de branches e 93,81% de funções.
- E2E verde no Chromium/ChromeDriver 158 com sandbox, no build servido em `/devtools/`. O percurso cobre validação, transferência, pipeline, resultados intermediários, persistência da receita, ausência de persistência da entrada, nova execução, diff, falha, cancelamento real e limpeza.
- Matriz de 48 capturas dos oito módulos em ambos os temas, mais três capturas de estados preenchidos. O teste cobre overflow nos tamanhos da V1 e nos três tamanhos da V2.
- Auditoria npm online concluiu com zero vulnerabilidades reportadas. Relatórios em `docs/AUDIT.md` e `docs/PERFORMANCE.md`.
- Código de distribuição recomendado: pré-release `2.0.0-beta.1`. Manifest, tags, histórico remoto e publicação mantidos. Sem execução de CI remota nesta entrega.
- Backlog de V3 nos guias bilíngues. Próximo passo de publicação, quando autorizado: rodar CI remota e verificar o destino Pages antes de decidir a release.
