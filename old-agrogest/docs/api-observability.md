# Observabilidade das APIs

As rotas em `src/app/api/**` devem retornar mensagens seguras ao usuario e registrar contexto tecnico no servidor.

## Padrao atual

- Use `jsonError(...)` para respostas de erro. Erros `5xx` recebem `requestId` e geram um log estruturado `api_error_response`.
- Use `logApiError(...)` quando uma rota capturar uma excecao inesperada e tiver contexto adicional como operacao, rota ou `userId`.
- Use `logSecondaryFailure(...)` para falhas que nao podem derrubar o fluxo principal, como auditoria ou logs auxiliares.
- Nao exponha mensagens internas, stack traces, SQL, tokens ou payload sensivel na resposta HTTP.

## Auditoria

`writeLog(...)` continua assincromo e nao bloqueia a acao principal. Se a escrita em `activity_logs` falhar, o servidor registra:

- `activity_log_insert_failed` para erro retornado pelo Supabase.
- `activity_log_unhandled_failure` para excecao antes da resposta do Supabase.
- `activity_log_skipped` quando a app esta sem configuracao de Supabase.

Esses eventos devem ser usados para diagnostico operacional, sem transformar falha de auditoria em erro para o usuario.
