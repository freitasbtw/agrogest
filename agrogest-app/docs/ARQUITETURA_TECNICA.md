# AgroGest — Arquitetura Técnica

> **ADR-001 — Decisão arquitetural inicial**  
> **Status:** **direção tecnológica aprovada**; integração, sincronização e desempenho dependem de prova de conceito.  
> **Versão:** 1.6.0  
> **Registro:** 14/10/2026, 07:28 (America/Sao_Paulo, UTC−03:00).  
> **Escopo:** novo AgroGest; **não** é documentação da implementação de `old-agrogest/`.  
> **Documentos relacionados:** [Requisitos do Produto](./REQUISITOS_PRODUTO.md) · [Experiência e Navegação](./EXPERIENCIA_USUARIO.md) · [Identidade Visual](./branding/IDENTIDADE_VISUAL.md) · [IA para Notas Fiscais](./IA_DOCUMENTOS_FISCAIS.md).

## 1. Resumo da decisão

> **Implementação conferida em 22/10/2026:** o repositório usa npm e dois lockfiles independentes,
> app Expo em `apps/mobile`, regras puras em `src/domain`, seletores em `src/state/workspace-selectors.ts`,
> SQLite por conta e comandos RPC no Supabase com fila própria. O monorepo pnpm, PowerSync e a API
> TypeScript dedicada abaixo são propostas/direção, não componentes já implantados. Consulte
> [Desenvolvimento](./DESENVOLVIMENTO.md) para a árvore e os comandos atuais.

> **Integração inicial em 18/10/2026:** o código do app inclui Supabase Auth, sessão nativa em SecureStore, outbox SQLite por conta e RPCs de comandos no PostgreSQL. O modelo implementado, o provisionamento necessário e seus limites estão em [SUPABASE.md](./SUPABASE.md). Esta entrega usa a alternativa de fila própria; não representa uma aprovação da POC PowerSync nem comprovação de desempenho ou sincronização em aparelhos reais.

O AgroGest será **mobile-first e offline-first**, com o **mesmo projeto React Native + Expo para Android e iOS**, banco SQLite persistente no aparelho, servidor central com PostgreSQL/Supabase e API TypeScript responsável por efetivar operações sensíveis. Um painel administrativo web com Next.js é planejado para uma etapa posterior.

A escolha foi feita considerando os requisitos confirmados com o produtor: várias fazendas e sociedades, custos por lote, rateios, compra/venda parcial de animais, aprovação de TODOS os lançamentos por segunda pessoa, resultado real e gerencial, múltiplos usuários e operação em regiões sem conectividade.

**Não declarar essa arquitetura como “a mais rápida possível” ou como vencedora de qualquer benchmark ainda não realizado.** É a melhor **hipótese inicial para este produto e equipe** por compartilhamento de linguagem, maturidade do ecossistema e acesso a recursos nativos. Performance em aparelhos reais e sincronização precisam ser comprovadas antes de produzir o núcleo financeiro.

### Stack e estado de cada decisão

| Camada | Tecnologia | Situação | Nota |
| --- | --- | --- | --- |
| Aplicativo mobile | **React Native + Expo** | **Aprovado** | Android e iOS; projeto único, com particularidades por plataforma quando necessário. |
| Linguagem principal | **TypeScript** | **Aprovado** | Código do app, servidor e regras puras compartilhadas. |
| Dados offline | **SQLite** | **Aprovado** | Operações locais persistentes; compatibilidade exata da biblioteca definida na POC. |
| Backend de dados | **PostgreSQL (Supabase)** | **Aprovado como direção** | Base transacional central; migrações e isolamento por escopo. |
| Identidade/autenticação | **Supabase Auth** | **Aprovado como direção** | Sessão inicial online, acesso local limitado offline e permissões revalidadas no servidor. |
| Objetos/documentos | **Supabase Storage** | **Proposto** | Notas, GTA, romaneios, comprovantes e imagens, com autorização e upload resiliente. |
| API transacional | **TypeScript + API dedicada** | **Aprovado como direção** | Mutações e aprovações ficam sob controle da API; framework/hospedagem ainda a selecionar. |
| Sincronizador | **PowerSync** | **Em avaliação (POC obrigatória)** | Não contratar, assumir compatibilidade ou depender de preços sem testes. |
| Alternativa ao sincronizador | **Fila local + API própria** | **Plano B** | Maior controle; custo alto de engenharia e manutenção de conflitos/retries. |
| Painel administrativo | **Next.js** | **Planejado, não prioritário** | Interface web para análise, parametrização, administração e exportações. |
| Distribuição e builds | **Expo EAS Build** | **Direção escolhida, validar no setup** | Builds Android/iOS na nuvem; contas e certificados de loja serão necessários conforme a distribuição. |
| Organização | **Monorepositório com pnpm workspaces** | **Proposto** | Apps separados, contratos e lógica pura reutilizáveis. |
| Validação/observabilidade | Testes automatizados + logs/monitoramento | **Obrigatório; ferramentas a escolher** | Cobrir integridade de rebanho, financeiro, aprovação, RLS e sincronização. |

