# Documentação do AgroGest

O código atual fica em `agrogest-app/`. `old-agrogest/` é referência histórica e tem configuração independente.

| Documento | Quando consultar |
| --- | --- |
| [Guia do aplicativo](../apps/mobile/README.md) | Instalar, executar e conhecer os fluxos disponíveis |
| [Desenvolvimento](DESENVOLVIMENTO.md) | Estrutura real, responsabilidades e verificações antes de entregar |
| [Requisitos do produto](REQUISITOS_PRODUTO.md) | Regras de negócio, permissões e escopo de produto |
| [Experiência do usuário](EXPERIENCIA_USUARIO.md) | Navegação, linguagem e decisões de UX |
| [Arquitetura técnica](ARQUITETURA_TECNICA.md) | Direção arquitetural e decisões com suas alternativas |
| [Supabase](SUPABASE.md) | Configuração, migrations, comandos, acesso e validação hospedada |
| [Desempenho](PERFORMANCE.md) | Gargalos corrigidos e benchmark reproduzível da revisão atual |
| [Revisão do projeto](REVISAO_PROJETO.md) | Mudanças, evidências e limites da revisão geral |
| [Otimização anterior](OTIMIZACAO_INTERNA.md) | Registro da comparação com o commit `698aa64` |
| [IA para documentos fiscais](IA_DOCUMENTOS_FISCAIS.md) | Contrato e direção da integração fiscal; extração ainda simulada no protótipo |
| [Identidade visual](branding/IDENTIDADE_VISUAL.md) | Marca, cores, tipografia e assets |

Os documentos de arquitetura e produto incluem propostas futuras. Para identificar o que já existe,
comece pelo guia do aplicativo, pelo guia de desenvolvimento e pelo histórico de entrega do Supabase.
Uma migration no Git, um export ou um teste local isoladamente não comprovam publicação nem uso em aparelho real.
