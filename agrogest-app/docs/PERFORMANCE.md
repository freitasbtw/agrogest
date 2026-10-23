# Desempenho do domínio

Registro da revisão de 22/10/2026. As medições abaixo são sintéticas, locais e executadas no
Node.js 24.10.0, Windows x64. Elas ajudam a comparar os algoritmos com a mesma entrada;
não medem FPS, inicialização, rede ou tempo de resposta em um aparelho Android/iOS.

## Melhorias desta revisão

- **Rateio de consumo:** `stock.ts` calcula cabeça-dia pelos intervalos entre vendas e
  mortalidades aprovadas. Antes, reconstruía o resumo completo do lote para cada dia do
  período. O rateio também agrupa o histórico por lote uma vez, em vez de procurar cada lote
  no conjunto inteiro repetidamente. Pesagens históricas usam a última ocorrência aprovada.
- **Caixa, DRE e exportação:** `finance.ts` fornece `indexInstallments`, usado por `reports.ts`
  e `export.ts` para consultar a origem de cada baixa. A DRE agrupa também as parcelas por
  renegociação, evitando uma busca completa para cada contrato renegociado.
- **Conciliação de extrato:** `bank-import.ts` agrupa parcelas pela direção e pelo valor em
  aberto antes de calcular as distâncias entre datas. Apenas as parcelas do grupo podem ser
  candidatas para cada linha do extrato.

Os índices pertencem à chamada atual e não guardam dados entre snapshots. Não há alteração
de valores persistidos, plano de compra, custo médio do estoque, centavos distribuídos ou
histórico financeiro.

## Reprodução

Na raiz `agrogest-app`, com Node.js 24.10 ou superior:

```powershell
npm run benchmark:domain -- 62c6127
```

O argumento identifica a versão anterior a esta revisão:
`62c6127b244a2dfd62addcd8c1d8cb0b8905119b`. O script lê seus módulos com `git show` em
um diretório temporário, carrega a versão do checkout e exige igualdade profunda dos
resultados de cada cenário antes de medir. Não troca a branch nem modifica dados do app.
São três aquecimentos e nove amostras por função; a tabela usa a mediana.

Sem argumento, o benchmark continua usando `698aa64`, preservando a comparação da revisão
anterior descrita em [OTIMIZACAO_INTERNA.md](OTIMIZACAO_INTERNA.md). Os números daquela
comparação não devem ser atribuídos integralmente às mudanças desta revisão.

| Cenário alterado nesta revisão | Entrada | Antes | Depois | Redução |
| --- | --- | ---: | ---: | ---: |
| Rateio de consumo por peso em 92 dias | 200 lotes, 860 lançamentos | 634,835 ms | 0,984 ms | 99,8% |
| Linhas do fluxo de caixa | 2.000 baixas, 4.000 parcelas | 27,006 ms | 3,292 ms | 87,8% |
| Pacote para o contador | 2.000 baixas, 4.000 parcelas | 276,896 ms | 29,252 ms | 89,4% |
| Sugestões para extrato bancário | 1.000 linhas, 4.000 parcelas | 66,182 ms | 4,988 ms | 92,5% |

A massa do rateio contém uma mortalidade e uma venda por lote, além de pesagens e despesas.
O extrato usa valores variados para avaliar a seleção por valor; quando muitas parcelas têm
o mesmo valor e direção, o grupo de candidatas cresce e o ganho tende a ser menor.
As demais linhas da saída medem funções que já estavam otimizadas no baseline, ou o uso
de APIs existentes. Oscilações nelas não comprovam ganho ou regressão desta revisão.

## Regras verificadas

O rateio é comparado à reconstrução cronológica independente de `summarizeLot` em várias
datas, incluindo compra tardia, venda, mortalidade, transferência, lançamento futuro,
pendência, conflito e empate de data/hora entre pesagens. Casos explícitos cobrem os dois
extremos inclusivos do período, ano bissexto, intervalo invertido e saída no dia da transferência.

Os testes financeiros verificam índice de parcela, primeira referência em caso de duplicata,
filtro por fazenda, parcela ausente, extras da baixa, referência na exportação, direção do
extrato, valor exato, limite de dez dias, ordem estável de empates e situação do comprovante.
As entradas são comparadas antes/depois para detectar mutação.

Validação focada: **52 testes passaram** com o comando abaixo:

```powershell
node --import ./tests/resolve-ts.mjs --test tests/finance.test.mjs tests/finance-management.test.mjs tests/stock.test.mjs tests/lot-transfer.test.mjs tests/workspace.test.mjs
```

Para a validação completa do projeto, use também os comandos de lint, typecheck, suíte geral
e exportação web documentados no README. A revisão geral e a evidência de interface estão em
[REVISAO_PROJETO.md](REVISAO_PROJETO.md).

## Limites e próximos sinais

Esta revisão tratou os pontos de varredura repetida em estoque, rateio, caixa, DRE,
conciliação e exportação. Não é uma prova de ausência de gargalos em todos os módulos,
nem um perfil de memória ou de execução do Hermes. Não se removeu função de domínio
apenas por não aparecer no benchmark: validações e fluxos ocasionais continuam necessários.

Antes de ampliar caches ou mudar a estratégia de carregamento, medir em um aparelho com
um histórico representativo: abrir Rebanho e Financeiro, editar o período de consumo,
importar um extrato e gerar a exportação. Registrar tamanho da base e duração observada
permite distinguir custo de cálculo, renderização e sincronização.