**Nota importante:** usar Expo não significa usar WebView. As telas em React Native usam elementos nativos; Expo facilita desenvolvimento e build. Para banco cifrado e integrações nativas, privilegiar **development builds**, não depender exclusivamente do Expo Go.

## 2. Decisões que motivaram a escolha

### Alternativas comparadas

| Alternativa | Benefícios | Desvantagens para este produto | Decisão |
| --- | --- | --- | --- |
| React Native + Expo | TypeScript de ponta a ponta, Android+iOS, SQLite, bibliotecas nativas, experiência compartilhada | Exige atenção a listas pesadas, threads, navegação e plugins nativos | **Selecionada para POC e construção** |
| Flutter | Bom controle de interface e performance, multiplataforma | Nova linguagem/ecossistema (Dart), menos compartilhamento com stack TypeScript existente | Alternativa se POC revelar problemas relevantes |
| Kotlin + Swift | Controle nativo máximo e integração de plataforma | Duas bases de código e manutenção mais cara para equipe enxuta | Não selecionada para primeira versão |
| Apenas PWA/Next.js | Boa distribuição web e reaproveitamento do stack web | Menor previsibilidade para recursos e rotinas offline intensivas em celulares | Não é a interface principal de campo |

Não inferir desempenho por linguagem/framework. Comparar em **builds de produção**, Android intermediário e iPhone real, medindo tempo de abertura, rolagem, formulários, consultas ao banco e impacto de sincronização.

### Por que começar pelo celular

- O trabalho ocorre em fazendas e pastos onde pode não haver rede.
- Pesagens, mortalidade, consumo de insumos e despesas precisam ser registradas no momento da ocorrência.
- Aprovações, relatórios e documentos serão acessíveis conforme permissões; o painel web entra quando houver demanda administrativa consolidada.

## 3. Visão da arquitetura

```text
           DISPOSITIVO 1                          DISPOSITIVO 2
    ┌──────────────────────┐                ┌──────────────────────┐
    │ React Native / Expo  │                │ React Native / Expo  │
    │ Interface por perfil │                │ Interface por perfil │
    │ SQLite local         │                │ SQLite local         │
    │ Fila de comandos     │                │ Fila de comandos     │
    │ Outbox de anexos     │                │ Outbox de anexos     │
    └──────────┬───────────┘                └──────────┬───────────┘
               │ conexão disponível                    │
               └──────────────────┬────────────────────┘
                                  │
                ┌─────────────────▼─────────────────┐
                │  API AgroGest (TypeScript)        │
                │  Autenticação e autorização       │
                │  Comandos idempotentes            │
                │  Aprovações e transações de domínio│
                │  Validação de saldo e de rateios  │
                └─────────────┬─────────────────────┘
                              │
                  ┌───────────▼────────────┐
                  │ PostgreSQL / Supabase  │
                  │ Dados canônicos        │
                  │ RLS, auditoria         │
                  │ Operações e projeções  │
                  └───────────┬────────────┘
                              │
           ┌──────────────────▼────────────────────┐
           │ Sincronização incremental de leitura  │
           │ PowerSync (avaliar) ou solução própria│
           └──────────────────┬────────────────────┘
                              │
                    Bancos locais autorizados

    Futuro: Next.js web ──> API ──> banco central.
    Documentos: upload seguro, fila offline e Supabase Storage (a validar).
```

**Fonte de verdade:** PostgreSQL após validação transacional.  
**Fonte de trabalho offline:** SQLite local, com estados provisórios explicitamente identificados.  
**Ponto de autoridade:** serviço de comandos/aprovações; sincronização não pode transformar um rascunho em operação financeira efetiva por atualização direta de tabela.

## 4. Offline-first: separar sincronização de dados da efetivação de operações

### Fluxo de lançamento

