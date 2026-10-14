# AgroGest — app mobile (protótipo)

Protótipo local do novo AgroGest em **React Native + Expo (SDK 57) + TypeScript + SQLite**, seguindo
`agrogest-app/docs/`. Roda só no aparelho: não há backend, Supabase nem IA de verdade ainda.

## Rodar

```bash
cd agrogest-app/apps/mobile
npm install
npm start
```

- **No celular (recomendado):** instale o app **Expo Go** (Play Store ou App Store), deixe o celular na mesma
  rede Wi-Fi do computador e leia o QR code do terminal (Android: pelo Expo Go; iPhone: pela câmera).
  Se a rede bloquear, use `npx expo start --tunnel`.
- **No navegador:** tecle `w` no terminal (ou `npm run web`). Bom para olhar as telas rápido; não é a
  experiência nativa.

Na primeira execução no Windows, permita o Node.js no firewall para redes privadas, senão o celular não conecta.

## O que dá para testar

- **5 abas** (Início, Rebanho, Registrar, Pendências, Mais) e o **seletor de fazenda/operação** no topo.
- **Modos Essencial, Gerencial e Analítico** (em *Mais*) — mudam só a apresentação da home.
- **Marca V1/V2:** em *Mais › Marca do aplicativo*, alterne entre o símbolo anterior e o boi do logo
  principal escolhido. A troca vale na hora no app e fica salva no aparelho. Use os temas Claro/Escuro
  para comparar e *Ver tela de abertura* para reproduzir a animação da versão escolhida.
- **Registrar:** pesagem (medida × estimada), despesa em 5 passos com parcelas e rateio (por cabeça, peso ou
  manual), mortalidade, venda por arroba de carcaça e **importação de nota fiscal com IA simulada**.
- **Aprovação por segunda pessoa:** em *Mais › Entrar como*, troque de usuário. Quem cria não aprova;
  despesas só por outro sócio.
- **Offline:** toque no indicador *Online/Offline* no topo. Sem internet, lançamentos ficam "salvos no
  aparelho" e aprovações viram "intenção"; ao reconectar, a fila sincroniza e valida tudo.
- **Conflito de saldo:** já existe uma venda de 30 cabeças num lote com 28 (cenário de dois celulares).
- *Mais › Restaurar dados de exemplo* volta ao estado inicial.

## Visual

- **Base neutra:** branco no tema claro, preto no escuro. O verde e o laranja da marca são só realce.
- **Marca:** `assets/branding/` tem o logo, a vaca e o nome em versão clara e escura, derivados do logo
  horizontal do legado por `scripts/brand.py` (que também gera ícone e splash). As animações saem de
  `scripts/lottie_gen.py`. Se a arte oficial mudar, vale ter uma versão vetorial.
- **Marca V2:** `assets/branding/v2/` e `assets/images/v2/` contêm os 13 assets finalizados por
  `scripts/brand_v2.py`. A preferência padrão é V2. O seletor muda as imagens dentro do aplicativo;
  o ícone instalado e o splash nativo são definidos no build (`app.json`, atualmente V2).
- **Splash:** o nativo mostra só a vaca; `src/components/splash.tsx` completa com o nome e uma linha de
  carregamento. No Expo Go aparece o ícone do app no lugar do splash nativo.
- **Animações:** Lottie locais em `assets/animations/` (envio, aguardando, leitura da nota) e Reanimated nas
  entradas de tela e nos toques. *Mais › Reduzir animações* e a configuração do sistema desligam tudo.

## O que é simulado

- **Sincronização:** `src/domain/workflow.ts` faz o papel do servidor (recebe, valida saldo, aplica decisões).
- **Leitura de nota por IA:** `src/services/nf-extraction.ts` devolve uma nota fictícia. No produto, a extração
  roda no backend (OpenRouter), nunca com chave no app.
- **Usuários e dados:** fictícios, criados em `src/db/seed.ts`.

## Estrutura

```text
src/
├── app/          # telas (Expo Router): (tabs)/, novo/, lote/, lancamento/, contexto
├── components/   # UI reutilizável (ui/) e componentes do domínio
├── domain/       # regras puras: rateio, custo por lote, arroba, aprovação, sincronização
├── db/           # SQLite: schema, dados de exemplo, leitura e gravação
├── services/     # integrações (hoje, a IA simulada)
└── state/        # provider com o estado do app e as ações
```

`src/domain/` não depende de React nem de Expo: é o candidato natural a `packages/domain` quando o
monorepo previsto na arquitetura for montado.

## Verificar

```bash
npm run typecheck
npm run lint
npx expo-doctor
```
