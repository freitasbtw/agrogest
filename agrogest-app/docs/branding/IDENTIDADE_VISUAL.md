# AgroGest — Identidade Visual e Diretrizes de Marca

> **Status:** inventário confirmado da marca legada + recomendações preliminares para o novo aplicativo; **não é um manual oficial aprovado**.  
> **Versão:** 0.2.0  
> **Registrado em:** 13/10/2026 às 21:51 (America/Sao_Paulo, UTC−03:00); atualizado em 23/10/2026 (seção 7.1)  
> **Fontes:** arquivos reais em `old-agrogest/`; revisão inicial de código e assets.  
> **Relacionados:** [Experiência do usuário](../EXPERIENCIA_USUARIO.md) · [Requisitos do produto](../REQUISITOS_PRODUTO.md)

## 1. Objetivo

Preservar a identidade visual já existente do **AgroGest** como referência para o aplicativo móvel React Native + Expo e para o futuro painel administrativo, **sem assumir que as decisões do software legado definem a arquitetura ou os requisitos do novo produto**.

Este documento separa:
- **Confirmado no legado:** assets e tokens realmente utilizados no código existente.
- **Proposto para o novo app:** orientações iniciais de aplicação e critérios de qualidade visual, a validar com a equipe antes de se tornarem regras oficiais.

## 2. Inventário confirmado dos arquivos da marca

| Ativo | Local no repositório | Evidência |
| --- | --- | --- |
| Logo principal, PNG | [`old-agrogest/public/agrogest-logo.png`](../../../old-agrogest/public/agrogest-logo.png) | Referenciado no componente `BrandMark` com a variante `default`. |
| Logo de cabeçalho, PNG | [`old-agrogest/public/agrogest-header-logo.png`](../../../old-agrogest/public/agrogest-header-logo.png) | Referenciado no componente `BrandMark` com a variante `header`. |
| Componente que exibe as marcas | [`old-agrogest/src/components/brand-mark.tsx`](../../../old-agrogest/src/components/brand-mark.tsx) | Seleciona arquivo por variante e ajusta apresentação em fundo claro/escuro. |
| Tokens de cores e temas | [`old-agrogest/src/app/globals.css`](../../../old-agrogest/src/app/globals.css) | Declara tokens CSS, gráficos, bordas, fundo e variantes para tema escuro. |
| Tipografia / metadados | [`old-agrogest/src/app/layout.tsx`](../../../old-agrogest/src/app/layout.tsx) | Usa `Geist` e `Geist_Mono` via Next Fonts e define título/descrição da aplicação. |
| Ícone de navegador / Apple | `old-agrogest/public/favicon.ico`, `icon.svg`, `apple-icon.png` | Caminhos referenciados no `layout.tsx`. Existência física destes três arquivos **não validada nesta revisão**. |

**Manual de marca em PDF:** não foi localizado nas buscas realizadas anteriormente e os caminhos usuais testados em `old-agrogest/` não o continham. Portanto, **não tratar um PDF como arquivo oficialmente disponível** até sua localização ou produção.

**Preservação:** os originais continuam intactos em `old-agrogest/` como fonte histórica. **Protótipo mobile (14/10/2026):** a pedido do responsável, `apps/mobile/assets/branding/` passou a ter variantes derivadas do logo horizontal: a original (branco + laranja, para fundo escuro), uma clara com o branco trocado pelo verde da marca (mesmas cores do logo empilhado), e a vaca e o nome separados, para o splash animado. O ícone do app é a vaca sobre o verde `#0C502F`. Tudo é gerado por `apps/mobile/scripts/brand.py` e ainda **não substitui uma versão vetorial aprovada**.

### Conjunto V2 aplicado no novo app (14/10/2026)

O responsável escolheu o boi do logo principal empilhado (`agrogest-logo.png`) para substituir o símbolo anterior no novo app. A cópia original está em `apps/mobile/assets/branding/v2/reference-logo.png`. Foram criados seis arquivos de marca e sete arquivos de plataforma V2, preservando as versões V1. As primeiras propostas do ImageGen foram arquivadas em `imagegen-drafts/` devido a defeitos na transparência.

