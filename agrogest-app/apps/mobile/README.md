# AgroGest: aplicativo mobile

Protótipo local do novo AgroGest em **React Native + Expo (SDK 57) + TypeScript + SQLite**, seguindo
`agrogest-app/docs/`. Sem configuração, roda como protótipo local. Com as variáveis do Supabase,
usa autenticação, comandos e sincronização reais; a IA fiscal ainda não está integrada.

## Integração Supabase

Copie `.env.example` para `.env.local`, configure a URL e a chave publicável do **projeto novo** e reinicie
o Expo. Antes disso, aplique a migração do backend e configure os retornos de confirmação/recuperação.
O procedimento, as permissões, os testes e as limitações estão em [`../../docs/SUPABASE.md`](../../docs/SUPABASE.md).

No modo conectado, cada conta usa um SQLite próprio. Fazendas, lotes, convites, pesagens, despesas,
mortalidade, vendas e aprovações são enviados por uma fila persistente. Os dados pendentes são provisórios;
o servidor valida os efeitos. Convites aparecem em **Pessoas** da conta com o e-mail informado.
Simulação de pessoas, dados de exemplo e IA fictícia ficam restritos ao modo local.

Código implementado não significa provisionamento concluído: confira a aplicação da migração,
os advisors e os testes autenticados no projeto novo antes de usar dados reais.

## Rodar

```bash
cd agrogest-app/apps/mobile
npm ci
npm start
```

- **No celular (recomendado):** instale o app **Expo Go** (Play Store ou App Store), deixe o celular na mesma
  rede Wi-Fi do computador e leia o QR code do terminal (Android: pelo Expo Go; iPhone: pela câmera).
  Se a rede bloquear, use `npx expo start --tunnel`.
- **No navegador:** tecle `w` no terminal (ou `npm run web`). Bom para olhar as telas rápido; não é a
  experiência nativa.

Na primeira execução no Windows, permita o Node.js no firewall para redes privadas, senão o celular não conecta.

## O que dá para testar no protótipo local

- **Conta local:** boas-vindas, *Criar conta* e *Entrar*. No protótipo, a conta fica só no aparelho,
  qualquer senha entra e um e-mail novo em *Entrar* cria a conta na hora. Senha não é guardada.
- **Começo vazio:** depois de entrar, não há dados fictícios. O Início pede a primeira fazenda e depois mostra
  *Primeiros passos* (fazenda → primeiro lote; convite opcional). A pesagem inicial já faz parte do lote.
- **Fazendas, lotes e pessoas:** criar e editar fazenda, cadastrar lote (entrada de animais) e convidar sócio ou
  funcionário em *Mais › Fazenda › Pessoas*. O convite fica pendente; no protótipo dá para *simular o aceite*.
- **Sozinho, tudo entra direto:** sem outra pessoa habilitada a aprovar na operação, o envio vira *Registrar* e o
  lançamento já conta nos números (aparece como "Registrado"). Com um sócio ou funcionário aceito, volta a regra
  de segunda aprovação (veja a observação abaixo).
- **Dados de exemplo:** *Mais › Preferências › Carregar dados de exemplo* (ou o atalho no Início vazio) acrescenta duas fazendas
  fictícias, com você como sócio, ao lado do que já foi cadastrado. *Remover dados de exemplo* tira só elas.
- **Registrar (+):** o botão central do menu abre uma folha de baixo com pesagem (medida × estimada), consumo de insumo, compra para o estoque, despesa em 5 passos com parcelas e rateio (por cabeça, peso ou
  manual), mortalidade, venda por arroba de carcaça e **importação de nota fiscal com IA simulada**.
