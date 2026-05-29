# CLAUDE.md

Guia para o assistente trabalhar neste repositório. App de gestão agropecuária (AgroGest).

## Stack

- **Next.js 16** (App Router, React Compiler ligado) + **React 19** + **TypeScript** (`strict: true`)
- **Supabase** (Auth + Postgres + RLS) via `@supabase/ssr`
- **Tailwind CSS v4** + **base-ui** + componentes em `src/components/ui` (estilo shadcn)
- **Zod** para validação, **Vitest** para testes, **recharts** para gráficos
- Deploy: **Vercel** (as rotas em `src/app/api/**/route.ts` viram funções serverless; não há backend separado)

## Comandos

```bash
npm run dev            # servidor de desenvolvimento (localhost:3000)
npm run build          # build de produção
npm run typecheck      # tsc --noEmit
npm run lint           # eslint
npm run test:unit      # vitest run
npm run test           # typecheck + lint + test:unit (o que o CI roda)
npm run supabase:types # regenera src/lib/supabase/database.types.ts (precisa do supabase local)
```

Rode `npm run test` antes de considerar uma mudança concluída — é exatamente o que o CI valida, mais `npm run build`.

## Arquitetura

Camadas em `src/lib`:

- `lib/schemas/` — schemas Zod de entrada/saída (fonte da verdade dos contratos da API)
- `lib/domain/` — lógica de negócio pura (finanças, GMD, permissões). Bem coberta por testes; é o melhor lugar pra colocar regra nova testável
- `lib/data/` — leitura de dados/agregações para as páginas server-side
- `lib/api/` — helpers de rotas: `auth.ts` (contexto autenticado + checagem de permissão por fazenda), `pagination.ts`, `rate-limit.ts`, `logging.ts`
- `lib/supabase/` — clients (server/client/proxy), `database.types.ts` (gerado), tratamento de erro
- `lib/client/` — helpers usados no browser (parse de resposta, mensagens de erro)

Rotas de API em `src/app/api/**/route.ts`. Padrão típico de uma rota:

1. `getAuthenticatedApiContext()` → retorna `{ supabase, user }` ou `{ response }` (cheque com `isApiErrorResponse`)
2. Valida o body com `safeParse` de um schema Zod → em erro, `jsonError(msg, 422, zodIssues(...))`
3. Resolve acesso à fazenda/lote/recurso via `resolveFarmAccess` / `resolveLotAccess` / etc. (defesa em profundidade junto da RLS)
4. Executa a query/RPC; mapeia erros com `jsonError` / `rpcErrorStatus` / `rpcErrorMessage`
5. `revalidatePath(...)` nas páginas afetadas e `writeLog(...)` para auditoria

Mutações com invariantes (vendas, perdas, despesas com rateio) usam **RPCs Postgres atômicas** (`*_with_*`, `record_*`, `update_*`), não múltiplos inserts pelo client. Erros de negócio sobem como `P0001`.

## Supabase / migrations

- Migrations em `supabase/migrations/<timestamp>_<nome>.sql`. Aplicar com `supabase db push`.
- **Após mudar o schema, rode `npm run supabase:types`.** Se não der pra rodar agora, ajuste `database.types.ts` à mão para o typecheck passar (a RPC/tabela precisa existir no tipo `Database` para `.rpc()` e `.from()` tiparem).
- Funções novas: `revoke` de `public`/`anon`, `grant execute` a `authenticated`. Use `security definer` + `set search_path = ''` quando precisar contornar RLS de forma controlada.
- Tabelas novas: habilite RLS sempre (o advisor do Supabase exige).

## Convenções

- Mensagens de UI/erro em **português** (o código tende a usar texto sem acento — siga o arquivo ao redor).
- Componentes-cliente levam `"use client"`; prefira server components quando der.
- Ao construir filtros PostgREST `.or(...)` com input do usuário, use `ilikeOrFilter` (`lib/api/pagination.ts`) — não interpole o termo cru (risco de injeção de filtro).
- Cadastro público está desabilitado por design; contas são criadas manualmente.

## Variáveis de ambiente

Veja `.env.example`. Necessárias: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Para o chat IA: `OPENROUTER_API_KEY` (e opcional `OPENROUTER_MODEL`, `NEXT_PUBLIC_SITE_URL`).