1. O usuário escolhe **operação societária**, fazenda, lote e dados pertinentes; a sociedade usual pode ser sugerida pela fazenda, mas permanece explícita.
2. O app salva localmente um **comando** (ex.: `registrar_despesa`, `registrar_pesagem`, `transferir_animais`), com UUID exclusivo, usuário, dispositivo, data real da ocorrência, data da captura, versão e payload validado localmente.
3. Um rascunho enviado offline aparece como **aguardando envio**, não como efetivado; cálculos locais são provisórios.
4. Conectado, o app envia o comando autenticado ao backend; o backend revalida permissões, consistência e versão, grava proposta de lançamento e notifica os aprovadores habilitados.
5. **Todos os lançamentos exigem segunda aprovação.** O criador nunca pode ser o aprovador. Em despesas/financeiro, é necessário **outro sócio autorizado** da operação; em rateios entre operações, a política de aprovações cruzadas ainda precisa ser detalhada.
6. A decisão de aprovação também pode ser capturada offline como **intenção pendente**: só vale após validação no backend.
7. A API efetiva os impactos sobre rebanho, estoque, contas, parcelas e custos **na mesma transação** (ou com garantias de consistência equivalentes quando componentes externos estiverem envolvidos).
8. O aplicativo recebe o estado confirmado e os dados consolidados, em vez de sobrescrever silenciosamente informações locais.

### Estados obrigatórios na UX

```text
rascunho_local
   └─> aguardando_envio
          └─> recebido_pelo_servidor
                 └─> aguardando_aprovacao
                        ├─> aprovado / efetivado
                        └─> rejeitado / devolvido
[em paralelo: erro_de_envio | conflito | correção_em_análise]
```

Não confundir **comando enviado**, **aprovação registrada** e **impacto financeiro/rebanho efetivado**. UX deve sempre mostrar a diferença.

### Idempotência e conflitos

- ID único por comando, deduplicação no servidor e resposta estável para reenvio.
- Comandos de ajuste/estorno referenciam a operação original; nunca apagam efeitos aprovados sem histórico.
- Validar **cabeças disponíveis** e integridade de quantidade, origem, lote e operação sob concorrência real.
- Proteger o controle de estoque, parcelas e fechamento de custos contra atualizações simultâneas.
- Não resolver automaticamente conflitos de domínio com estratégia simples de **última gravação vence**.
- Em duas vendas offline sobre o mesmo saldo, manter uma ou ambas pendentes de resolução; **nunca** consolidar quantidade física negativa.
- Datas de captura, ocorrência e aprovação são distintas; auditoria registra as três.
- Reenvio de anexo não cria documento lógico duplicado, usando ID estável e verificação de integridade.

### Estratégia PowerSync sob avaliação

O PowerSync é candidato para **replicação/consulta incremental de dados autorizados** em SQLite e para mecanismos de fila de escrita. Mas a proposta do AgroGest exige **comandos de negócio idempotentes + workflow de aprovação + confirmação do servidor**. Não usar um CRUD automático bidirecional em tabelas contábeis/saldos como substituto desses fluxos.

**POC deve responder:**
- Compatibilidade com Expo development build, iOS/Android e versão exata do SDK/driver SQLite.
- Separação entre dados locais sincronizados e comandos de aprovação pendentes.
- Autorização por cliente/operação/fazenda em cada consulta sincronizada.
- Alterações de permissão quando um dispositivo estiver offline.
- Upload de anexos com reenvio, limite de tamanho e retry.
- Migrações locais e remotas; reabertura de sessão; mudanças entre usuários no mesmo dispositivo.
- Conflitos de negócio: venda excedendo saldo, duas baixas, rateio concorrente, dupla aprovação.
- Política de limites, custos, retenção e dependência do fornecedor.
- Carga/desempenho de lotes, muitos lançamentos e grande histórico em dispositivo Android intermediário.

**Alternativa se reprovado:** banco local com `outbox` de comandos, API de sincronização de deltas autorizados, versionamento e conflitos administrados internamente. Avaliar custo de desenvolvimento antes de abandonar serviço dedicado.

## 5. Modelo de domínio e limites de consistência

Agrupar por domínios, mesmo que os dados residam inicialmente no mesmo Postgres:

| Contexto | Objetos-base | Invariantes mais importantes |
| --- | --- | --- |
| Identidade e tenancy | cliente, usuários, vínculos, permissões, convites | Operação/propriedade sem vazamento entre clientes |
| Societário | operações, sócios, participação e vigência | Papéis variáveis por negócio; percentuais históricos |
| Territorial | fazendas, áreas, pastos | Sociedade normalmente fixa por fazenda **na prática**, sem restringir modelo a uma única operação em todos os casos; nome de pasto único na fazenda; pasto com histórico só é inativado |
| Rebanho | compras, origem, manejo, animais, movimentos | Não perder origem/custo; baixas não excedem saldo; mudança de pasto não excede o grupo daquele pasto nem altera o lote econômico |
| Pesagem | métodos, lotes/animais, kg vivo, kg carcaça | Valor **medido** e **estimado** nunca se confundem |
| Insumos | produtos, estoques e consumos | Entrada ≠ consumo apropriado; estoque íntegro |
| Custos | apropriações, critérios e rateios | Rateios somam custo elegível sem multiplicar obrigação |
| Financeiro | obrigações, parcelas, caixa | Data da ocorrência ≠ vencimento ≠ pagamento |
| Comercialização | frigorífico, negociação, romaneio, venda | Preço real de @ carcaça e custos por origem |
| Gestão | indicadores, resultados real/ajustado, aluguel simbólico | Aluguel simbólico não gera caixa |
| Aprovações | proposta, política, decisão, histórico | Aprovador diferente do criador; financeiro por outro sócio |
| Documentos | anexos, vínculos, versões | Isolamento/autorização e integridade dos arquivos |
| IA fiscal | tarefas de extração, versões de resposta, rascunhos e evidências por campo | Extração não efetiva lançamento; revisão e aprovação obrigatórias |

