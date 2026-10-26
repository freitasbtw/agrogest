# Revisão das alterações para publicação em 25/10/2026

Escopo: alterações locais de interface, despesas, notificações, mapas, cálculo estimado de preço de equilíbrio e ajuda no aplicativo mobile, comparadas com `origin/main`. Revisão estática e testes locais; não constitui auditoria de produção nem teste em aparelho físico.

## Resultado

Nenhum bloqueio de segurança identificado no diff revisado. O fluxo existente de autorização, projeção de dados e aprovação permanece em uso. Não há alteração de schema, migrações, RLS, autenticação ou dependências neste conjunto.

- Os mapas usam as fazendas do contexto autorizado (`scopedFarms`).
- As notificações partem dos registros visíveis e restringem rascunhos e recusados ao autor; aprovações continuam consultando `blockReason`.
- A preferência de ocultação é armazenada por usuário. Ela cobre os cartões principais do Início e do Financeiro; listas, indicadores e relatórios continuam visíveis. O texto de ajuda foi corrigido para explicitar esse limite.
- O contato de suporte usa domínio fixo `https://wa.me/`, número normalizado para dígitos e texto fixo codificado. Não envia dados de conta, fazenda ou lançamentos automaticamente.
- A busca por padrões de credenciais nas linhas adicionadas e nos arquivos novos não encontrou correspondências. Apenas `.env.example` integra o conjunto; `.env.local` permanece fora do versionamento.
- O botão de rascunho de despesa passou a respeitar as regras reais do salvamento. Falhas de persistência agora liberam o formulário e mostram uma mensagem genérica, sem expor detalhes internos.

## Dependências: ressalva preexistente

`npm audit --json` apontou **7 ocorrências: 5 altas e 2 moderadas, nenhuma crítica**. O manifesto e o lockfile mobile são idênticos aos de `origin/main`, portanto esses alertas não foram introduzidos pelas alterações publicadas.

As ocorrências se concentram na cadeia de ferramentas: `expo` → `@expo/cli` → `@expo/code-signing-certificates`, `node-forge` e `zod`; e `@expo/ngrok` → `uuid`. A contagem inclui pacotes afetados pela mesma dependência transitiva, não sete falhas independentes. Não foi demonstrada exploração no aplicativo instalado.

Referências reportadas pelo registry:

- [node-forge: verificação RSA](https://github.com/advisories/GHSA-86w9-cpqp-85rv)
- [Zod: consumo de memória](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5)
- [uuid: limites do buffer](https://github.com/advisories/GHSA-w5hq-g745-h8pq)

A correção exige uma atualização compatível e validada dessas ferramentas. O próprio audit sugere downgrade incompatível do Expo para parte das ocorrências; não foi aplicado `npm audit fix --force`. A pendência permanece aberta.

## Evidência local

- 194 testes passaram, incluindo isolamento entre contas, leitura sem autenticação, permissões de funcionário, revogação de acesso, aprovações e integridade financeira.
- Typecheck e lint passaram após os ajustes finais.
- Typecheck adicional sem `expo-env.d.ts` e tipos gerados em `.expo` passou. A declaração versionada `src/styles.d.ts` corrige o erro TS2882 de importação do CSS que já quebrava o CI da main no run `40237152881`.
- Exportação de web, Android e iOS validada localmente; repetida após os ajustes finais antes da publicação.
- A auditoria das dependências dos testes (`agrogest-app`) não apontou vulnerabilidades.
- Nenhuma migração precisa ser aplicada para estas alterações.
