# AgroGest: aplicativo mobile

Aplicativo React Native + Expo SDK 58, TypeScript e SQLite. O manifesto
[package.json](package.json) e o lockfile definem as versões usadas.

## Executar e verificar

Siga [Desenvolvimento](../../docs/DESENVOLVIMENTO.md) para instalação, ambiente, comandos,
estrutura e validação. As instruções se aplicam ao projeto atual, em `agrogest-app/`.

## Modos disponíveis

| Modo | Comportamento |
| --- | --- |
| Local, sem configuração Supabase | Conta fictícia no aparelho, SQLite e dados de exemplo opcionais; senha não é autenticada por um servidor. Pessoas e extração fiscal podem ser simuladas. |
| Conectado | Supabase Auth, SQLite por conta, fila persistente e validação transacional no servidor. Requer a [configuração do backend](../../docs/SUPABASE.md). |

O app inclui fazendas, lotes, pastos e mapa, pesagens, despesas, vendas, mortalidade,
estoque, financeiro, relatórios, convites e aprovações conforme as permissões.
IA fiscal real, envio de anexos e push remoto continuam fora da integração atual.

## Referências

- [Regras do produto](../../docs/REQUISITOS_PRODUTO.md): aprovação, estoque, financeiro e escopo futuro.
- [Experiência do usuário](../../docs/EXPERIENCIA_USUARIO.md): navegação, formulários e estados.
- [Arquitetura](../../docs/ARQUITETURA_TECNICA.md): responsabilidades e decisões técnicas.
- [Desempenho](../../docs/PERFORMANCE.md): medições, reprodução e limites.
- [Identidade visual](../../docs/branding/IDENTIDADE_VISUAL.md): tokens, fontes, assets e geração.
- [Índice e manutenção da documentação](../../docs/README.md).
