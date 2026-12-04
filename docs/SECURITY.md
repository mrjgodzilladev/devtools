# Segurança e privacidade

| Risco                     | Controle implementado                                                                 | Evidência                                                             |
| ------------------------- | ------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| XSS por entrada           | React renderiza conteúdo como texto e o build restringe a origem dos scripts          | Verificação estática e teste de navegador preparado                   |
| Persistência involuntária | Apenas tema, idioma e IDs validados são serializados                                  | Testes de preferências                                                |
| Envio de entradas         | Transformações locais, sem chamadas de rede da aplicação, com `connect-src 'none'`    | Teste do HTML e jornada de navegador preparada                        |
| Bloqueio por regex        | Worker dedicado, 800 ms, cancelamento e limites de entrada e saída                    | Testes de lógica e integração do bundle, jornada de timeout preparada |
| Entradas ambíguas         | Validação explícita, JSON preserva lexemas e JWT é rotulado como saída não verificada | Testes com exemplos válidos e inválidos                               |
| Aleatoriedade enviesada   | Web Crypto e rejeição de amostras fora da divisão exata                               | Revisão de código e testes das restrições                             |
| Dependências e CI         | Lockfile, versões fixas, instalação sem scripts no CI, auditoria e permissões mínimas | Workflow pronto, auditoria online pendente                            |

O build inclui CSP por meta. Ela bloqueia scripts inline, conexões da página e recursos de terceiros. A meta se aplica ao documento, não define a política independente da resposta HTTP do worker e não oferece `frame-ancestors`. O worker compila apenas código local. Em hospedagem com acesso aos headers, use a mesma origem e configure CSP também na resposta dos scripts do worker. GitHub Pages usa a meta do build. HTTPS ou loopback são necessários para operações de contexto seguro como UUID, hash e área de transferência.

A troca de rota desmonta a ferramenta e cancela o worker. Senhas e JWTs ficam em memória até sair da ferramenta ou recarregar. Extensões, sincronização da área de transferência, histórico de downloads e gerenciadores do sistema ficam fora do controle da aplicação. Um JWT decodificado tem conteúdo não autenticado. Hashes simples não são um esquema de armazenagem de senhas.

Para auditorias de dependências e verificações realizadas em cada etapa, consulte o [registro de verificações](AUDIT.md). A escolha do bundler está no [registro de ferramentas](TOOLING.md).
