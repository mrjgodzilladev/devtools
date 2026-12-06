# Registro de verificações

Os resultados abaixo retratam as sessões em que foram coletados. Mensagens sobre bloqueios e o parecer de release registram o estado naquele momento.

## Entrega do MVP

O código contém as doze ferramentas e os fluxos de navegação, busca, favoritas, recentes, temas e dois idiomas. Os critérios de release ainda dependem do navegador, da auditoria online e do pipeline remoto. A classificação abaixo separa problemas observados e lacunas de validação.

| Perspectiva                | Evidência e ponto forte                                                                          | Problema, correção e verificação restante                                                                                                                                       |
| -------------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Engenharia de software     | Tipos estritos, registro central e transformações testadas                                       | P3. A área de trabalho concentra os controles das ferramentas. Resultados e páginas informativas foram extraídos. Separar formulários conforme aumentarem.                      |
| Engenharia da computação   | Limites de entrada e saída, chunk de ferramentas e regex fora da thread principal                | P2. Latência sob carga e impacto em dispositivos modestos estão sem medição de navegador.                                                                                       |
| Desenvolvimento full-stack | Build estático com contratos tipados e teste real de mensagens de worker                         | P2. Falta confirmar o artefato no destino, inclusive recarregamento no caminho `/devtools/`.                                                                                    |
| Frontend                   | Labels, controles nativos, foco, estado vazio, mensagens de resultado, redução de movimento      | P1 de validação. A jornada, teclado real, zoom, layouts de 320–1920 px, console e compatibilidade permanecem sem execução.                                                      |
| Design e UI/UX             | Tema com tokens, contraste calculado em oito pares, catálogo e painel coerentes                  | P2. Capturas e inspeção de legibilidade em navegador ausentes. A troca de idioma reinicia o workspace.                                                                          |
| Cibersegurança             | CSP, dados em memória, seleção aleatória por rejeição e validações                               | P1 de validação. Vite 7.1.12 foi removido devido a avisos públicos. A consulta do grafo restante ao npm falhou por DNS. Repetir auditoria e conferir as proteções no navegador. |
| DevOps                     | Instalação limpa por lockfile, workflow com permissões por job, deploy dependente da verificação | P1 de validação. O CI nunca rodou no GitHub. `.git` está vazia e somente leitura nesta sessão.                                                                                  |
| Desenvolvedor usuário      | Atalhos, busca bilíngue, ações de cópia e preferências por IDs                                   | P2. O teste de cópia usa substituição controlada da API. Falta confirmar o comportamento real sob permissões do navegador.                                                      |
| Manutenção open-source     | READMEs, MIT, guias e templates preparados                                                       | P2. Falta publicar e habilitar o canal privado de relatórios.                                                                                                                   |
| Produto                    | Escopo mantido nas doze ferramentas, sem conta ou infraestrutura de execução                     | P2. Endereço público, screenshots e experiência diária ficam sujeitos à validação de release.                                                                                   |

Nenhum P0 observado na revisão local. Os P1 de validação acima impedem considerar a versão pronta.

## Verificação executada

- `npm run check` passou com TypeScript, lint AST, Prettier, 14 testes unitários, build e duas verificações de integração. O lint AST verifica um conjunto de APIs proibidas. ESLint ficou indisponível no cache.
- `npm run test:coverage` mediu 99,69% de linhas, 95,41% de branches e 100% de funções nos módulos de lógica exercitados. Interface e worker de navegador ficam fora desse número.
- Uma instalação limpa em diretório temporário via `npm ci --offline --ignore-scripts` passou. O binário esbuild 0.28.2 executou após a instalação.
- A busca por padrões de credenciais em arquivos do projeto não encontrou correspondências. Essa busca é limitada aos padrões inspecionados.
- `npm run test:e2e` encontrou `EPERM` em 127.0.0.1 antes da jornada. Chromium 158 e Firefox 161 também falharam ao iniciar em headless. Sem screenshots ou medida de console, overflow e carga real.
- `npm audit --audit-level=high` encontrou `EAI_AGAIN` no registry. A revisão manual identificou avisos do Vite, removido do lockfile.
- Correções locais incluíram limite explícito para colagem, preservação de dados numéricos do JSON, limite de peso dos resultados de regex, comparação de componentes civis de datas e proteção contra viés no gerador de senhas.

## Medições

O JavaScript inicial ficou abaixo do objetivo de 150 kB gzip. Os tamanhos abaixo são bytes do build local, comprimidos com gzip nível 9 em Node.js 26.13.1. Nenhuma pontuação Lighthouse foi coletada.

| Artefato                                                 | Gzip aproximado |
| -------------------------------------------------------- | --------------: |
| JavaScript inicial, incluindo imports estáticos          |         75,7 kB |
| CSS inicial                                              |          3,1 kB |
| Workspace e código compartilhado carregados sob demanda  |          8,7 kB |
| Entrada do worker de regex, além de código compartilhado |          0,2 kB |