Com autorização do responsável, `apps/mobile/scripts/brand_v2.py` finaliza os assets por script a partir da referência local: mantém o verde #0C502F e laranja #FF6F1E no tema claro e troca o verde por branco no escuro. O cabeçalho, splash animado e a configuração de ícones/splash nativo passam a usar o conjunto V2. A prancha de inspeção está em `apps/mobile/assets/branding/v2/preview-v2.jpg`; as proporções são registradas em `dimensions.json`.

Os arquivos finais são derivados de um raster de 299x274, sem alegação de vetorização ou aumento de detalhe original. A configuração nativa precisa de novo build para validação em dispositivo.

## 3. Paleta encontrada no projeto legado

| Papel | Referência | Valor hexadecimal | Status |
| --- | --- | --- | --- |
| Verde principal | `--primary` (tema claro; comentário no CSS) | **`#0C502F`** | Confirmado como cor de identidade |
| Laranja de destaque | `--accent` (tema claro; comentário no CSS) | **`#FF6F1E`** | Confirmado como cor de identidade |
| Verde vivo | `--success` (tema claro; comentário no CSS) | **`#00BF63`** | Confirmado como cor de identidade |
| Fundo base | `--background` (tema claro) | Branco | Confirmado como token atual |
| Fundo escuro | `--background` (tema escuro) | Definido em OKLCH | Confirmado como token atual; não estabelecer HEX sem conversão/validação |

> Os hexadecimais acima constam explicitamente dos comentários do CSS legado; a cor efetiva é implementada em **OKLCH**, de modo que estes códigos são **referências de identidade**, e não uma conversão exata de cada pixel/token CSS.

### Orientação proposta de uso

- **Verde escuro:** títulos principais, navegação ativa, botões primários e elementos institucionais, sempre com contraste testado.
- **Laranja:** ações de destaque e realces seletivos, sem excesso e sem competir com alertas de erro.
- **Verde vivo:** crescimento ou sucesso quando fizer sentido, sempre acompanhado de texto/ícone para não depender apenas de cor.
- **Estados semânticos próprios:** erro, alerta, pendente, sucesso, offline e conflito devem ter tokens separados dos tokens de marca; não confundir **pendência de aprovação** com **sucesso**.
- **Gráficos:** distinguir séries por rótulos, padrão e legenda além de cor; verificar contraste em fundo claro e escuro.
- Evitar usar a paleta da marca como única codificação de `peso estimado`, `resultado ajustado` e `sincronização pendente`.

## 4. Tipografia encontrada

**Confirmado no legado:** `Geist` para interface e `Geist Mono` para usos monoespaçados, definidos em `old-agrogest/src/app/layout.tsx`.

**Para o novo app (proposta):**
- Avaliar manter Geist para continuidade visual, desde que arquivos/licença, renderização e pesos sejam adequados ao React Native.
- Usar tipografia escalável e suportar aumento de fonte do sistema operacional.
- Usar algarismos tabulares para valores financeiros, cabeças, pesos e indicadores quando houver suporte.
- Não depender de tipografia monoespaçada para todas as tabelas; priorizar legibilidade e alinhamento.
- Se a tipografia legada apresentar problemas de performance, legibilidade ou distribuição, escolher alternativa nativa compatível preservando hierarquia e estilo.

**Não incluir arquivos de fonte neste documento nem redistribuí-los automaticamente.**

## 5. Assinatura textual encontrada

Metadados do aplicativo legado:
- **Nome:** AgroGest.
- **Título de página:** `AgroGest | Gestão que faz o campo avançar`.
- **Descrição:** `Gestão agropecuária prática e confiável para organizar dados do campo e transformar a rotina rural em decisões estratégicas.`

**Status:** textos atualmente presentes no código legado; **não foram ratificados como slogan obrigatório** do novo aplicativo.

## 6. Aplicação dos logotipos — recomendações (a validar)