- **Navegação em hubs:** menu inferior *Início · Rebanho · (+) · Financeiro · Mais* para sócios e
  *Início · Rebanho · (+) · Atividade · Mais* para quem não tem acesso financeiro. *Rebanho* tem as abas Lotes,
  Pastos e Mapa; *Atividade* tem **Tudo** (Equipe: quem fez o quê; Registros: tudo o que foi lançado, por mês),
  **Para você** (o que pede ação: aprovar, conflitos, recusados, rascunhos, fila sem internet, contas vencidas ou a
  vencer em 3 dias, baixas em conflito, estoque baixo e compras sem pagamento) e **Convites** (recebidos e enviados
  aguardando aceite). O sino do topo, em todas as telas do menu, abre a Atividade em *Para você*. *Mais* tem só
  Fazenda, Preferências, Sincronização e Sair. Endereços antigos (`/pendencias`, `/historico`, `/notificacoes`, `/pastos`, `/fazendas`,
  `/financeiro/fluxo`, `/financeiro/orcamento`) redirecionam. Detalhes em `docs/EXPERIENCIA_USUARIO.md`, seção 3.
- **Ferramentas do protótipo** (em *Mais › Preferências*): internet ligada/desligada, *Ver como outra pessoa* para testar
  aprovações, marca V1/V2 com prévia da abertura e *Apagar tudo deste aparelho*.
- **Modos Essencial, Gerencial e Analítico** e tema claro/escuro em *Mais › Preferências*.

> **Exceção de produto registrada nos requisitos:** o RF-16 de `docs/REQUISITOS_PRODUTO.md` originalmente pede segunda aprovação sempre, "mesmo no
> caso de um único usuário". O protótipo, por pedido do produto, efetiva direto quando não existe ninguém que possa
> aprovar (`requiresApproval` em `src/domain/approval.ts`). A validação de saldo continua valendo.

## Estoque de insumos e financeiro (issues #45 e #46)

**Estoque.** Em *Mais › Fazenda › Estoque de insumos*, o sócio cadastra o insumo (sal, sal mineral, proteinado, ração,
medicamento) com a unidade em que o saldo é controlado (ex.: saco) e as conversões da compra (ex.: 1 t = 40 sacos).
A compra é uma *Despesa* com destino **Compra para o estoque**: os itens entram no estoque da fazenda e as parcelas
viram contas a pagar, mas **nenhum custo vai para os lotes**. No dia a dia, *Registrar › Consumo de insumo* (qualquer
pessoa da operação, inclusive funcionário) baixa o estoque e leva o custo aos lotes, rateado pela composição na data
do consumo ou pela cabeça-dia de um período (ex.: 5 sacos na semana). Ajuste de inventário (contagem, perda) exige
outro sócio; transferência entre fazendas da mesma operação sai pelo custo médio e chega quando aprovada. A tela de
estoque mostra saldo, duração prevista pelo consumo dos últimos 30 dias e alerta de estoque mínimo (também em
*Atividade › Para você*). Funcionário vê quantidades, nunca valores.

**Financeiro (só sócios).** Na aba *Financeiro*: contas a pagar e a receber das fazendas do contexto, com
situação (em aberto, vence hoje, vencida, paga em parte, paga), filtros por período, fornecedor e categoria, e
seleção de várias parcelas para uma baixa só. A baixa registra conta, data, forma, juros, multa, desconto e o
número do comprovante; o estorno pede motivo e não apaga nada. Contas financeiras com saldo inicial e extrato,
plano de contas (padrão + categorias da operação, com natureza) e fornecedores e clientes (em *Cadastros*, com sócios e
recorrentes), sugeridos ao digitar o
nome na despesa e na venda. A venda ganhou o recebimento à vista ou a prazo. Parcelas vencidas e as que vencem em
até 3 dias aparecem em *Atividade › Para você* e no início Gerencial; o aparelho agenda avisos locais 3 dias antes e no dia
(`expo-notifications`; na web não há aviso, e push remoto fica para depois).

**Compra do lote no financeiro.** Ao cadastrar um lote com valor de compra, o próximo passo é *Pagamento da
compra*: para os animais, a comissão e o frete (cada um pode ir para uma pessoa diferente), informar se já foi pago
(com a conta e a data, vira baixa), à vista numa data ou parcelado. As parcelas viram contas a pagar na categoria
*Compra de animais* (natureza investimento). A compra **não entra nos custos do mês**: o valor já está no custo do lote
e vira custo do resultado quando os animais são vendidos; no caixa, sai em cada pagamento. **Lotes antigos não viram
conta sozinhos** (senão apareceriam como vencidos): a tela do lote mostra *Informar como a compra foi paga*. Depois
de uma parcela paga, valores e parcelas da compra ficam travados (estorne a baixa para mudar); mudar o valor sem
pagamentos descarta o plano, que é informado de novo. Transferência entre fazendas não gera conta.

