# DevTools 2

[Read in English](README.md)

DevTools 2 é um studio local para desenvolvedores com 20 ferramentas, abas de trabalho, pipelines reutilizáveis e comparação de texto e JSON.

![DevTools 2 · Developer Productivity Studio](docs/images/devtools-v2-overview.png)

[Documentação, contratos e verificação da V2](docs/DEVTOOLS-V2.pt-BR.md)

| Para…                                   | Use                                                      |
| --------------------------------------- | -------------------------------------------------------- |
| Trabalhar com JSON ou IDs               | Formatador JSON, gerador de UUID                         |
| Codificar ou decodificar texto          | Base64, codificação de URL                               |
| Gerar hashes ou senhas, ou ler um token | Gerador de hash, gerador de senhas, inspetor de JWT      |
| Trabalhar com texto                     | Testador de regex, contador de texto, conversor de caixa |
| Converter cores ou horários             | Conversor de cores, conversor de timestamp Unix          |

## Como usar

Escolha uma ferramenta no catálogo ou abra a busca com **Ctrl+K** (**⌘K** no Mac). Marque com a estrela as ferramentas que você mais usa. A interface está em português e inglês, com tema claro, escuro ou do sistema.

## Como rodar localmente

Você precisa do Node.js 24 LTS ou 26 e do npm. Na pasta do projeto:

```sh
npm ci
npm run dev
```

Abra [o app local](http://127.0.0.1:5173/devtools/). Depois de editar um arquivo, recarregue a página para ver a mudança.

O app usa React e TypeScript. O esbuild gera os arquivos estáticos. Rode `npm run check` para verificar e testar o código. Para ver o build de produção, rode `npm run build` e depois `npm run preview`.

## O que fica no seu dispositivo

Entradas e resultados ficam na memória do navegador. O DevTools guarda o tema, o idioma os IDs das ferramentas favoritas e recentes e as configurações validadas de receitas e do layout de ferramentas. O app dispensa cadastro e não usa analytics. Ao copiar um resultado ou exportar UUIDs, os dados podem ficar na área de transferência ou no arquivo baixado.

## Como contribuir

Encontrou um bug ou tem uma ideia? Abra uma issue ou envie um pull request. Use dados de exemplo ao relatar um problema. [Guia de contribuição](CONTRIBUTING.md)

[Código e ferramentas](docs/ARCHITECTURE.md) · [Testes](docs/TESTING.md) · [Hospedagem](docs/PUBLISHING.md) · [Segurança](SECURITY.md)

Projeto de MRJGodzilla. [Licença MIT](LICENSE)
