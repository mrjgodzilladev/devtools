# DevTools

[Read in English](README.md)

Uma bancada local para formatar JSON, testar expressões regulares, inspecionar JWTs e resolver tarefas comuns de desenvolvimento. Entradas e resultados ficam na memória do navegador. O DevTools dispensa cadastro, APIs externas, anúncios e rastreadores.

| Área        | Ferramentas                                                         |
| ----------- | ------------------------------------------------------------------- |
| Dados       | Formatador JSON, gerador de UUID                                    |
| Codificação | Base64, codificador e decodificador de componentes de URL           |
| Segurança   | Gerador de hash SHA-256/384/512, gerador de senhas, inspetor de JWT |
| Texto       | Testador de regex, contador de texto, conversor de caixa            |
| Web         | Conversor de cores, conversor de timestamp Unix                     |

O catálogo oferece busca instantânea, filtros por categoria, favoritas e ferramentas recentes. **Ctrl+K** ou **⌘+K** abre a paleta. Use ↑ e ↓ para navegar, Enter para abrir e Esc para fechar. A interface está disponível em português brasileiro e inglês, com temas claro, escuro e automático.

A bancada abre no índice de ferramentas, organizado por categoria. Editores compartilham uma superfície de entrada e saída. Geradores dão mais espaço aos resultados. Veja as [decisões de design](docs/DESIGN.md) e a [auditoria](docs/AUDIT.md).

## Instalação e uso

Instale Node.js 24 LTS ou Node.js 26 e npm. Na pasta do projeto, execute:

```sh
npm ci
npm run dev
```

Acesse http://127.0.0.1:5173/devtools/. Alterações no código recompilam o build. Atualize a página para visualizá-las.

| Comando                    | Finalidade                                                            |
| -------------------------- | --------------------------------------------------------------------- |
| `npm run dev`              | Recompilar e servir localmente                                        |
| `npm run build`            | Verificar tipos e gerar `dist/`                                       |
| `npm run preview`          | Servir `dist/` em http://127.0.0.1:4173/devtools/                     |
| `npm run typecheck`        | Verificar TypeScript estrito                                          |
| `npm run lint`             | Identificar APIs proibidas no código da aplicação                     |
| `npm run format:check`     | Verificar formatação com Prettier                                     |
| `npm test`                 | Testar a lógica das ferramentas e as preferências                     |
| `npm run test:coverage`    | Medir cobertura da lógica TypeScript exercitada                       |
| `npm run test:integration` | Verificar HTML e worker gerados após o build                          |
| `npm run test:e2e`         | Testar o build em Chromium com ChromeDriver                           |
| `npm run check`            | Executar verificações estáticas, testes unitários, build e integração |

## Arquitetura e privacidade

React e TypeScript estrito compõem a interface. O esbuild produz arquivos estáticos e um worker separado de expressões regulares. A navegação usa fragmentos de URL compatíveis com subdiretórios. O app armazena tema, idioma e identificadores de ferramentas. A área de trabalho permanece em memória e é limpa ao sair de uma ferramenta ou trocar de idioma. A cópia e a exportação de UUIDs são ações explícitas.

- [Arquitetura e como adicionar ferramentas](docs/ARCHITECTURE.md)
- [Testes e capturas](docs/TESTING.md)
- [Modelo de segurança](docs/SECURITY.md)
- [Publicação e hospedagem](docs/PUBLISHING.md)
- [Contribuição](CONTRIBUTING.md)
- [Roadmap](docs/ROADMAP.md)

O endereço planejado para a demonstração é `https://mrjgodzilladev.github.io/devtools/`. As capturas reais serão geradas quando a jornada de navegador passar no CI. Veja as condições de release no [relatório de auditoria](docs/AUDIT.md).

Projeto de MRJGodzilla sob a [licença MIT](LICENSE).