- Preservar proporções originais e áreas de transparência; **não distorcer, esticar, rotacionar ou recortar a marca**.
- Usar a logo de cabeçalho em áreas horizontais, após validar contraste e legibilidade do PNG no tema correspondente.
- Usar logo principal onde a proporção se adaptar, sem pressupor que ela funcione automaticamente como ícone quadrado de aplicativo.
- Não assumir que um PNG branco/escuro é universal: testar sobre fundos claros, escuros e superfícies coloridas.
- Evitar sombras, gradientes, contornos e recolorações sem versão aprovada.
- Definir futuramente uma **área de respiro** e **tamanhos mínimos** a partir das proporções da arte aprovada, não de valores arbitrários.
- Solicitar ou reconstruir a partir de fonte autorizada uma **versão vetorial escalável**, se for necessária para distribuição em múltiplas densidades.
- Criar arte **específica para ícone Android/iOS**, splash e notificações; aprovar variantes antes de distribuição.
- Conferir licenças/direitos de uso das artes antes de disponibilizar a marca comercialmente a terceiros.

## 7. Diretrizes visuais do aplicativo móvel — proposta

A marca deve transmitir confiabilidade, clareza operacional e domínio gerencial, evitando complexidade desnecessária.

### Interface e componentes

1. Três modos de experiência propostos: **Essencial, Gerencial e Analítico**, com identidade visual consistente entre eles.
2. Componentes recorrentes: seletor de fazenda/operação, cartões de lotes, ações rápidas, formulários guiados, aprovações, números financeiros e indicadores de sincronização.
3. Hierarquia visual forte para **quantidade de cabeças, kg, @ carcaça, R$ e status**.
4. Estados distinguíveis por texto e ícone: **registrado localmente**, **aguardando sincronização**, **aguardando aprovação**, **aprovado**, **rejeitado**.
5. Mostrar explicitamente resultados **reais** e **ajustados por aluguel simbólico**, sem ambiguidade.
6. Diferenciar **peso medido** de **peso estimado**.
7. Manter uso offline sem dependência de fontes, logos, ilustrações ou animações carregados sob demanda pela internet.
8. Privilegiar boa legibilidade em ambientes externos e aparelhos intermediários.
9. Oferecer tema claro/escuro após validar contraste, performance e coerência dos tokens.

### Movimento e ilustrações

- Usar **microinterações, Lottie/Rive ou animações nativas** apenas quando aumentarem compreensão ou fornecerem feedback útil.
- Evitar GIFs pesados ou animações repetitivas nos fluxos essenciais.
- Animação de sucesso só depois da confirmação do estado correto: **salvo localmente não significa aprovado**.
- Respeitar redução de movimento e manter alternativa textual acessível.

## 7.1 Sistema visual aplicado no app móvel (23/10/2026)

Decisões do redesenho aplicadas no protótipo em `apps/mobile`. Os tokens vivem em `src/theme.ts` e são espelhados em `src/global.css` (para Gluestack/NativeWind). Esta seção registra o que foi decidido; não substitui a aprovação formal de marca (seção 9).