**Separar operações de dados calculados:** o saldo atual de cabeças e o resultado por lote são **projeções/materializações derivadas** de eventos e lançamentos aprovados. Não permitir edição arbitrária desses saldos pelo aplicativo.

**Ocupação por pasto (implementada em 19/10/2026):** o lote de origem guarda só o pasto de entrada; os grupos por pasto são reconstruídos da entrada e dos lançamentos aprovados (`manejo`, mortalidade, venda, pesagem), pela mesma regra no app (`src/domain/pasture.ts`) e no servidor (`private.lot_pasture_replay`). O GMD por pasto também é derivado e só usa intervalos atribuíveis a um grupo de composição constante.

**Dinheiro:** usar centavos inteiros ou tipo decimal preciso no backend/Postgres, com convenção explícita de arredondamento; **não** usar `float` binário para o valor canônico de rateios.

## 6. API e controle de autorização

### Modelo inicial de endpoints/ações (conceitual)

```text
POST /commands                    # submeter proposta idempotente
GET  /commands/:id                # consultar estado
GET  /approvals                   # listar pendências acessíveis
POST /approvals/:id/decisions     # aprovar/rejeitar (outro usuário)
GET  /sync/status                 # resumo de pendências e checkpoint
GET  /reports/lots                # relatórios autorizados
POST /attachments/init            # preparar upload autorizado
POST /attachments/confirm         # vincular anexo recebido
```

Esses nomes são **esboços**, não contratos implementados. Contratos finais terão schemas Zod/TypeScript, mensagens de erro de domínio, versão e política clara de migração.

### Segurança

- **Supabase Auth** para identidade; em operações críticas, conferir usuário/session efetivos no servidor.
- Validar permissões por **cliente (tenant) + operação + fazenda + recurso + ação**; cargo não é permissão.
- **RLS** em tabelas acessíveis pelo Data API, políticas para `SELECT/INSERT/UPDATE/DELETE` e grants mínimos. Leitura offline/sync deve respeitar escopo mesmo sem consulta direta ao usuário no instante.
- Não basear autorização em campos `user_metadata` editáveis pelo usuário. Se usar claims, considerar defasagem de JWT após revogação; decisões críticas leem vínculos vigentes no servidor.
- Nunca embutir chaves de serviço, segredos de banco ou tokens de administrador no aplicativo.
- Segregar arquivos e buckets privados por escopo e validar acesso em cada download.
- Proteção de aparelho: criptografia do banco local e chaves seguras devem ser avaliadas; **SQLCipher no Expo requer desenvolvimento/build compatível e não funciona somente em Expo Go**.
- Tratamento de troca de conta, logout, revogação, furto e dados já presentes no dispositivo offline: retenção mínima, expiração/limpeza local em momento controlado e instrução de risco.
- Auditoria imutável/logical-append de decisões e efeitos financeiros; backup e recuperação testados.
- **Não** criar atalho de `service_role` no cliente ou `security definer` indiscriminado para contornar RLS.

## 7. IA documental para importação de notas fiscais

**Requisito prioritário RF-20:** usuário fotografa ou anexa **PDF/imagem de nota fiscal** e a IA extrai os dados necessários para **pré-preencher um rascunho**, inclusive produtos, fornecedor, datas, totais, parcelas presentes e possíveis categorias. O usuário confere/corrige, seleciona operação/fazenda/lotes e submete; outro aprovador autorizado efetiva a operação.

**A IA é uma camada de entrada de dados, não uma exceção às regras transacionais.** O fluxo deve preservar todos os controles de segregação societária, rateio, estoque, caixa e aprovação.

### Arquitetura sugerida

```text
Mobile offline (React Native + Expo)
  └─ Capturar PDF/foto → salvar arquivo e tarefa na outbox local (SQLite)
                         ↓ quando houver conexão
API protegida → upload validado / Storage privado → job de extração
                         ↓
   XML fornecido: parser determinístico; PDF/texto/foto: OCR/visão multimodal
                         ↓
   Schema tipado / normalização / somatórios / checagem de duplicidade
                         ↓
   Rascunho com evidências, campos ausentes e possíveis classificações
                         ↓
   Conferência/correção humana → submissão → segundo aprovador
                         ↓
   Efetivação transacional de despesas, parcelas, estoque, lotes e custos
```