Como funciona por dentro:

- **Contas a pagar e a receber não são copiadas**: são as parcelas dos lançamentos aprovados (despesa, nota
  revisada, venda), com ID `lançamento:índice` (`obligations` em `src/domain/finance.ts`). Despesas antigas com
  parcelas já aparecem em aberto, sem migração de dados. Lançamento pendente ainda não é conta.
- **Saldo e custo do estoque também são derivados**: `stockLedger` (`src/domain/stock.ts`) reconstrói cada
  insumo por fazenda em ordem de ocorrência, igual a `private.stock_replay` no servidor. O custo do consumo
  (`derivedCents`/`derivedAllocations`) é calculado a cada leitura por `costEntries` e nunca é gravado.
- **Resultado ≠ caixa**: a baixa muda o saldo da conta, nunca o custo; a compra para o estoque não entra nos custos
  do mês nem dos lotes; o consumo entra. Aluguel simbólico continua fora do caixa.

**Padrões adotados enquanto as questões abertas não são decididas** (cada um isolado para trocar fácil):

| Padrão | Onde trocar |
| --- | --- |
| Custo médio ponderado por insumo e fazenda | `outflowValue` em `src/domain/stock.ts` e `private.stock_replay` |
| Estoque controlado por fazenda (não por depósito) | chave `farmId` de `stockLedger` |
| Perda de estoque fora do custo dos lotes | `LOSS_TO_LOTS` em `src/domain/stock.ts` |
| Baixa por quem pagou, sem segunda aprovação, só sobre conta aprovada | `paymentConflict` e `register_payment` |
| Aviso 3 dias antes e no dia, às 8 h, para todos os sócios | `ALERT_DAYS` e `ALERT_HOUR` em `src/domain/finance.ts` |
| Contas financeiras pertencem à operação | `FinancialAccount.operationId` |
| Comprovante como texto (nº de autenticação/ID do Pix) | o envio de arquivos ainda não existe |

**Gestão financeira (fases 2 e 3).** No Financeiro, além das contas a pagar e a receber:

- **Movimentar:** transferência entre contas, aporte, retirada e distribuição de lucro de sócio, liberação de
  financiamento e adiantamento de cliente. Mudam saldos, nunca o resultado.
- **Cartão de crédito:** conta do tipo cartão, com dia de fechamento e vencimento. Pagar com o cartão põe a compra na
  fatura; a fatura aparece em A pagar e nos avisos e se paga com uma transferência para o cartão.
- **Baixa por um sócio:** "Um sócio pagou" registra a despesa paga com dinheiro próprio como reembolso a pagar a ele
  ou como aporte. No recebimento, "Compensar adiantamento" quita a venda com o adiantamento do frigorífico.
- **Renegociar ou cancelar** uma ou várias parcelas (mudar vencimento ou valor, dividir, agrupar), com motivo,
  histórico e desfazer.
- **Sócios:** conta corrente de cada sócio (aportes, retiradas, distribuições, reembolsos) e sugestão de distribuição
  do resultado pela participação.
- **Financiamentos:** contrato com cronograma sugerido (SAC com carência), liberação e parcelas a pagar.
- **Despesas recorrentes:** previstas todo mês no fluxo e nos avisos; lançar o mês preenche a despesa.
- **Outra receita** (couro, arrendamento, serviços), em Registrar: vira conta a receber, aprovada por outro sócio.
- **Relatórios** (uma tela com as abas Fluxo, Orçamento e Resultados): **fluxo de caixa** realizado e projetado por dia,
  semana ou mês, com alerta de saldo negativo; **resultados** com DRE
  gerencial (competência) e a ponte do resultado para o caixa, contas por idade e gastos por categoria, fornecedor e
  centro de custo comparados ao período anterior; **orçamento** por categoria e mês; **exportação** em PDF, CSV e o
  pacote do contador (planilha do Excel com uma aba por relatório).
