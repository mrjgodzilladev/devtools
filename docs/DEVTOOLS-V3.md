# DevTools 3 · Toolset Consolidation

Workspace estático para desenvolvedores com 20 ferramentas locais, receitas revisáveis, layouts de abas e comparação textual e estrutural.

| Área                                        | Estado                                                                                                                                                                     |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ferramentas V2 e contratos                  | 20 preservadas. Unicode, query string, CSV e separação das alterações revisados.                                                                                           |
| Pipeline e receitas                         | Registro compartilhado, duplicação de etapa, orçamento acumulado, importação e download JSON, execução manual.                                                             |
| Workspace                                   | Seis layouts, nome de até 40 unidades UTF-16 e migração do layout V2. A restauração ordena as ferramentas do layout e mantém as demais abas no final quando há capacidade. |
| Diff Studio                                 | Contagem, anterior/próxima, filtro de tipo e filtro de caminho JSON Pointer.                                                                                               |
| CI                                          | Matriz revisada e decisão por PR documentada. Execução da revisão pendente no GitHub.                                                                                      |
| Ferramentas candidatas e validação ampliada | Backlog V4.                                                                                                                                                                |

A versão sugerida é `3.0.0-beta.1`. A política de importação rejeita propriedades extras que a V2 tolerava e o limite acumulado pode interromper receitas anteriormente aceitas. Receitas v1 exportadas pelo aplicativo e layouts V2 válidos continuam reconhecidos.

Commit sugerido `feat: consolidate DevTools V3 data workflows and CI`.

[Contratos](TOOL-CONTRACTS.md) · [Auditoria](AUDIT-V3.md) · [CI](CI-V3.md) · [Backlog](BACKLOG-V4.md)
