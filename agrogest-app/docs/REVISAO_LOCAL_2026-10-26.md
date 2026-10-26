# Revisão local de segurança e qualidade: 26/10/2026

Escopo: alterações pendentes do app `apps/mobile` sobre `842cbf5`, incluindo arquivos novos.
Revisão estática e testes locais; não é uma auditoria do Supabase em produção nem um teste
de invasão. Não houve commit, publicação, alteração remota ou migração de banco nesta revisão.

## Segurança

- Nenhum novo desvio de autenticação ou autorização foi identificado no escopo revisado.
  O callback mantém a verificação da sessão antes de liberar o aplicativo. A mudança local
  nessa tela substitui a indicação de carregamento.
- O SQLite e os provedores continuam separados pela identidade da conta (`databaseName` e
  `DatabaseBoundary` com chave por conta). Os pedidos conectados mantêm a conferência de
  identidade em `cloudToken`; a seleção do workspace mantém o filtro de vínculos e o
  financeiro restrito ao sócio.
- Dois testes adicionais exercitam `shareSnapshot` junto com `selectWorkspace`: perda do
  cargo de sócio remove o financeiro, e remoção do vínculo remove fazendas, registros e
  atividade, mesmo reaproveitando referências de tabelas que não mudaram.
- A busca por padrões de chaves privadas, tokens GitHub/AWS, segredos Supabase e JWT de
  `service_role` em 67 arquivos de texto alterados/novos não encontrou ocorrências. Essa
  busca por padrões não prova ausência de todo tipo de segredo. A chave configurada em
  `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` foi conferida sem exibir seu valor: é pública.
- Os JSON das animações e pôsteres locais não apresentaram URLs externas, scripts,
  `foreignObject` ou `onload`. A instrumentação de desempenho contém apenas contadores e
  permanece limitada ao desenvolvimento web.
- Não há alteração de serviços, esquema, migrações ou políticas de banco neste conjunto.

## Dependências: pendência anterior confirmada

`npm audit --json` retorna 7 ocorrências: 5 altas e 2 moderadas, sem críticas. A contagem
inclui os pacotes afetados por dependências transitivas, não sete falhas independentes.

| Origem | Caminho instalado | Aviso |
| --- | --- | --- |
| `node-forge@1.4.0` | Expo CLI e assinatura de certificados | [Verificação RSA](https://github.com/advisories/GHSA-86w9-cpqp-85rv) |
| `zod@3.25.76` | Expo CLI e ferramentas de lint | [Consumo de memória na validação de coleções](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5) |
| `uuid@3.4.0` | `@expo/ngrok@4.1.3` | [Limites do buffer em v3/v5/v6](https://github.com/advisories/GHSA-w5hq-g745-h8pq) |

Esses caminhos são de ferramentas de desenvolvimento/empacotamento. A revisão não demonstrou
exploração pelo aplicativo instalado; isso não elimina a exposição das ferramentas. Pacotes
e lockfiles ficaram intactos. A correção automática sugerida pelo npm inclui retornar ao
Expo 44, incompatível com a base SDK 58, portanto não foi aplicada.

## Limpeza aplicada

- Removidos `SkeletonText` nativo e web, seus tipos e os estilos exclusivos: não tinham
  consumidores; as linhas de carregamento reais usam `BoneLines`.
- Removidos `PREFERENCE_SETTING` e a reexportação de `ContextTransition` em `app-state`:
  não tinham consumidores. O tipo continua no módulo de sincronização que o utiliza.
- `perfProbe`, `onProfilerRender` e `VOLATILE_SETTINGS` passaram a ser internos aos seus
  módulos; não havia importadores externos.
- Agrupadas três duplas de atualizações do store de sincronização: cada alteração conjunta
  emite uma notificação, sem mudar as verificações de acesso ou os dados persistidos.
- Corrigidos indentação dos provedores, comentário do gerador que apontava para o antigo
  `posters.json` e quebras de linha Markdown com espaços finais.
- Nenhuma referência aos geradores antigos ou ao arquivo agregado de pôsteres permanece
  nos fontes, scripts e documentação revisados. As capturas e o medidor foram preservados
  porque documentam e permitem reproduzir a revisão de desempenho.

## Validação

- `npm test`: 201 testes aprovados, zero falhas.
- `npx tsc --noEmit --noUnusedLocals --noUnusedParameters`: aprovado.
- `npm run lint`: aprovado.
- `git diff --check`: aprovado.
- `npx expo export --platform all --max-workers 2 --output-dir .expo/qa/security-clean-code-20261026`:
  aprovado para web, Android e iOS. Confirma empacotamento, não execução em aparelho real.
- Estrutura das 11 animações e dos 11 pôsteres: aprovada; cada animação abaixo de 15 KiB.
- Metro existente: `/status` retorna `packager-status:running`.

Permanecem fora desta verificação: comportamento em aparelho real, regras remotas atuais e
exploração dinâmica dos avisos de dependências. As mudanças não comprovam ausência de falhas
em todo o produto.
