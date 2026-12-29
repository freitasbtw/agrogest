# AgroGest

Aplicativo de gestão rural para registrar movimentações do rebanho, uso dos pastos, estoque e finanças mesmo sem conexão. O SQLite guarda os dados no aparelho. Com o Supabase configurado, a equipe pode sincronizar registros e trabalhar com aprovações por operação.

**React Native · Expo SDK 58 · TypeScript · SQLite · Supabase**

[Fluxos do aplicativo](agrogest-app/apps/mobile/README.md) · [Arquitetura](agrogest-app/docs/ARQUITETURA_TECNICA.md) · [Documentação](agrogest-app/docs/README.md)

## Experimentar sem servidor

Para explorar o aplicativo com uma conta fictícia, deixe as variáveis do Supabase em branco e escolha se deseja carregar dados de exemplo. O código atual fica em [agrogest-app](agrogest-app/).

Use **Node.js 24.10 ou mais recente da linha 24**, npm e Git. Na raiz do repositório:

```sh
npm ci --prefix agrogest-app
npm ci --prefix agrogest-app/apps/mobile
npm start
```

Leia o QR com o Expo Go na mesma rede ou execute `npm run web` para abrir no navegador.
Para compartilhar fora da rede, inicie o Expo com `--tunnel`; o endereço só funciona enquanto a sessão estiver ativa.

Há dois modos de execução:

| Modo | Configuração | Dados e acesso |
| --- | --- | --- |
| Protótipo local | Sem as duas variáveis do Supabase | Conta fictícia e SQLite no aparelho; dados de exemplo opcionais |
| Conectado | `.env.local` em `apps/mobile`, conforme `.env.example` | Supabase Auth, SQLite por conta, fila persistente e validação no servidor |

Para o modo conectado, siga [a configuração do Supabase](agrogest-app/docs/SUPABASE.md), incluindo
as migrations e as URLs de retorno de autenticação. A IA fiscal e os anexos ainda não estão integrados.

## Verificar uma mudança

```sh
npm run check
npm run export:check
```

`check` executa tipos, lint e os testes locais de domínio, SQLite e PostgreSQL via PGlite.
`export:check` empacota web, Android e iOS; não gera APK/IPA. O workflow
[Qualidade do AgroGest](.github/workflows/quality.yml) executa os mesmos comandos no modo local,
sem credenciais de produção. Testes hospedados e testes em aparelho são etapas separadas.

Para medir cálculos com resultados equivalentes antes/depois:

```sh
npm run benchmark:domain -- 62c6127
```

As condições e os resultados estão em [Desempenho](agrogest-app/docs/PERFORMANCE.md).

## Organização

```text
agrogest-app/
  apps/mobile/    Aplicativo Expo: telas, componentes, domínio, estado e SQLite
  docs/           Requisitos, decisões, integração e guias de manutenção
  supabase/       Migrations do backend atual
  tests/          Regressões locais, fixtures, smoke hospedado e benchmarks
old-agrogest/     Legado Next.js, preservado para consulta
```

O código novo fica em `agrogest-app/`. As dependências do app e dos testes têm instalações e lockfiles
próprios; a raiz oferece atalhos de comandos, sem introduzir outro gerenciador de pacotes.

## Documentação

Organizada por tarefa e tipo de consulta; o índice também define [como manter os documentos](agrogest-app/docs/README.md#manter-a-documentação).

- [Índice dos documentos](agrogest-app/docs/README.md)
- [Guia do aplicativo e fluxos disponíveis](agrogest-app/apps/mobile/README.md)
- [Desenvolvimento, estrutura e validação](agrogest-app/docs/DESENVOLVIMENTO.md)
- [Requisitos do produto](agrogest-app/docs/REQUISITOS_PRODUTO.md)
- [Arquitetura e decisões](agrogest-app/docs/ARQUITETURA_TECNICA.md)
- [Histórico de revisões](agrogest-app/docs/HISTORICO_REVISOES.md)

## Consultar o legado

O `old-agrogest/` não recebe funcionalidades novas. Para executá-lo, siga seu
[README](old-agrogest/README.md) e use a configuração de ambiente própria dele.
