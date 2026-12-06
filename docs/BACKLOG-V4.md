# Backlog V4

| Candidato              | Condição para avançar                                                                                                                                   |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| JSON Schema Validator  | Escolher um dialeto e medir uma implementação interpretada com resolução local, limites de travessia e regex em worker.                                 |
| File Checksum          | Medir SHA-256 e SHA-512 por tamanho e concorrência. Definir limite de leitura integral com Web Crypto e avaliar hash incremental para arquivos maiores. |
| Hex & Binary Converter | Definir representação canônica de bytes, UTF-8 estrito e limites de expansão.                                                                           |
| Cron Inspector         | Definir variante de cinco campos, semântica de dia do mês e semana, fuso e limites de busca. Testar horário de verão.                                   |
| Compatibilidade        | Executar Firefox, Safari e leitor de tela em ambiente adequado, além do teste de publicação posteriormente autorizado.                                  |
| Performance            | Medir CPU, RSS/PSS, heap e memória de workers em navegador por processo, com amostras próximas dos limites.                                             |

A confirmação remota do hotfix V3 e a eventual atualização do compilador seguem a investigação em [HOTFIX-V3.md](HOTFIX-V3.md). A V3 mantém TypeScript 5.9.3.
