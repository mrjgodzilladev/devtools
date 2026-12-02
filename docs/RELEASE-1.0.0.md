# Material de publicação da versão 1.0.0

**Estado: NO-GO.** Confira as verificações pendentes na [auditoria](AUDIT.md). Estas notas são um rascunho para uso após aprovação.

**Descrição sugerida**  
A privacy-first browser workbench with 12 everyday developer tools.

**Tópicos sugeridos**  
`developer-tools`, `devtools`, `typescript`, `react`, `esbuild`, `privacy-first`, `open-source`, `github-pages`.

## Notas da primeira release

DevTools reúne 12 utilitários numa bancada web. Formate e valide JSON, trabalhe com Base64 e URLs, gere UUIDs, hashes e senhas, teste expressões regulares, converta cores, datas e caixa de texto, conte texto e inspecione JWTs. Há busca, favoritos, atalhos, temas claro, escuro e do sistema, além de interface em português e inglês.

As ferramentas processam as entradas localmente. Senhas e UUIDs usam as APIs criptográficas do navegador. A inspeção de JWT decodifica o conteúdo e não verifica a assinatura. O projeto é distribuído sob a licença MIT.

## Capturas para divulgação

- Catálogo em 1280 × 720 no tema claro, para apresentar busca e navegação.
- Formatador JSON em 1920 × 1080 no tema escuro, com exemplo sintético e resultado.
- Contador em 390 × 844, para mostrar a bancada empilhada.

O roteiro E2E prepara imagens em `docs/screenshots/` e o CI entrega o artefato `browser-screenshots`. A primeira captura depende de execução em um navegador funcional. Use dados sintéticos e selecione as imagens revisadas antes de adicioná-las ao README.

A publicação do Pages usa o workflow manual documentado no [guia de publicação](PUBLISHING.md).
