# Revisão geral do projeto: 22–23/10/2026

Base da revisão: `62c6127`. Escopo: aplicativo atual em `agrogest-app/`, suas integrações,
testes, estrutura e documentação. O legado e os anexos locais existentes foram preservados.

## Problemas tratados

| Área | Evidência encontrada | Resultado |
| --- | --- | --- |
| Rateio de consumo | Reconstrução do histórico de cada lote para cada dia do período | Integração por eventos e índice de lançamentos por lote |
| Caixa, DRE e exportação | Busca repetida das parcelas para cada item de baixa/renegociação | Índices locais de parcelas, sem mudar sua ordem ou os valores |
| Conciliação bancária | Cada linha do extrato percorria todas as parcelas | Candidatas agrupadas por direção e valor em aberto |
| Histórico e atividade | Cópia do grupo inteiro para acrescentar cada registro | Agrupamento linear com arrays locais |
| Listas | Histórico/rebanho montavam todas as linhas; atividade cortava a coleção em 60 | `SectionListScreen` compartilhada, com virtualização e acesso a todos os registros |
| Sincronização | Eventos de rede recriavam assinaturas e chamadas simultâneas repetiam reloads | Ciclo estável, sincronização compartilhada e pausa em segundo plano |
| Sessão | Refresh de token podia reler SQLite sem mudança de identidade | Carga inicial depende dos dados da identidade, não do objeto da sessão |
| Outbox | Contagem carregava e interpretava todos os payloads | `COUNT(*)` para badges e verificações de fila vazia |
| Avisos locais | Agendamento lento podia recriar avisos da conta após o logout | Reconciliação de notificações serializada |
| Protótipo | Sincronização acrescentava espera artificial de 1,2 s | Execução assim que o trabalho local termina |
| Toque e acessibilidade | Radios sem estado checked, alvos pequenos e callbacks não encaminhados | Estado acessível correto, alvos compartilhados de 44 pt e callbacks preservados |
| Telas estreitas | Título do rebanho e código dos lotes cortados em 320 px | Cabeçalho responsivo e aviso de pesagem abaixo do código |
| Abertura do banco | Bloqueio OPFS podia derrubar a raiz e deixar tela em branco | Mensagem de recuperação e retry preservando banco e URL; falha de migração fecha a conexão |
| Código morto | Cinco arquivos de Box/Icon não tinham importadores, incluindo variantes web | Removidas 3.198 linhas geradas sem referências |
| Dependências | Três pacotes sem importação, configuração ou dependentes no lockfile | Removidos `@legendapp/motion`, `expo-device` e `expo-web-browser` |
| Compatibilidade | `expo install --check` apontava seis patches do SDK | Pacotes alinhados ao Expo SDK 57 pelo instalador do Expo |
| Manutenção | Testes listados manualmente e comandos dispersos | Atalhos na raiz, descoberta de `*.test.mjs` e workflow de qualidade |
| Documentação | README tratava Auth como futuro e onboarding como dependente de pesagem | Modos local/conectado e orientação inicial corrigidos; guia de desenvolvimento e índice adicionados |

Os componentes removidos já não faziam parte das telas. Sua remoção reduz manutenção;
não se atribui a ela redução no tamanho do bundle. Dependências de infraestrutura, peers
e integrações indiretas do Router/Gluestack continuam presentes quando necessárias.

## Estrutura e clean code

As responsabilidades existentes foram mantidas: rotas em `app`, regras puras em `domain`,
persistência em `db`, integrações em `services` e coordenação em `state`. A revisão extraiu
o ciclo de sincronização para um serviço testável e o layout de listas para a camada de UI.
Não houve movimentação em massa de pastas ou adoção de outro framework/gerenciador.

`noUnusedLocals` e `noUnusedParameters` foram habilitados após confirmar que o projeto passa
nessas verificações. Os testes executam os fontes TypeScript atuais, com adaptação restrita
ao runner; configs CommonJS do Expo e Metro permanecem compatíveis.

## Desempenho

O [benchmark reproduzível](PERFORMANCE.md) exige igualdade profunda entre saídas anteriores e
atuais antes de medir. Nesta revisão, os cenários novos reduziram trabalho de CPU em rateio,
caixa, conciliação e exportação. Por exemplo, o rateio de 200 lotes por 92 dias passou de
634,835 ms para 0,984 ms na medição registrada. A repetição na revisão final mediu
628,156 ms e 0,934 ms, respectivamente.

Esses valores são sintéticos e locais, no Node 24.10. Não medem FPS, tempo total de tela,
rede, consumo de bateria ou desempenho do Hermes em um aparelho físico. A virtualização
evita montar a coleção inteira; sua configuração não estabelece por si só um FPS garantido.

