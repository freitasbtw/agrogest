# Otimização interna: 22/10/2026

Base de comparação: commit `698aa64`. Escopo: app novo em `apps/mobile`; legado apenas como referência.

## Revisão e decisões

A varredura de 202 arquivos TypeScript/TSX procurou blocos repetidos, buscas dentro de laços,
reconstruções de históricos, cálculos no estado global, mutações de coleções e efeitos.
A revisão concentrou as mudanças nas projeções consumidas por home, rebanho, estoque e financeiro.

| Área | Mudança | Motivo |
| --- | --- | --- |
| Estado global | Extração de `selectWorkspace` para um módulo puro e testável | Separar leitura/cálculo de comandos, persistência e sincronização |
| Projeções | `useMemo` depende de snapshot, identidade da sessão e dia | Evitar reconstrução das projeções em atualizações transitórias do provedor |
| Lotes | Índice de lançamentos por lote e resumo calculado sob demanda por leitura | Compartilhar o mesmo cálculo entre home, detalhe e relatórios |
| Estoque | Agrupamento dos lançamentos por insumo antes dos replays | Evitar percorrer o histórico inteiro para cada insumo |
| Parcelas | Índice de pagamentos por parcela; contagem por componente da compra | Evitar filtros aninhados, preservando ordem, centavos, estornos e histórico |
| Datas | Uma implementação de `shiftMonth` em `domain/dates.ts` | Remover duplicação; a exportação existente de `treasury.ts` continua disponível |
| Números | Reutilização de `Intl.NumberFormat` por precisão | Evitar instanciar um formatador para cada número renderizado |

Os índices dos lotes pertencem a uma única leitura e não são globais. Alterar dados, perfil,
fazenda ou dia refaz as projeções correspondentes. Nenhum índice pode substituir a validação
de comandos ou permissões. O React Compiler já está habilitado no app; os números abaixo medem
as funções de domínio, não o ganho do `useMemo` no provedor.

DRY foi aplicado às regras de calendário, ao filtro financeiro e ao compartilhamento de cálculos.
KISS foi aplicado com funções puras, mapas locais e manutenção das APIs atuais.
YAGNI orientou a manter o mecanismo atual de estado e persistência, sem novas bibliotecas,
framework de seletores ou abstração genérica para todos os formulários.

Os estados semelhantes de formulários continuam locais, pois validações e fluxos são distintos.
Os adaptadores de mapa nativo/web e os componentes gerados da biblioteca visual continuam
separados. Não houve remoção especulativa de dependências, alteração em Auth/RPCs, esquema,
migrations, fila offline ou regras de aprovação. Nenhuma migration precisa ser aplicada.

## Medição reproduzível

Em `agrogest-app/`:

```sh
npm run benchmark:domain -- 698aa64
```

O comando lê os fontes antigos com Git em um diretório temporário, executa a mesma fixture nas
duas versões e exige igualdade profunda dos resultados antes de medir. Usa 3 aquecimentos e a
mediana de 9 execuções por cenário. A fixture tem 200 lotes, 30 insumos, 460 lançamentos e
200 pagamentos. A comparação de lotes inclui o custo de construir o índice e fazer três leituras
de todos os resumos na mesma leitura dos dados.

Medição final nesta máquina:

| Rotina | Antes | Depois | Redução |
| --- | ---: | ---: | ---: |
| Parcelas e histórico de pagamentos | 6,284 ms | 0,765 ms | 87,8% |
| Custos de consumo do estoque | 1,357 ms | 0,237 ms | 82,5% |
| Posições do estoque | 2,372 ms | 0,225 ms | 90,5% |
| Resumos dos lotes, três leituras | 14,919 ms | 1,238 ms | 91,7% |
| Formatação de mil números | 49,428 ms | 1,321 ms | 97,3% |

Os valores variam por máquina e carga. São medições sintéticas de CPU no Node 24, sem rede,
SQLite, renderização ou aparelho físico. Não representam redução percentual no tempo total do app.

## Evidências de preservação

- `npm run test:database`: **164 testes passaram**, incluindo as 6 novas regressões das projeções,
  índices, cálculos, estornos e formatação. A suíte existente cobre comandos, aprovação,
  isolamento, migrações SQLite, transferências, estoque e financeiro usando bancos locais de teste.
- `npm run typecheck` e `npm run lint` em `apps/mobile`: passaram sem erros ou avisos de lint.
- `npx expo export --platform all --output-dir .expo/qa/optimization-final`: passou para
  **web, Android e iOS**, incluindo bundles Hermes nativos. Exportação feita com
  `EXPO_NO_DOTENV=1` e as duas variáveis públicas do Supabase vazias, para usar somente
  o protótipo local. Isso verifica empacotamento; não gera APK/IPA nem substitui teste em aparelho.
- Comparação temporária com o bloco original de projeções de `698aa64`: resultados iguais em
  **60 combinações** de fazenda, pessoa, modo local/nuvem e dia; também conferidos os callbacks
  de resumo, nome de pasto e sócios.
- Verificação pela AST TypeScript: os trechos JSX e o `StyleSheet` do provedor permanecem iguais,
  normalizando apenas CRLF/LF. Nenhuma tela, componente visual, CSS, tema, rota ou asset foi editado.
- Protótipo web local: cadastro fictício, carga dos dados de exemplo, financeiro, DRE, rebanho,
  troca de fazenda (107 para 30 cabeças) e troca de sócio para funcionário. O financeiro deixa
  de aparecer para o funcionário, enquanto o rebanho continua acessível.
- Captura local da validação: `apps/mobile/.expo/qa/optimization-rebanho.jpg` (artefato ignorado pelo Git).

No desenvolvimento web surgem avisos de propriedades React Native repassadas ao DOM
(`numberOfLines`, `accessibilityRole`, `accessibilityLabel`) por componentes visuais que não
foram alterados. Não ocorreu falha de navegação nesses cenários. Corrigir esses componentes
exigiria uma revisão separada de compatibilidade web da camada visual.

Não houve publicação ou teste de desempenho em Android/iOS físico, nem alteração de dados remotos.

A fronteira de memoização segue a [referência de `useMemo` do React](https://react.dev/reference/react/useMemo):
dependências explícitas e cache usado apenas como otimização, sem depender dele para correção.