Cálculo de contraste em tokens sRGB, texto principal sobre fundo de 16,28:1 no claro e 17,67:1 no escuro. Textos secundários sobre superfície de 7,69:1 e 8,17:1. Destaques de 5,09:1 e 9,47:1. Ações primárias de 6,97:1 e 12,59:1. Isso verifica pares selecionados. A avaliação WCAG 2.2 AA do produto permanece pendente.

## Critérios de release pendentes

- Aprovar testes de navegador e smoke de todas as interfaces, com teclado, zoom, foco e leitores de tela.
- Validar privacidade, área de transferência, timeout real e limites sob carga, com auditoria do grafo npm.
- Capturar screenshots e medir Lighthouse, LCP, CLS e INP quando mensurável.
- Confirmar instalação online, pipeline, destino Git, conta autorizada, publicação e URLs válidas.

## Refinamento Developer Workshop

Uma segunda passagem examinou a interface e o diff contra a entrega arquivada. As observações de qualidade visual são avaliações de código e composição. A confirmação com pessoas e navegador está pendente.

| Perspectiva                     | Observação e decisão                                                                                                                                                                             |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Product Designer                | A primeira tela oferece um caminho direto para a tarefa. Busca e filtro têm limpeza explícita quando vazios.                                                                                     |
| Web Designer                    | O símbolo da mesa, os separadores e o âmbar dão unidade à leitura. A composição evita superfícies grandes sem função.                                                                            |
| Engenharia                      | O catálogo saiu do shell para um componente próprio. As operações, o worker e o build foram comparados com o baseline.                                                                           |
| Front-end                       | A bancada empilha em telas menores. Recentes conservam acesso por rolagem. Na revisão, o cabeçalho da paleta foi fixado acima da lista rolável.                                                  |
| Desenvolvedor usuário           | Busca local e paleta atendem a contextos distintos. Verbos como Formatar e Calcular hash esclarecem o que o botão faz. O feedback de cópia ficou no resultado.                                   |
| Usuário iniciante               | Categorias e descrições breves fornecem pistas sem introdução promocional. Validação com usuários ainda necessária.                                                                              |
| Manutenção                      | Tokens por função, famílias locais e nenhum novo pacote. Se as opções de formulário crescerem, vale extrair os controles próprios de cada ferramenta.                                            |
| Segurança                       | CSP, worker, limite de tamanho, processamento e persistência foram preservados. O teste de dependências ficou bloqueado por DNS.                                                                 |
| Direção criativa                | Entre três direções, grafite e papel integram a marca à composição. O símbolo tem função de identificação e navegação.                                                                           |
| Crítica de interfaces genéricas | O terminal ilustrativo, o hero e os cartões repetidos foram removidos. O resultado tem decisões identificáveis de densidade e linguagem. A percepção em uso prolongado depende de inspeção real. |

Contraste calculado em sRGB, claro e escuro respectivamente. Texto principal 13,47:1 e 14,10:1. Secundário 5,35:1 e 6,79:1. Seleção 5,18:1 e 7,46:1. Ação primária 7,72:1 e 9,69:1. Borda de controle 3,88:1 e 3,61:1 para as superfícies testadas. Erros 7,12:1 e 7,71:1. A inspeção integral WCAG, incluindo indicadores, zoom e tecnologias assistivas, segue pendente.

A nova tentativa de E2E encontrou `EPERM` ao abrir a prévia e o Chromium abortou ao iniciar. `npm audit` retornou `EAI_AGAIN`. O roteiro captura catálogo e duas ferramentas em 360 × 800, 390 × 844, 768 × 1024, 1280 × 720 e 1920 × 1080 quando executado em ambiente funcional. A comparação disponível nesta entrega é estrutural. A versão continua sem aprovação para publicação.

## Auditoria de release

**Parecer: NO-GO.** Executada em Node 26.13.1 e npm 12.2.3 com as permissões efetivas da sessão CachyOS.

