# AgroGest — app mobile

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
npm install
npm start
```

- **No celular (recomendado):** instale o app **Expo Go** (Play Store ou App Store), deixe o celular na mesma
  rede Wi-Fi do computador e leia o QR code do terminal (Android: pelo Expo Go; iPhone: pela câmera).
  Se a rede bloquear, use `npx expo start --tunnel`.
- **No navegador:** tecle `w` no terminal (ou `npm run web`). Bom para olhar as telas rápido; não é a
  experiência nativa.

Na primeira execução no Windows, permita o Node.js no firewall para redes privadas, senão o celular não conecta.

## O que dá para testar no protótipo local

- **Conta:** boas-vindas, *Criar conta* e *Entrar*. Ainda não há login de verdade: a conta fica só no aparelho,
  qualquer senha entra e um e-mail novo em *Entrar* cria a conta na hora. Senha não é guardada.
- **Começo vazio:** depois de entrar, não há dados fictícios. O Início pede a primeira fazenda e depois mostra
  *Primeiros passos* (fazenda → lote → pesagem; convite opcional) até o essencial estar feito.
- **Fazendas, lotes e pessoas:** criar e editar fazenda, cadastrar lote (entrada de animais) e convidar sócio ou
  funcionário em *Mais › Pessoas*. O convite fica pendente; no protótipo dá para *simular o aceite*.
- **Sozinho, tudo entra direto:** sem outra pessoa habilitada a aprovar na operação, o envio vira *Registrar* e o
  lançamento já conta nos números (aparece como "Registrado"). Com um sócio ou funcionário aceito, volta a regra
  de segunda aprovação (veja a observação abaixo).
- **Dados de exemplo:** *Mais › Carregar dados de exemplo* (ou o atalho no Início vazio) acrescenta duas fazendas
  fictícias, com você como sócio, ao lado do que já foi cadastrado. *Remover dados de exemplo* tira só elas.
- **Registrar:** pesagem (medida × estimada), despesa em 5 passos com parcelas e rateio (por cabeça, peso ou
  manual), mortalidade, venda por arroba de carcaça e **importação de nota fiscal com IA simulada**.
- **Pendências:** só o que pede ação (aprovar, conflitos, recusados, rascunhos, fila sem internet). O resto fica
  em *Histórico*.
- **Ferramentas do protótipo** (em *Mais*): internet ligada/desligada, *Ver como outra pessoa* para testar
  aprovações, marca V1/V2 com prévia da abertura e *Apagar tudo deste aparelho*.
- **Modos Essencial, Gerencial e Analítico** e tema claro/escuro em *Mais › Preferências*.

> **Divergência dos requisitos:** o RF-16 de `docs/REQUISITOS_PRODUTO.md` pede segunda aprovação sempre, "mesmo no
> caso de um único usuário". O protótipo, por pedido do produto, efetiva direto quando não existe ninguém que possa
> aprovar (`requiresApproval` em `src/domain/approval.ts`). A validação de saldo continua valendo.

## Visual

- **Base neutra:** branco no tema claro, carvão com superfícies verdes suaves no escuro. O verde e o laranja da marca são só realce.
- **Marca:** `assets/branding/` tem o logo, a vaca e o nome em versão clara e escura, derivados do logo
  horizontal do legado por `scripts/brand.py` (que também gera ícone e splash). As animações saem de
  `scripts/lottie_gen.py`. Se a arte oficial mudar, vale ter uma versão vetorial.
- **Marca V2:** `assets/branding/v2/` e `assets/images/v2/` contêm os 13 assets finalizados por
  `scripts/brand_v2.py`. A preferência padrão é V2. O seletor muda as imagens dentro do aplicativo;
  o ícone instalado e o splash nativo são definidos no build (`app.json`, atualmente V2).
- **Splash:** o nativo mostra só a vaca; `src/components/splash.tsx` completa com o nome e uma linha de
  carregamento. No Expo Go aparece o ícone do app no lugar do splash nativo.
- **Animações:** Lottie locais em `assets/animations/` (envio, aguardando, leitura da nota) e Reanimated nas
  entradas de tela e nos toques. *Mais › Preferências › Reduzir animações* e a configuração do sistema desligam tudo.
- **Ilustrações por atividade:** fazenda, rebanho, venda, despesa, pesagem, nota fiscal, equipe e mortalidade,
  com o mesmo traço e cores nos temas claro e escuro. Cada introdução toca uma vez, por 2,5 segundos a 24 fps;
  os atalhos de *Registrar* usam o quadro final em SVG, sem montar o player. As cenas pausam ao sair da tela
  ou colocar o app em segundo plano. Só esperas reais, como a leitura da nota, usam repetição.
  Os oito Lotties e seus quadros estáticos somam aproximadamente 132 KiB, sem fotos, GIFs ou fontes.
  Gere novamente com `python scripts/illustrations_gen.py`; `scripts/lottie_gen.py` continua gerando os estados.
  Veja todas em *Mais › Ferramentas do protótipo › Ver animações*: só a cena escolhida se move.
  Na web, o player existente usa WebAssembly; se ele não carregar, a cena usa o SVG local como alternativa.

## O que é simulado no protótipo local

- **Sincronização:** `src/domain/workflow.ts` faz o papel do servidor (recebe, valida saldo, aplica decisões).
- **Leitura de nota por IA:** `src/services/nf-extraction.ts` devolve uma nota fictícia. No produto, a extração
  roda no backend (OpenRouter), nunca com chave no app.
- **Login:** local (`signUp`/`signIn` em `src/state/app-state.tsx`); no produto será o Supabase Auth.
- **Convites:** ficam pendentes; o aceite é simulado na tela do convite.
- **Dados de exemplo:** fictícios, em `src/db/seed.ts`, carregados só quando você pede.

## Decisões de UX

- **Primeiros passos:** criar fazenda e cadastrar o primeiro lote concluem a orientação inicial. Uma nova pesagem não é exigida: o lote já guarda seu peso de entrada. O convite de pessoas é opcional.
- **Documentos da compra:** o cadastro aceita várias GTAs e várias notas fiscais, todas opcionais, como números em texto; o resumo do lote mostra o que foi informado. Lotes antigos continuam funcionando sem documentos.
- **Edição do lote:** sócios corrigem os dados de raiz do lote (código, categoria, entrada, cabeças, pasto, origem, custos e documentos) pelo lápis no topo do lote ou em *Dados da compra*. A fazenda não muda; cabeças não ficam abaixo das já vendidas/mortas e a entrada não passa do primeiro lançamento.
- **Categorias do lote:** grade com machos em cima e fêmeas embaixo; o desenho (boi ou vaca do Fluent Emoji Flat, Microsoft, licença MIT) cresce de bezerro a adulto. O mesmo ícone aparece na lista de lotes e no topo do lote.
- **Tela do lote:** cabeçalho com cabeças, peso médio e ganho diário; abas só aparecem quando têm conteúdo (Peso após a primeira pesagem, Vendas após a primeira venda). Sem pesagem, o resumo não mostra GMD; sem venda, mostra o investimento em vez do resultado.
- **Início por visão:** a aba *Registrar* concentra os lançamentos (sem atalhos duplicados na home). *Essencial*: precisa de você, rebanho hoje (cabeças, peso e ganho médios), mapa, lotes com aviso de pesagem atrasada (30+ dias) e recentes, sem dinheiro. *Gerencial*: resultado real (ou o investido, antes da primeira venda), rebanho, o mês (vendas e custos, com o mês anterior), custos por mês e mapa. *Analítico*: indicadores (GMD, peso, custo/cabeça, resultado, preço médio da @), comparação de lotes em barras e rateios recentes, sem tabela com rolagem lateral.
- **Mapa da fazenda:** em *Mais › Fazendas* (toque na fazenda) ou no card da home. Satélite World Imagery da Esri no Leaflet (MIT), dentro de um WebView no celular e de um iframe na web. O sócio toca nos cantos da fazenda, fecha no primeiro ponto e vê hectares e perímetro; pontos arrastáveis, desfazer e limpar; área que se cruza é recusada. Qualquer pessoa da operação posiciona os lotes, que viram pinos de boi/vaca com o resumo do lote. A barra de busca no topo acha município, distrito ou lugar (dados do OpenStreetMap pelo Photon, com o Nominatim de reserva; só ao confirmar, no máximo uma busca por segundo; no Android o app se identifica, senão o Nominatim responde 403) e também aceita coordenadas como `-19,86 -47,44`; o mapa enquadra o lugar e deixa um marcador laranja. *Minha localização* usa o GPS só quando tocado; sem área, o mapa começa na cidade da fazenda (busca no OpenStreetMap/Nominatim). O satélite precisa de internet; área e pinos ficam salvos offline. Para produção, criar uma chave grátis do ArcGIS Location Platform em `EXPO_PUBLIC_ARCGIS_API_KEY`.
- **Uma ação principal por tela** e textos de botão que dizem o resultado ("Criar fazenda", "Registrar").
- **Estados vazios que ensinam e levam ao próximo passo** (Nielsen Norman Group), com a opção de explorar com dados
  de exemplo, em vez de tutorial em carrossel, que não melhora o desempenho e torna a tarefa mais difícil de perceber.
- **Listas em vez de cartões** para o que se compara ou percorre (lotes, lançamentos); cartões só para conteúdo livre.
- **Pendências como caixa de entrada:** cada grupo só aparece quando tem itens.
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
- **Tema escuro:** as ilustrações preservam papel claro, traços e cores naturais; campos, seleções e botões
  desabilitados usam cores próprias com contraste, sem inverter a arte.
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
├── services/     # integrações (hoje, a IA simulada)
└── state/        # provider com o estado do app e as ações
```

`src/domain/` não depende de React nem de Expo: é o candidato natural a `packages/domain` quando o
monorepo previsto na arquitetura for montado.

## Verificar

```bash
npm run typecheck
npm run lint
npx expo-doctor
```