- **Entrada offline:** guardar binário local, metadados, checksum e tarefa de upload com ID persistente; preservar até upload confirmado. Nenhuma IA cloud precisa rodar sem internet.
- **Processamento na nuvem:** API/job controlados no backend, nunca chave do modelo no app. Provedor multimodal e modelo **a selecionar após POC** (acurácia, custo, latência, privacidade e qualidade em PDFs/fotos reais).
- **Fontes:** quando o usuário fornecer **XML de NF-e**, preferir dados parseados deterministicamente; para PDF e imagem, extração de texto e visão multimodal, mantendo indicação de campos incertos e fonte documental.
- **Schema de dados:** validação com tipos e regras determinísticas para CPF/CNPJ e chave quando presentes, valores, somas, itens, frete, descontos e parcelas; saída estruturada não assegura exatidão factual.
- **Deduplicação:** idempotência de upload/extração/submissão; checagem de chave de acesso e hashes/composição dos dados no escopo do cliente/operação. Duplicata suspeita deve ser apresentada, não lançada silenciosamente.
- **Separar compra de estoque e consumo:** a IA pode propor entrada de sal/proteinado, mas a apropriação do consumo em lotes é um fato distinto.
- **Proteção:** bucket privado, URLs com validade curta, escopo RLS/tenant, LGPD, retenção controlada de arquivos e extrações, sem dados fiscais brutos nos logs.
- **Auditabilidade:** manter versão do modelo, schema e campos extraídos, correções humanas e links à nota. Reprocessar não altera lançamentos aprovados sem procedimento auditável.
- **Resiliência:** limites de arquivo/páginas, validação de MIME/conteúdo, recuperação de falhas, revisão manual e métricas de taxa de correção.

### Gateway de IA selecionado — OpenRouter

**Decisão inicial:** utilizar **OpenRouter** como gateway para modelos multimodais de extração e classificação de notas fiscais, mantendo a abstração do provedor no backend. O modelo/endpoint específico ainda depende de testes, e OCR não foi descartado.

Fluxo preferencial: **XML fornecido → parser determinístico**; **PDF digital → extração textual quando viável + compreensão multimodal**; **foto/PDF digitalizado → modelo multimodal via OpenRouter**, com OCR convencional em comparação/fallback para erros de leitura. Sempre aplicar validações determinísticas e revisão humana. Nunca usar resposta do modelo para efetivação financeira direta.

A API deve restringir endpoints/provedores segundo políticas de dados (incluindo ZDR quando apropriado), guardar segredo de autenticação no servidor, monitorar custo/latência e permitir substituição futura por conexão direta ou outro gateway sem alterar o app. ZDR não impede transmissão de documentos ao provedor.

### POC e critérios antes de escalar

Testar um conjunto autorizado de notas reais (fotografias, PDF digital e escaneado) das categorias mais comuns, medindo:
- acerto em **fornecedor, valor total, número/chave, itens/quantidades, datas e parcelas**;
- incidência de campos ausentes ou inventados;
- tempo e custo por documento;
- qualidade do fluxo offline → reconexão → revisão → aprovação;
- reenvios/duplicatas e segregação de dados por sociedade;
- taxa de correção humana e comportamento quando imagem estiver ilegível.

**Implementação prioritária**, porém **nenhum provedor de IA nem motor OCR foi decidido**. A integração fica atrás de uma interface substituível e testável. Fonte funcional: [IA_DOCUMENTOS_FISCAIS.md](./IA_DOCUMENTOS_FISCAIS.md).

## 8. UX, performance e acessibilidade

Diretrizes detalhadas: [EXPERIENCIA_USUARIO.md](./EXPERIENCIA_USUARIO.md).