| Requisito                                   | Resultado            | Evidência                                                                                                                                                                                        | Pendência                                                                                           |
| ------------------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| Instalação, tipos, lint, formatação e build | Passou               | `npm ci` com cache disponível e `npm run check`; `npm run build` executado também isoladamente                                                                                                   | Confirmar CI no remoto                                                                              |
| Lógica das 12 ferramentas                   | Passou               | 15 testes unitários e 2 de integração. Cobertura de 99,69% das linhas, 95,48% das branches e 100% das funções exercitadas                                                                        | Executar a matriz pela interface                                                                    |
| Onboarding e atalhos                        | Parcial              | Revisão das ações por tarefa, busca, filtros, paleta, idioma e estados vazios. O roteiro verifica navegação e preferências                                                                       | Testes com teclado real, cópia nativa e revisão com usuários                                        |
| Aparência, texto e layout                   | Parcial              | Revisão do Developer Workshop, com mensagem de erro trazida para o formulário e alvo de foco restaurado para títulos                                                                             | Inspeção das páginas e 12 ferramentas nos temas e tamanhos solicitados                              |
| E2E, build no navegador e screenshots       | Bloqueado            | `npm run test:e2e` retornou `EPERM` em 127.0.0.1:4173. Chromium abortou e Firefox encerrou com código 139                                                                                        | Executar o roteiro e revisar capturas, console, recarga e cinco viewports                           |
| Segurança e privacidade                     | Parcial              | Testes da CSP e do worker gerado, revisão de limites, armazenamento e renderização como texto. Lockfile com 35 entradas, três de produção, URLs do registry e checksums SHA-512                  | Confirmar no navegador ausência de transmissão, cancelamento, timeout e persistência                |
| Auditoria online                            | Bloqueada            | `npm audit --audit-level=high` retornou `EAI_AGAIN` no endpoint                                                                                                                                  | Rodar novamente com acesso ao registry e tratar achados                                             |
| Performance                                 | Parcial              | JavaScript inicial 75.583 B gzip, CSS 3.401 B e módulos diferidos 8.855 B. Worker de entrada 197 B                                                                                               | Coletar LCP, CLS, carga, interações, tarefas longas e memória. INP de campo exige dados de usuários |
| Acessibilidade                              | Parcial              | Oito pares por tema passaram cálculo de contraste. Texto principal 13,47:1 e 14,10:1. Foco 6,07:1 e 10,04:1 no fundo principal. Revisão de labels, alertas, diálogo, foco e redução de movimento | Scanner de acessibilidade, teclado, zoom, leitor de tela e inspeção de WCAG 2.2 AA                  |
| Preparação open-source                      | Preparada localmente | MIT, READMEs, changelog, guias e proposta de release. Busca por padrões de credenciais sem correspondência nos arquivos do projeto                                                               | Revisar arquivos rastreados e habilitar advisories após criar o remoto                              |
| GitHub Actions e Pages                      | Preparado localmente | Fluxo limita permissões e exige acionamento manual com `publish`, em `main`, após verificação                                                                                                    | Validar workflow remoto, conta, ambiente e URL após autorização                                     |

A revisão de código focou em quatro pontos. Engenharia e segurança conferiram build, worker, limites e dependências. Front-end, design visual e acessibilidade verificaram a hierarquia, o foco visível e a proximidade entre erro e controle. Design de produto e usuários iniciantes e experientes verificaram busca, caminhos de recuperação, atalhos, seleção e saída dos editores. A manutenção open-source revisou a distribuição, os guias e o controle de publicação. As observações de interação aguardam teste de navegador. [Critérios WCAG 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/) · [Configuração do GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Revisão editorial

`npm run check` passou com 15 testes unitários e dois de integração. A tentativa de E2E parou antes do navegador com `EPERM` em `127.0.0.1:4173`. A imagem do catálogo nos READMEs veio de uma captura real do build anterior. Os links relativos e suas âncoras foram conferidos no workspace.

## Revisão de segurança V2

- Renderização de texto, CSP com `connect-src 'none'` e `worker-src 'self'`, ativos relativos e zero dependências novas. O teste de navegador verifica texto literal e recursos do mesmo caminho local.
- Receitas têm tamanho, versão, número de etapas, IDs e parâmetros de enumeração verificados. O armazenamento reconstrói os campos permitidos. A importação não executa. Entradas e resultados ficam fora de URLs, receitas e armazenamento. Downloads existentes usam Blob de texto e revogam a URL temporária.
- JSON Pointer consulta propriedades próprias. Validação estrutural limita profundidade e rejeita duplicatas e números fora do intervalo aceito. A conversão CSV exige tabela textual e rejeita campos com aparência de fórmula ao produzir CSV. A interpretação posterior depende do aplicativo que receber a cópia.
- Diff, pipeline e regex usam workers dedicados e termináveis com prazos e limites. UUID e senhas usam Web Crypto. A UI mantém os avisos sobre decodificação de JWT e armazenamento de senhas com hashes simples.
- Auditoria npm executada contra o registro em 4 de dezembro de 2026, com zero vulnerabilidades reportadas. O workflow mantém Actions fixadas por SHA completo, instalação por lockfile, permissões de leitura na verificação e permissões de Pages no job de deploy. A CI remota e a hospedagem final seguem sem execução nesta entrega.
- Limites da revisão: Chromium local, sem certificação WCAG, Safari ou Firefox, verificação independente dos binários de dependências ou medição de memória em dispositivos reais. Processamento local não protege dados acessíveis por extensões, sistema, clipboard ou arquivos exportados.

Os resultados da geração atual constam na [auditoria V3](AUDIT-V3.md).

O [hotfix V3](HOTFIX-V3.md) documenta a reprodução controlada do timeout de inicialização do Chromium e os limites da comparação entre CachyOS e o Ubuntu da CI.
