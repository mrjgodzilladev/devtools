# Auditoria local da V3

- **DT-01.** O texto e a definição do identificador não foram encontrados nas buscas de conteúdo e histórico Git disponíveis no workspace. Nenhuma correção foi atribuída ao identificador.
- **Integridade.** Receitas externas rejeitam campos extras, chaves duplicadas decodificadas, versões incompatíveis e opções desconhecidas, inclusive em etapas desativadas. A leitura prévia limita o arquivo a 24.576 bytes e a representação decodificada a 8.192 unidades UTF-16. A importação apenas carrega etapas.
- **Unicode e CSV.** Operações UTF-8 que transformam ou produzem um digest falham diante de substitutos isolados. A exportação CSV rejeita indicadores de fórmula após separadores, caracteres de controle e formatação, incluindo variantes de largura completa. Aplicativos de planilha podem ter regras próprias.
- **Workers.** Pipeline, diff e regex encerram o worker no cancelamento, timeout, conclusão ou desmontagem. As mensagens e os temporizadores são associados à instância ativa. A corrida de cancelamento e reinício tem cobertura no navegador.
- **Limites.** Pipeline continua linear, com 12 etapas, 100.000 unidades por valor e quatro segundos. O limite acumulado de 400.000 unidades restringe a retenção de resultados a quatro saídas máximas, ou mais etapas menores. O trabalhador interrompe o envio na etapa que excede o orçamento.
- **Renderização e rede.** Texto de editor, arquivos e resultados passam pelo escape padrão de React. A página usa CSP e `connect-src 'none'`. Os workers são módulos locais e a política das respostas HTTP deve ser configurada separadamente quando o host permite.
- **Persistência.** Layouts guardam apenas nome, IDs e ordem. O nome é texto fornecido explicitamente e pode ser visto no armazenamento do navegador. A receita guarda IDs, switches e opções enumeradas. O usuário pode limpar dados transitórios e apagar configurações persistidas no Privacy Center. A limpeza libera referências mantidas pelo aplicativo. A coleta de memória e dados em clipboard, extensões, backups e arquivos baixados são externos.
- **Escopo.** O teste de navegador cobre Chromium no loopback e caminho de projeto. Firefox, Safari, leitor de tela e cabeçalhos em um host Pages ativo dependem de validação adicional.
- **Dependências.** O lockfile da candidata passou em `npm audit --audit-level=high` com zero vulnerabilidades reportadas. O escopo cobre as dependências resolvidas e os avisos disponíveis no registro consultado.
- **Acessibilidade.** Axe-core 4.14.1 encontrou um atributo ARIA indevido no pipeline. Após a correção, workspace, pipeline, diff e Privacy Center tiveram zero violações detectadas nas regras selecionadas. Contraste ficou incompleto para revisão manual. A avaliação automatizada não estabelece conformidade com WCAG.

## Hotfix de confiabilidade

- **DT-01** permanece indeterminado. **DT-02** permanece em observação separada. A falha localizada em **DT-09** ocorreu na criação da sessão, antes do carregamento do aplicativo. A causa do atraso no runner segue desconhecida. [Relatório do hotfix](HOTFIX-V3.md)
- A importação de receitas mantém apenas uma leitura de arquivo em andamento. Limpar o workspace ou desmontar o pipeline invalida a leitura pendente e seus efeitos sobre o editor.
- O E2E usa um perfil temporário e dados fictícios. Capturas e logs de falha ficam em diretório ignorado pelo Git. O teste com Chromium em CachyOS complementa a conferência posterior no Ubuntu 24.04 da CI.