- Modos **Essencial**, **Gerencial** e **Analítico** como hipótese de interface; **não alteram permissões, cálculos nem aprovação obrigatória**.
- Navegação rápida com listas virtualizadas, carregamento paginado e consultas SQLite indexadas.
- Navegação do app (Expo Router) organizada em hubs: `app/(tabs)` contém Início, Rebanho, Registrar, Financeiro, Atividade e Mais; o menu esconde Financeiro ou Atividade conforme a permissão financeira (`href: null`), e o "+" abre uma folha de baixo em vez de navegar. Folhas de baixo usam `@gorhom/bottom-sheet` (`src/components/ui/bottom-sheet.tsx`) e as abas do topo dos hubs, `@react-native-segmented-control/segmented-control` (`src/components/ui/segmented-tabs.tsx`), em vez de componentes próprios. Rotas antigas (`/pendencias`, `/notificacoes`, `/historico`, `/pastos`, `/fazendas`, `/financeiro/fluxo`, `/financeiro/orcamento`) são arquivos de `<Redirect>` para o novo lugar, preservando links e notificações já agendadas. Detalhes em [EXPERIENCIA_USUARIO.md](./EXPERIENCIA_USUARIO.md#3-arquitetura-de-navegação).
- Utilizar animações leves quando agregarem compreensão; considerar React Native Reanimated e Lottie/Rive após teste em aparelho real.
- Evitar consultas SQLite síncronas pesadas na thread que atende interações.
- Otimizar abertura do app, troca de contexto fazenda/operação, busca de lote, digitação e listas com centenas/milhares de lançamentos.
- Utilizar fontes/ilustrações instaladas no aplicativo, sem depender de rede na fazenda.
- Estados evidentes: conexão, fila pendente, sincronização, erro, conflito e aprovação.
- Temas e marca: [IDENTIDADE_VISUAL.md](./branding/IDENTIDADE_VISUAL.md); validar portabilidade dos arquivos do legado.

### Plano de medição de performance (POC)

1. Testar **release builds**, não concluir com base em Expo Go ou modo debug.
2. Usar ao menos um Android intermediário e um iPhone com versões de sistema suportadas.
3. Criar dataset representativo (várias fazendas, sociedades, milhares de lançamentos, lotes, documentos e rateios).
4. Medir inicialização fria/quente, tempo de abertura de lote, resposta do formulário, rolagem, memória, uso de bateria e taxa de falhas.
5. Testar 0% rede, rede intermitente e 4G lento, com anexos e fila extensa.
6. Definir metas quantitativas com uso real do produtor **antes** de aprovar a POC; não inventar resultados de benchmark.

## 9. Estrutura de repositório proposta

Preservar integralmente o sistema anterior em `old-agrogest/`. Não mover ou reaproveitar módulos automaticamente sem revisão técnica e das regras de negócio.

```text
agrogest/                   # Raiz do repositório
├── agrogest-app/           # Novo AgroGest
│   ├── apps/
│   │   ├── mobile/         # Expo / React Native / TypeScript
│   │   ├── api/            # API de negócio
│   │   └── web/            # Painel Next.js (futuro)
│   ├── packages/
│   │   ├── domain/         # Regras de negócio puras
│   │   ├── contracts/      # Tipos, validações, formatos de comandos
│   │   ├── calculations/   # Rateios, rentabilidade, competências
│   │   └── ui/             # Compartilhar só onde fizer sentido
│   ├── database/
│   │   ├── migrations/
│   │   ├── seeds/
│   │   └── tests/
│   ├── docs/
│   │   ├── ARQUITETURA_TECNICA.md
│   │   ├── REQUISITOS_PRODUTO.md
│   │   ├── IA_DOCUMENTOS_FISCAIS.md
│   │   ├── EXPERIENCIA_USUARIO.md
│   │   └── branding/
│   │       └── IDENTIDADE_VISUAL.md
│   ├── pnpm-workspace.yaml
│   └── package.json
└── old-agrogest/           # Legado preservado (somente referência)
```

**Diretrizes de compartilhamento:** compartilhar **tipos/contratos e lógica pura**; não compartilhar indiscriminadamente hooks de interface mobile com web, nem enviar lógica privilegiada do servidor ao cliente. Definir regras de dependência entre packages antes de criar apps.

## 10. Etapas de implementação e gates

### Gate 0 — Modelagem e critérios

- Mapear entidades e permissões por cliente/operação/fazenda.
- Definir eventos, comandos, estados de aprovação, chaves UUID, versionamento, limites de saldo e estratégia de custos.
- Formalizar matriz de acesso e regras que dependem de contador/especialista.

### Gate 1 — Shell mobile com operação offline

- Criar Expo development build Android e iOS.
- Criar cadastro local de lote/pesagem/despesa, histórico persistente e fila de comandos.
- Navegação simples, registro de progresso, recuperação após reinicialização do aparelho.
- Rodar smoke tests em pelo menos um aparelho físico por plataforma.

### Gate 2 — Backend, permissão e aprovação

- Autenticação, escopo societário e RLS com testes de negação/acesso.
- API idempotente para submeter e consultar comandos.
- Política de aprovação por segunda pessoa; **financeiro por outro sócio autorizado**.
- Transação de efetivação de custo, estoque e obrigações + trilha de auditoria.

### Gate 3 — POC de sincronização

- Integrar PowerSync isoladamente e comparar com alternativa de `outbox` própria.
- Testar concorrência de dois celulares offline e alterações de permissões.
- Simular falhas de rede/retries, grandes filas, conflito de venda e anexos.
- **Go/No-Go:** seguir com PowerSync somente se política de aprovação, controle de acesso, custo, desempenho e recuperação forem aceitáveis.

### Gate 4 — Ciclo gerencial completo

- Compra de 40 cabeças em cada origem com frete/comissão; mistura em manejo.
- Compra e consumo de insumo com rateio por cabeça/peso.
- Pesagem aferida ou estimada; venda parcial por arroba de carcaça; manutenção do saldo.
- Resultado real e resultado gerencial com aluguel simbólico da pastagem, **sem saída no caixa**.

### Gate 5 — Evolução de UX e web

- Testar modos de interface com produtor analítico e funcionário operacional.
- Validar componentes, ícones, animações de ajuda e legibilidade no campo.
- Criar painel web administrativo apenas após validar prioridades e APIs.

## 11. Critérios arquiteturais de aceite

- [ ] Android e iOS possuem binários instaláveis gerados a partir do mesmo projeto Expo.
- [ ] App registra dados offline, preserva-os após encerrar/reabrir e sincroniza sem duplicação.
- [ ] PDF/foto de nota fiscal capturado offline é enviado após reconexão, extraído, revisado, submetido e aprovado antes de afetar custos/estoque/financeiro.
- [ ] Venda concorrente offline não produz saldo negativo após consolidação.
- [ ] Despesa offline não impacta contas/resultado consolidados antes de aprovação válida.
- [ ] Autor nunca aprova lançamento próprio, incluindo alteração ou estorno.
- [ ] Despesa exige segundo sócio habilitado; sócio de outra operação não obtém acesso por engano.
- [ ] RLS e testes de escopo impedem leitura/escrita entre operações/clientes não autorizados.
- [ ] Rateios preservam soma total e histórico de custo por origem mesmo após mistura/venda parcial.
- [ ] Rascunho/pendência/confirmado são exibidos corretamente em todos os modos de UX.
- [ ] App funciona offline sem fontes, imagens ou animações baixadas de última hora.
- [ ] Instalar/atualizar app não destrói dados locais pendentes; cenários de migração são testados.
- [ ] Prova de conceito registra medições de performance em Android e iPhone físicos.
- [ ] Plano de backup/recuperação e observabilidade permite diagnosticar perdas e conflitos.

## 12. Riscos e pendências técnicas

| Tema | Risco/decisão pendente | Próxima ação |
| --- | --- | --- |
| PowerSync | Compatibilidade exata com React Native/Expo, autorização e custos | POC comparativa antes de fechar fornecedor |
| IA de notas fiscais | OCR/visão multimodal para PDF/foto, integridade, LGPD, custo e documentos variados | POC com notas reais e mecanismo de extração substituível |
| API | Hospedagem, framework, escalabilidade e política de transações | Escolher após primeiros contratos de comando |
| SQLite | Compatibilidade do driver usado por sync, criptografia e migrações | Validar development build Android/iOS |
| Auth offline | Expiração de sessão, aparelhos compartilhados e revogação tardia | Política de cache, expiração e revalidação |
| Anexos offline | Arquivos grandes, reenvio e quota local | Outbox de arquivos com retry e hash |
| RLS/tenancy | Vazamento entre sócios, operações e fazendas | Testes automatizados de permissão positiva/negativa |
| Custeio | Custo médio parcial, despesas indiretas, mortalidade, fechamento | Finalizar decisões com produtor e contador |
| Aprovação cruzada | Rateio entre operações com quadros societários distintos | Definir quórum/escopo de aprovadores |
| Observabilidade | Incidentes de sincronização sem diagnóstico | Logs estruturados, IDs correlacionados e alertas |
| Distribuição | Apple Developer, Google Play, certificados, releases | Definir ambientes de teste e distribuição |

## 13. Fontes técnicas oficiais consultadas

- [Expo — SQLite (persistência local, iOS/Android e SQLCipher)](https://docs.expo.dev/versions/latest/sdk/sqlite/)
- [Expo — EAS Build (builds Android e iOS na nuvem)](https://docs.expo.dev/build/introduction/)
- [PowerSync — documentação oficial](https://docs.powersync.com/)
- [PowerSync — UUIDs offline e sincronização com Supabase](https://docs.powersync.com/tutorials/client/data/sequential-id-mapping)
- [Supabase — Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Supabase — políticas de acesso de Storage](https://supabase.com/docs/guides/storage/security/access-control)
- [Supabase — Changelog](https://supabase.com/changelog)

**Observação de manutenção:** antes de implementar, conferir versões compatíveis e changelogs dos SDKs. Em 12/10/2026 o Supabase publicou mudança futura de compatibilidade de cifras TLS 1.2; não adotar aparelhos/sistemas muito antigos sem validar a conexão segura. Verificar atualizações posteriores antes de fechar mínimo de Android/iOS.

## 14. Histórico de decisão

| Data e hora (Brasília) | Versão | Mudança | Classificação |
| --- | --- | --- | --- |
| 23/10/2026 (America/Sao_Paulo, UTC−03:00) | 1.6.0 | Navegação em hubs no Expo Router: abas por modo/permissão, "+" como folha de baixo, Atividade, Rebanho e Relatórios financeiros como telas com abas, e redirecionamentos para as rotas antigas. Sem mudança em domínio, banco ou sincronização | **Implementado** |
| 19/10/2026 (America/Sao_Paulo, UTC−03:00) | 1.5.0 | Atividade da fazenda: `workspace().activity` projetado de `private.audit_events` (sem valores; funcionário vê só o que é de campo), SQLite v10 (`activity`) e montagem local no protótipo. Migração `20261019235702_activity_log` | **Implementado e aplicado no projeto novo** |
| 19/10/2026 (America/Sao_Paulo, UTC−03:00) | 1.4.0 | Contorno opcional do pasto no mapa (SQLite v9, `update_pasture_boundary`), exclusão de pasto nunca usado (`delete_pasture`) e correções de pastos no servidor (lote transferido sai dos pastos; venda mascarada com pasto). Migrações `20261019220418_pastures_replay_fixes`, `20261019220436_pasture_boundary` e `20261019220451_delete_pasture` | **Implementado e aplicado no projeto novo** |
| 19/10/2026 (America/Sao_Paulo, UTC−03:00) | 1.3.0 | Pastos estruturados, lançamento `manejo` e reconstrução da ocupação por pasto no app e no servidor; SQLite v8 e migrações Supabase `20261019181210_pastures_manejo` e `20261019181253_pastures_farm_index` (issue #43) | **Implementado e aplicado no projeto novo** |
| 14/10/2026 às 07:46 (America/Sao_Paulo, UTC−03:00) | 1.2.0 | Gateway OpenRouter selecionado para IA fiscal; parsing e OCR auxiliares, validação determinística, comparação de acurácia e privacidade | **Gateway escolhido / provedor, modelo e benchmark pendentes** |

| 14/10/2026 às 07:32 (America/Sao_Paulo, UTC−03:00) | 1.1.0 | Adicionada arquitetura da IA fiscal como parte central da entrada de documentos, com processamento online após captura offline, revisão humana e aprovação obrigatória | **Requisito confirmado / implementação proposta** |
| 14/10/2026, 07:28 (UTC−03:00) | 1.0.0 | Aprovação da direção React Native + Expo + TypeScript, SQLite local, PostgreSQL/Supabase e API de comandos; mobile primeiro, Next.js futuro; PowerSync condicionado à POC | **Stack-base definida; detalhes condicionais** |

> **Critério de governança:** registrar toda substituição de tecnologia como nova ADR ou revisão versionada, com motivação, trade-offs, testes e data. Não confundir **decisão arquitetural** com software já implementado.

## Dimensão gerencial independente (issue #48, 27/10/2026)

Decisão implementada: um centro opcional por despesa/nota e por modelo de recorrência,
independente do rateio financeiro por lote. Agrupamentos têm um nível e vínculo imutável.
As [regras do produto](REQUISITOS_PRODUTO.md#centros-de-custo-e-finalidades-issue-48) descrevem
competência, gastos pagos e inativação; não se alteram as projeções de saldo e estoque.

`domain/cost-centers.ts` valida cadastros/referências. `domain/reports.ts` produz fatos por
ocorrência ou item efetivamente baixado e usa `splitCents` para distribuir ajustes sem perder
centavos. Renegociações conservam a origem gerencial. No cartão, as transferências de
quitação da fatura determinam a data/valor de caixa, com rateio acumulado em centavos entre
as compras originais; saldo inicial não é convertido em nova despesa. A agregação escolhe uma dimensão,
portanto não adiciona o agrupamento como outro fato financeiro.

Reclassificações históricas são documentos separados do lançamento aprovado. Isso preserva
sua versão, aprovação, ocorrência, payload financeiro e baixas. Centros e classificações usam
`finance_docs` no SQLite v14, sem recriar tabelas/dados/outbox, e novas coleções no workspace.
A outbox serializa comandos idempotentes `save_cost_center` e `classify_cost`. Revisões
numéricas detectam edição concorrente sem depender dos horários do aparelho e do servidor.
O snapshot autorizado remove essas coleções quando o vínculo financeiro é perdido.

O backend mantém as tabelas no schema privado, com RLS e sem grants diretos. O despachante
RPC revalida vínculo, revisão e referências da operação antes de gravar, e mantém auditoria.
[Contrato e migration](SUPABASE.md#centros-de-custo-issue-48).