- **Tipografia:** Inter, via `@expo-google-fonts/inter`, carregada em `src/app/_layout.tsx` (a splash espera pelas fontes). Escala curta: **display** 34 (números grandes, peso extrabold, algarismos tabulares), **título** 20, **corpo** 16, **legenda** 13. Substitui a proposta de Geist, que não tinha pacote pronto para React Native neste projeto. Vale também para os componentes Gluestack (`Text` e `Heading`): a família é escolhida pela classe de peso (`gluestackFont` em `src/theme.ts`), sem depender de peso sintético.
- **Cor:** base neutra (fundo cinza muito claro e cartão branco no claro; carvão no escuro). **Uma cor de marca** para ação e destaque: verde `#0C502F` no claro e `#5FD28B` no escuro. Verde, vermelho e amarelo ficam reservados a sucesso, perigo e alerta, e só onde há significado. O laranja da marca não é usado como cor de ação nem de selo. Contraste mínimo de 4,5:1 em todo texto (legendas de apoio chegam a 7:1 no claro).
- **Faixa do topo (hero):** cor `hero` (verde escuro no claro; verde muito escuro no escuro) com conteúdo claro. Usada no Início e no Financeiro; no Financeiro, os indicadores são cartões translúcidos sobre a faixa (a cor dela aparece por trás, como o cinza sobre o preto no PicPay) e as fazendas viram pílulas, com a escolhida em branco. O Mais é claro, como o menu do PicPay. O tema escuro tem fundo, cartão e borda em degraus distintos.
- **Borda fina em vez de sombra (revisto em 23/10/2026):** cartões, listas e blocos de atalho são planos, com um fio de borda nos dois temas, como no PicPay. A sombra do Android (`elevation`) era recortada em retângulo quando a tela ou o bloco entrava com fade, e os cantos arredondados ganhavam manchas cinzas (efeito de "papel amassado"). O cinza do tema claro ficou neutro e frio (fundo `#F4F5F7`, borda `#E2E5EA`), sem o tom esverdeado que lembrava papel envelhecido.
- **Barra de status:** nas telas com faixa escura (Início e Financeiro), a área do relógio fica sempre na cor da faixa com ícones claros; nas demais, os ícones seguem o tema. Quem decide é a tela que ganha o foco.
- **Forma e grade:** espaçamento em grade de 8 (com meio passo de 4 em componentes pequenos); cantos de 16 (blocos de atalho), 20 e 24 (cartões e listas).
- **Ícones:** Lucide de traço fino (1,6 em repouso, 2 na aba ativa) no menu inferior e nos atalhos.
- **Componentes:** `HeroCard` (um número grande com uma ação), `QuickActions` (bloco arredondado só com o ícone e o rótulo embaixo, em até 2 linhas; um bloco principal com fundo da marca), `AccessGrid` ("Acesso rápido": blocos grandes em duas colunas, ícone no alto e rótulo embaixo) e `TitledSection` (título de bloco em 20 pt).
- **Menu inferior:** contêiner com cantos de cima arredondados e sombra para cima; a aba ativa ganha uma pílula suave da marca atrás do ícone.
- **Selos:** no máximo um por linha de lista. O contador do menu usa o verde da marca, sem laranja.

## 8. Organização sugerida para ativos futuros

```text
agrogest-app/
├── docs/
│   └── branding/
│       └── IDENTIDADE_VISUAL.md     # Inventário e proposta de diretrizes
└── apps/
    └── mobile/
        └── assets/
            └── branding/           # No futuro: logos, ícone e splash aprovados

old-agrogest/
└── public/
    ├── agrogest-logo.png        # Fonte legada preservada
    └── agrogest-header-logo.png # Fonte legada preservada
```

**Regra de governança:** a documentação nova pode **referenciar** as artes legadas, mas o aplicativo novo deve controlar suas próprias versões aprovadas para evitar dependência operacional da pasta `old-agrogest/`.

## 9. Itens pendentes para virar manual oficial

- [ ] Validar com os responsáveis se o logotipo legado deve permanecer sem alteração.
- [ ] Inspecionar/validar visualmente os dois PNGs e encontrar o arquivo de criação/vetorização, se existir.
- [ ] Definir versões primária, secundária, monocromática e negativa, se necessárias.
- [ ] Formalizar cores e especificação exata para web/mobile (incluindo equivalentes sRGB/OKLCH).
- [ ] Validar tipografia de produto, licenças e alternativas para Android/iOS.
- [ ] Aprovar área de proteção, redução mínima e usos incorretos.
- [ ] Aprovar ícone e splash específicos para Android/iOS.
- [ ] Definir estilo de ícones, ilustrações, animações e componentes.
- [ ] Validar acessibilidade/contraste com telas reais.
- [ ] Após aprovação, gerar **PDF versionado do manual**, derivado desta fonte documental, sem substituir o Markdown.
- [ ] Registrar responsáveis por aprovar alterações de identidade visual.

## 10. Histórico de alterações

| Data e hora (Brasília) | Versão | Alteração | Status |
| --- | --- | --- | --- |
| 13/10/2026 às 21:51 (America/Sao_Paulo, UTC−03:00) | 0.1.0 | Inventário da identidade visual do AgroGest legado e proposta de aplicação na nova experiência mobile | **Legado confirmado / Diretrizes propostas** |
| 23/10/2026 | 0.2.0 | Sistema visual aplicado no app móvel (seção 7.1): Inter, tokens claro/escuro com uma cor de marca, faixa do topo, elevação em vez de borda, Lucide no menu | **Aplicado no protótipo / pendente de aprovação formal** |

> O timestamp representa o registro desta documentação; datas/horários históricos de criação dos logos não foram inferidos.