- **Conciliação bancária** por extrato OFX ou CSV (sugere a parcela de mesmo valor e vencimento próximo; o ID da linha
  vira o comprovante e não duplica) e **importação da planilha** atual (parcelas em aberto como saldo de abertura e
  saldos iniciais das contas), com modelo para baixar.
- **Avisos:** a antecedência (no dia, 1, 3, 5, 7 ou 15 dias) e o lembrete diário das vencidas ficam em Preferências.
- No modo **Analítico**, custo por arroba produzida e por cabeça/mês com os custos reais apropriados aos lotes.

Mais padrões provisórios, isolados para trocar fácil:

| Padrão | Onde trocar |
| --- | --- |
| Movimentação e baixa registradas por quem fez, sem segunda aprovação (auditáveis e estornáveis) | `register_movement`/`register_payment` e `movementErrors` |
| DRE com custo de aquisição dos vendidos pela média de compra por cabeça; custos de produção no mês da despesa | `buildDre` em `src/domain/reports.ts` |
| Distribuição sugerida pela participação de Pessoas (sem participação, partes iguais) | `distributeByShare` em `src/domain/treasury.ts` |
| Cronograma de financiamento sugerido em SAC | `sacSchedule` em `src/domain/treasury.ts` |
| Saldo projetado: vencidas contam hoje | `projectedFlow` em `src/domain/reports.ts` |

Ainda não: anexar o arquivo do comprovante (o número segue como texto), push pelo servidor (os avisos são locais),
cargo de leitura para contador e o fechamento mensal (questões em aberto). Hoje cada fazenda criada pelo app tem a
própria operação, então a transferência de estoque entre fazendas só aparece quando uma operação tiver mais de uma
fazenda.

## Visual

- **Base neutra:** branco no tema claro, carvão com superfícies verdes suaves no escuro. O verde e o laranja da marca são só realce.
- **Marca:** `assets/branding/` tem o logo, a vaca e o nome em versão clara e escura, derivados do logo
  horizontal do legado por `scripts/brand.py` (que também gera ícone e splash). Se a arte oficial mudar,
  vale ter uma versão vetorial.
- **Marca V2:** `assets/branding/v2/` e `assets/images/v2/` contêm os 13 assets finalizados por
  `scripts/brand_v2.py`. A preferência padrão é V2. O seletor muda as imagens dentro do aplicativo;
  o ícone instalado e o splash nativo são definidos no build (`app.json`, atualmente V2).
- **Splash:** o nativo mostra só a vaca; `src/components/splash.tsx` completa com o nome e uma linha de
  carregamento. No Expo Go aparece o ícone do app no lugar do splash nativo.
- **Animações:** Lottie locais em `assets/animations/` e Reanimated nas entradas de tela e nos toques.
  *Mais › Preferências › Reduzir animações* e a configuração do sistema desligam tudo.
- **Cenas Lottie:** o próprio app em miniatura (cartões, chips, barras e números), no lugar de ilustração:
  fazenda, rebanho, venda, despesa, pesagem, nota fiscal, equipe e mortalidade (4:3), mais sucesso,
  aguardando envio e leitura da nota (quadradas). Ícones do Lucide e números com os contornos da Inter,
  cores dos tokens de `src/theme.ts` nos dois temas. Cada cena toca uma vez, de 1,5 a 2,5 s a 60 fps, com
  entradas escalonadas; só aguardando envio e leitura da nota repetem. Miniaturas e movimento reduzido usam o
  quadro final em SVG (`assets/animations/posters/`), sem montar o player. As cenas pausam fora da tela ou com o
  app em segundo plano. Cada JSON fica abaixo de 15 KB, sem fotos, GIFs ou fontes.
  Gere de novo com `node scripts/scenes.mjs` (sem dependências): o script também confere o tamanho e o contraste
  das cores nos temas claro e escuro. Veja todas em *Mais › Preferências › Ferramentas do protótipo › Ver animações*.
  Na web, o player existente usa WebAssembly; se ele não carregar, a cena usa o SVG local como alternativa.

