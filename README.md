# AgroGest

Gestão agropecuária. Este repositório guarda o projeto novo e o legado lado a lado.

| Pasta | O que é |
| --- | --- |
| [`agrogest-app/`](agrogest-app/) | **Novo AgroGest**, em planejamento. Por enquanto contém só a documentação em [`agrogest-app/docs/`](agrogest-app/docs/). |
| [`old-agrogest/`](old-agrogest/) | **Legado** (Next.js + Supabase). Mantido apenas como referência para consultar regras, telas e migrations; não recebe novas funcionalidades. |

## Documentação do projeto novo

- [Requisitos do produto](agrogest-app/docs/REQUISITOS_PRODUTO.md)
- [Arquitetura técnica](agrogest-app/docs/ARQUITETURA_TECNICA.md)
- [Experiência do usuário](agrogest-app/docs/EXPERIENCIA_USUARIO.md)
- [IA para documentos fiscais](agrogest-app/docs/IA_DOCUMENTOS_FISCAIS.md)
- [Identidade visual](agrogest-app/docs/branding/IDENTIDADE_VISUAL.md)

## Rodar o legado

Copie `old-agrogest/.env.example` para `old-agrogest/.env.local` e preencha as chaves do Supabase. Depois:

```bash
cd old-agrogest
npm install
npm run dev
```
