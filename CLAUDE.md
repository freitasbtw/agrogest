# CLAUDE.md

Repositório com dois projetos:

- `agrogest-app/` — **novo AgroGest** (React Native + Expo, offline-first). A fonte da verdade são os docs em `agrogest-app/docs/`. Código novo vai aqui.
  - `agrogest-app/apps/mobile/` — protótipo Expo SDK 57, só local (SQLite, sem backend; sincronização e IA simuladas). Regras puras em `src/domain/`. Antes de concluir uma mudança: `npm run typecheck` e `npm run lint` dentro dessa pasta. Siga também o `AGENTS.md` de lá (use `npx expo install` para dependências).
- `old-agrogest/` — **legado** (Next.js + Supabase), somente referência. Não editar nem copiar código dele para o projeto novo sem pedido explícito. Ao trabalhar dentro dele, siga `old-agrogest/CLAUDE.md`.