## O que é simulado no protótipo local

- **Sincronização:** `src/domain/workflow.ts` faz o papel do servidor (recebe, valida saldo, aplica decisões).
- **Leitura de nota por IA:** `src/services/nf-extraction.ts` devolve uma nota fictícia. No produto, a extração
  roda no backend (OpenRouter), nunca com chave no app.
- **Login:** fictício no modo local (`signUp`/`signIn` em `src/state/app-state.tsx`); no modo conectado,
  `src/state/auth-state.tsx` já usa Supabase Auth, confirmação de e-mail e recuperação PKCE.
- **Convites:** ficam pendentes; o aceite é simulado na tela do convite.
- **Dados de exemplo:** fictícios, em `src/db/seed.ts`, carregados só quando você pede.

## Decisões de UX

- **Primeiros passos:** criar fazenda e cadastrar o primeiro lote concluem a orientação inicial. Uma nova pesagem não é exigida: o lote já guarda seu peso de entrada. O convite de pessoas é opcional.
- **Documentos da compra:** o cadastro aceita várias GTAs e várias notas fiscais, todas opcionais, como números em texto; o resumo do lote mostra o que foi informado. Lotes antigos continuam funcionando sem documentos.
- **Edição do lote:** sócios corrigem os dados de raiz do lote (código, categoria, entrada, cabeças, pasto, origem, custos e documentos) pelo lápis no topo do lote ou em *Dados da compra*. A fazenda não muda; cabeças não ficam abaixo das já vendidas/mortas e a entrada não passa do primeiro lançamento.
- **Categorias do lote:** grade com machos em cima e fêmeas embaixo; o desenho (boi ou vaca do Fluent Emoji Flat, Microsoft, licença MIT) cresce de bezerro a adulto. O mesmo ícone aparece na lista de lotes e no topo do lote.
- **Tela do lote:** cabeçalho com cabeças, peso médio e ganho diário; abas só aparecem quando têm conteúdo (Peso após a primeira pesagem, Vendas após a primeira venda). Sem pesagem, o resumo não mostra GMD; sem venda, mostra o investimento em vez do resultado.
- **Início por visão:** o *Registrar (+)* concentra os lançamentos (sem atalhos duplicados na home). *Essencial*: precisa de você, rebanho hoje (cabeças, peso e ganho médios), mapa, lotes com aviso de pesagem atrasada (30+ dias) e recentes, sem dinheiro. *Gerencial*: resultado real (ou o investido, antes da primeira venda), rebanho, o mês (vendas e custos, com o mês anterior), custos por mês e mapa. *Analítico*: indicadores (GMD, peso, custo/cabeça, resultado, preço médio da @), comparação de lotes em barras e rateios recentes, sem tabela com rolagem lateral.
- **Mapa da fazenda:** em *Rebanho › Mapa*, *Mais › Fazenda* (toque na fazenda) ou no card da home. Satélite World Imagery da Esri no Leaflet (MIT), dentro de um WebView no celular e de um iframe na web. O sócio toca nos cantos da fazenda, fecha no primeiro ponto e vê hectares e perímetro; pontos arrastáveis, desfazer e limpar; área que se cruza é recusada. Qualquer pessoa da operação posiciona os lotes, que viram pinos de boi/vaca com o resumo do lote. A barra de busca no topo acha município, distrito ou lugar (dados do OpenStreetMap pelo Photon, com o Nominatim de reserva; só ao confirmar, no máximo uma busca por segundo; no Android o app se identifica, senão o Nominatim responde 403) e também aceita coordenadas como `-19,86 -47,44`; o mapa enquadra o lugar e deixa um marcador laranja. *Minha localização* usa o GPS só quando tocado; sem área, o mapa começa na cidade da fazenda (busca no OpenStreetMap/Nominatim). O satélite precisa de internet; área e pinos ficam salvos offline. Para produção, criar uma chave grátis do ArcGIS Location Platform em `EXPO_PUBLIC_ARCGIS_API_KEY`.
- **Uma ação principal por tela** e textos de botão que dizem o resultado ("Criar fazenda", "Registrar").
- **Estados vazios que ensinam e levam ao próximo passo** (Nielsen Norman Group), com a opção de explorar com dados
  de exemplo, em vez de tutorial em carrossel, que não melhora o desempenho e torna a tarefa mais difícil de perceber.
