# AgroGest Web

Aplicacao Next.js para gestao agropecuaria com Supabase Auth, Postgres e API Routes no App Router.

## Requisitos

- Node.js 20+
- npm
- Projeto Supabase configurado

## Variaveis de ambiente

Crie um `.env.local` a partir do `.env.example`:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

O `.env.local` nao deve ser commitado.

## Desenvolvimento

```bash
npm install
npm run dev
```

A aplicacao roda em `http://localhost:3000`.

## Banco de dados

As migrations ficam em `supabase/migrations`.

## Autenticacao

O cadastro publico esta desabilitado na interface. Enquanto as contas forem criadas manualmente, mantenha o signup publico desativado tambem no painel do Supabase Auth.

Para aplicar em um projeto remoto com Supabase CLI:

```bash
supabase login
supabase link --project-ref <project-id>
supabase db push
```

Depois de alterar schema, gere novamente os tipos:

```bash
npm run supabase:types
```

## Validacao

```bash
npm run typecheck
npm run lint
npm run build
```

## Deploy

O app pode ser publicado na Vercel como um projeto Next.js. As rotas em `src/app/api/**/route.ts` sao publicadas junto com o app como funcoes da Vercel, entao nao ha backend separado para hospedar no estado atual.

Configure no painel da Vercel as mesmas variaveis do `.env.example` para Production e Preview, apontando para o projeto Supabase correto.
