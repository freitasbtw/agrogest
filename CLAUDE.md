# CLAUDE.md

Repositório com dois projetos:

- `agrogest-app/` — **novo AgroGest** (React Native + Expo, offline-first). A fonte da verdade são os docs em `agrogest-app/docs/`. Código novo vai aqui.
  - `agrogest-app/apps/mobile/` — app Expo SDK 57 com SQLite. Com `EXPO_PUBLIC_SUPABASE_URL` e `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, usa Auth e comandos reais no backend; sem ambas, mantém o protótipo local. IA fiscal ainda é simulada somente no protótipo. Leia `agrogest-app/docs/SUPABASE.md`. Regras puras em `src/domain/`. Antes de concluir uma mudança: `npm run typecheck` e `npm run lint` dentro dessa pasta. Siga também o `AGENTS.md` de lá (use `npx expo install` para dependências).
  - `agrogest-app/supabase/` — migrações do backend novo. Nunca aplicar no banco do legado/Noude. Testar com `npm run test:database` em `agrogest-app/` e verificar o projeto remoto após aplicação.
- `old-agrogest/` — **legado** (Next.js + Supabase), somente referência. Não editar nem copiar código dele para o projeto novo sem pedido explícito. Ao trabalhar dentro dele, siga `old-agrogest/CLAUDE.md`.
