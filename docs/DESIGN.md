# Developer Workshop

O DevTools abre no catálogo. A bancada digital usa superfícies de papel e grafite, destaque âmbar e uma marca desenhada a partir da vista frontal de uma mesa. O índice agrupa ferramentas por tarefa. Dentro de cada ferramenta, entrada e resultado dividem uma única superfície, com proporções adaptadas a editores, configurações e contagem.

## Auditoria inicial e comparação

A auditoria partiu do JSX, CSS, documentação e cenários WebDriver do MVP. Desktop, tablet e celular foram comparados pelos breakpoints e pela ordem dos elementos no código. A captura comparativa depende de navegador e prévia funcional.

| Decisão       | Antes                                                                           | Agora                                                                                                 |
| ------------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Primeira tela | Título promocional, terminal ilustrativo e catálogo abaixo                      | Busca, filtros e ferramentas imediatamente disponíveis                                                |
| Catálogo      | Grade única de cartões com áreas de ícone coloridas                             | Seções por categoria e linhas com separadores, descrição e estrela                                    |
| Navegação     | Início e catálogo concorriam na lateral. Links de projeto ocupavam o topo móvel | Catálogo e favoritas na navegação principal. Recentes em faixa no celular. Links de projeto no rodapé |
| Ferramentas   | Dois cartões simétricos em todas as páginas                                     | Estação de edição, controle compacto ou painel de contagem conforme a tarefa                          |
| Ações         | Botão genérico para executar e mensagem de cópia afastada da origem             | Verbos da operação e retorno de cópia junto ao resultado                                              |
| Marca         | Símbolo genérico de terminal e verde menta                                      | Silhueta de bancada, âmbar e neutros quentes                                                          |

## Três direções avaliadas

1. **Oficina de grafite e papel**. Quente, tipografia sóbria, linhas finas e superfícies foscas. Escolhida pela possibilidade de usar a própria organização da interface como identidade.
2. **Instrumento de laboratório**. Fundo frio, controle monoespaçado e alta densidade. Adequado a inspeções rápidas, com maior esforço de leitura para quem chega pela primeira vez.
3. **Caderno técnico**. Marfim, verde escuro e hierarquia editorial. Favorável à documentação, com menos espaço para as operações recorrentes.

Linear e Vercel ajudaram a avaliar hierarquia e separadores. Raycast orientou o acesso por teclado. Obsidian e DevToys foram referências para superfície de trabalho e navegação persistente. A página pública de IT Tools forneceu contexto de diretório de utilitários, com conteúdo limitado na extração. Greptile serviu de referência de concisão. React Bits e Uiverse ajudaram a avaliar o custo e o propósito de microinterações. Os componentes e o símbolo são do DevTools. [Linear](https://linear.app/) · [Vercel](https://vercel.com/) · [Raycast](https://www.raycast.com/) · [Obsidian](https://obsidian.md/) · [DevToys](https://devtoys.app/) · [IT Tools](https://it-tools.tech/) · [Greptile](https://www.greptile.com/) · [React Bits](https://reactbits.dev/) · [Uiverse](https://uiverse.io/)

## Tokens

| Token                  | Claro                | Escuro               | Uso                                |
| ---------------------- | -------------------- | -------------------- | ---------------------------------- |
| `canvas`               | `#F5F3ED`            | `#1C1C1B`            | Página e fundo dos editores        |
| `rail`                 | `#EBE8DF`            | `#171716`            | Navegação                          |
| `panel`                | `#FFFDF8`            | `#242422`            | Superfície de trabalho             |
| `inset`                | `#F0EDE5`            | `#2B2A27`            | Cabeçalhos e hover neutro          |
| `line`                 | `#D8D1C4`            | `#3D3B35`            | Separadores                        |
| `control`              | `#81796B`            | `#81796B`            | Contornos de controles e scrollbar |
| `ink`                  | `#292720`            | `#EEE9DF`            | Texto principal                    |
| `muted`                | `#625D51`            | `#B4AA9B`            | Contexto e metadados               |
| `accent`, `focus`      | `#825021`            | `#EFBE83`            | Links, seleção e contorno de foco  |
| `tint`                 | `#EEE0CA`            | `#3C3125`            | Seleção e marcação de navegação    |
| `action`, `action-ink` | `#73451C`, `#FFF9EF` | `#EFBE83`, `#281D14` | Botão principal e texto            |
| `danger`               | `#A12C24`            | `#FF9C91`            | Erro                               |

O tema Sistema segue a preferência do dispositivo. A pilha sans do sistema atende à interface. A pilha mono local atende ao código, atalhos e rótulos de categoria. Geist, Inter e Plex foram consideradas para interface. JetBrains Mono e Plex Mono foram consideradas para código. A opção local evita baixar arquivos e mantém métricas familiares a quem usa a plataforma. As transições de 150 ms acompanham foco, tema, hover e abertura da paleta. A redução de movimento também elimina o deslocamento ao pressionar botões.