## Verificação

O workflow [.github/workflows/quality.yml](../../.github/workflows/quality.yml) executa tipos,
lint, testes locais e exportação de todas as plataformas. Sua execução no GitHub depende da
publicação das alterações; a validação desta revisão foi local.

- `npm run check`: **177 testes passaram**, além de tipos e lint sem erros.
- `npm run export:check`: passou para web, Android e iOS, incluindo bundles Hermes.
- `npx expo install --check`: compatibilidade dos pacotes do SDK.
- `npx expo-doctor`: **21/21 verificações passaram**.
- `npm run benchmark:domain -- 62c6127`: igualdade das saídas e medições registradas.
- Revisões independentes dos diffs de domínio, UI e sincronização; no domínio, diagnóstico
  adicional de equivalência com 5.456 asserts em 300 cenários determinísticos.

Na última rodada no Windows, o processo Node encerrou com `0xC0000005` após compilar as três
plataformas, antes de concluir a gravação dos assets. A repetição serializada com
`npm --prefix agrogest-app/apps/mobile run export:check -- --max-workers 2` concluiu com
código 0, `metadata.json`, HTML, assets e bundles das três plataformas. As rodadas anteriores
também haviam concluído sem o limite. O limite reduz concorrência de build; não muda o app.

O QA web usa um export no modo local, servido com COOP/COEP para SQLite WebAssembly,
em contexto isolado do navegador e com dados fictícios. Cobriu cadastro, início vazio,
carga dos exemplos, rebanho por lote/pasto, atividade por pessoa e rolagem até o último
registro filtrado, troca de fazenda de 107 para 30 cabeças, financeiro e DRE. A troca para
funcionário removeu o acesso financeiro da interface e preservou os registros autorizados.
Emulação: 320×740 no tema claro e 390×844 no escuro, com redução de movimento.

Foi reproduzido um bloqueio real abrindo duas abas da mesma origem. A nova tela de recuperação
apareceu sem ficar sob o splash. Após fechar a primeira aba e tocar em **Tentar novamente**,
o Histórico abriu com a mesma fazenda e os registros anteriores. Também foi validado o retry
de um bloqueio após navegação completa na mesma aba. O código do lote e o título do rebanho
ficaram legíveis em 320 px, sem rolagem horizontal da página.

No export final, a árvore acessível e o DOM confirmaram `aria-checked` nos radios,
`aria-selected` nas abas e `aria-pressed` nos filtros, incluindo a atualização ao selecionar
Pesagem no Histórico. As propriedades ARIA de seleção são suportadas pelo
[React Native 0.86](https://reactnative.dev/docs/0.86/accessibility) e pelo adaptador web
instalado; `accessibilityState` sozinho não chegava ao DOM.

## Limites e dependências externas

`npm audit --omit=dev` continua apontando **17 alertas no grafo de dependências (14 altos e
3 moderados)**. Os avisos se propagam de `braces`, `node-forge` e `decode-uri-component`
para Metro/CLI, React Native e Expo Router. Isso não representa 17 falhas independentes do
código do AgroGest. Os dois primeiros ainda tinham a versão publicada mais recente dentro
da faixa afetada na consulta; a correção sugerida para o Router migra para SDK 58, e o
`audit fix --force` propõe também downgrades incompatíveis do Expo/React Native.
Essas mudanças não foram aplicadas como correção automática. O inventário foi conferido
antes e depois da atualização compatível do SDK; não é uma declaração de ausência de risco.

O console web também pode avisar sobre foco retido em telas ocultas pelo navegador de rotas
(`aria-hidden`). Foi observado ao navegar entre telas; não impediu os fluxos testados.
A política de foco por navegação merece validação específica com leitor de tela.

As [APIs SQLite web do Expo SDK 57](https://docs.expo.dev/versions/v57.0.0/sdk/sqlite/#web-setup)
estão em alpha. O QA reproduziu bloqueio do arquivo OPFS em carregamentos completos da mesma
origem; um reload liberou o arquivo e preservou os dados. Esse comportamento motivou a
recuperação visível de abertura do banco, em vez de uma tela em branco. Não se altera nem
apaga o banco para contornar um bloqueio do navegador.

Esta revisão não alterou schema SQLite, migrations SQL, dados reais ou infraestrutura remota.
**Nenhuma migration precisa ser aplicada por causa destas mudanças.** A execução nativa,
os avisos do sistema e a fluidez em aparelho Android/iOS continuam exigindo teste físico.