- **Listas em vez de cartões** para o que se compara ou percorre (lotes, lançamentos); cartões só para conteúdo livre.
- **Para você como caixa de entrada:** cada grupo só aparece quando tem itens; o que já foi resolvido fica em *Tudo › Registros*.
- **Conexão só quando importa:** online é o normal e não aparece; sem internet é neutro (não é erro) e diz que dá
  para continuar trabalhando.
- **Uso no campo:** contraste alto nos textos secundários, alvos de toque de 40 a 52 pt e textos de apoio de 14 pt.
- **Formulários:** rótulo sempre visível, "(opcional)" no rótulo, validação ao sair do campo, senha com botão de
  mostrar em vez de digitar duas vezes, teclado certo para e-mail e números.
- **Teclado:** `react-native-keyboard-controller` mantém o campo em foco acima do teclado e do rodapé,
  acompanha mudanças em campos de várias linhas e permite fechar o teclado por botão ou ao rolar.
  O módulo está incluído no Expo Go do SDK 57; builds próprios anteriores precisam ser recompilados.
- **Datas:** `@react-native-community/datetimepicker` abre o calendário do Android e o seletor em português
  no iOS, com confirmação e cancelamento. Na web, usa o calendário do navegador. Hoje/Ontem continuam
  disponíveis; datas são armazenadas como `aaaa-mm-dd` local, sem conversão para UTC.
- **Tema escuro:** as cenas usam as cores do tema (cartões escuros, verde claro da marca); campos, seleções e
  botões desabilitados usam cores próprias com contraste.
- **Troca de fazenda:** salva só a seleção e reutiliza os dados carregados, mantendo a aba atual. Não há
  espera artificial nem tela de carregamento para mudar esse filtro; o cabeçalho faz uma transição de 160 ms.
- **Navegação:** as abas têm resposta visual imediata ao toque, indicação de seleção e transição de 140 ms.
  Entradas de conteúdo usam 200 ms, sem atraso inicial. Reduzir animações desliga esses efeitos.
  A duração configurada no navegador nativo só é ajustável nos casos suportados pelo sistema; a fluidez
  em Android/iOS ainda deve ser conferida no aparelho.
- **O que é só do protótipo fica fora do caminho**, em *Ferramentas do protótipo*.

## Estrutura

```text
src/
├── app/          # telas (Expo Router): (tabs)/, novo/, lote/, lancamento/, contexto
├── components/   # UI reutilizável (ui/) e componentes do domínio
├── domain/       # regras puras: rateio, custo por lote, arroba, aprovação, sincronização
├── db/           # SQLite: schema, dados de exemplo, leitura e gravação
├── services/     # Auth, sync, mapas, avisos e exportação; IA fiscal simulada
└── state/        # providers, ações, preferências e seletores puros do workspace
```

`src/domain/` não depende de React nem de Expo: é o candidato natural a `packages/domain` quando o
monorepo previsto na arquitetura for montado. A estrutura atual e os critérios para novas abstrações
estão em [Desenvolvimento](../../docs/DESENVOLVIMENTO.md).

## Verificar

```bash
npm run typecheck
npm run lint
npx expo install --check
npx expo-doctor
```

Na raiz do repositório, `npm run check` também executa os testes locais de domínio, serviços, SQLite
e PostgreSQL via PGlite. `npm run export:check` exporta web, Android e iOS sem gerar APK/IPA.
Veja [a revisão geral](../../docs/REVISAO_PROJETO.md) e [as medições](../../docs/PERFORMANCE.md).
