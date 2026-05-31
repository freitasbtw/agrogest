import Image from "next/image"
import Link from "next/link"
import { DM_Sans } from "next/font/google"
import {
  ArrowRightIcon,
  BarChart3Icon,
  BeefIcon,
  CalendarIcon,
  CheckIcon,
  CircleDollarSignIcon,
  FileSpreadsheetIcon,
  HandshakeIcon,
  LayersIcon,
  LineChartIcon,
  MinusIcon,
  PlusIcon,
  ReceiptTextIcon,
  ScaleIcon,
  ShieldCheckIcon,
  SparklesIcon,
  WifiOffIcon,
  XIcon,
} from "lucide-react"

import { BrandMark } from "@/components/brand-mark"
import { LandingHeader } from "@/components/landing/header"
import { Reveal } from "@/components/landing/motion"
import {
  VignetteCashflow,
  VignetteCosts,
  VignetteIndicator,
  VignetteLots,
  VignetteResult,
  VignetteSale,
} from "@/components/landing/product-vignettes"

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
})

const beforeItems = [
  {
    title: "Planilhas espalhadas",
    description: "Versões diferentes em laptops, celulares e papéis na caminhonete.",
    icon: FileSpreadsheetIcon,
  },
  {
    title: "Custos sem visibilidade",
    description: "Ração, sal, vacina e frete somados de cabeça, sem amarrar ao lote.",
    icon: ReceiptTextIcon,
  },
  {
    title: "Decisão por sensação",
    description: "Hora de vender? Quanto está custando? A resposta nunca vem rápido.",
    icon: WifiOffIcon,
  },
]

const afterItems = [
  {
    title: "Tudo no mesmo lugar",
    description: "Rebanho, lotes, custos, vendas e indicadores conectados em tempo real.",
    icon: LayersIcon,
  },
  {
    title: "Custo por lote, real",
    description: "Cada despesa amarrada ao lote. Você vê quanto cada animal custou de verdade.",
    icon: CircleDollarSignIcon,
  },
  {
    title: "Decisão com confiança",
    description: "Vender, segurar ou ajustar — com margem, ciclo e cenário na sua frente.",
    icon: LineChartIcon,
  },
]

const workflowSteps = [
  {
    step: "01",
    title: "Cadastre fazendas, animais e lotes",
    description:
      "Estruture a operação em minutos. Importe planilhas existentes ou comece do zero.",
    vignette: <VignetteLots />,
  },
  {
    step: "02",
    title: "Registre custos, perdas e movimentações",
    description:
      "Lance despesas direto no lote: ração, vacina, frete, mão de obra. Tudo amarrado ao custo real.",
    vignette: <VignetteCosts />,
  },
  {
    step: "03",
    title: "Acompanhe indicadores e ciclos",
    description:
      "Veja GMD, custo por arroba, margem projetada e alertas — leitura rápida, sem ruído.",
    vignette: <VignetteIndicator />,
  },
  {
    step: "04",
    title: "Venda com visão de resultado",
    description:
      "Registre vendas parciais ou totais e veja imediatamente o impacto no resultado da fazenda.",
    vignette: <VignetteSale />,
  },
]

const faqs = [
  {
    q: "Preciso de internet o tempo todo na fazenda?",
    a: "Não. O AgroGest funciona normalmente com conexão intermitente. Você lança movimentações pelo celular ou notebook e os dados sincronizam quando o sinal volta.",
  },
  {
    q: "Como ficam as planilhas que já uso hoje?",
    a: "Você consegue importar planilhas de rebanho, custos e vendas no cadastro inicial. A equipe de suporte ajuda a mapear os campos para que nada se perca na migração.",
  },
  {
    q: "Meus dados ficam seguros?",
    a: "Sim. Toda informação trafega criptografada e é armazenada em servidores com backup automático. Apenas você e quem você convidar conseguem acessar os dados da sua fazenda.",
  },
  {
    q: "Funciona em celular, tablet e computador?",
    a: "Funciona em qualquer dispositivo com navegador moderno. Não há instalação: basta entrar pelo navegador e a interface se adapta à tela.",
  },
  {
    q: "Posso ter mais de uma fazenda na mesma conta?",
    a: "Sim. Você pode cadastrar quantas propriedades quiser, separar lotes, custos e indicadores por fazenda e ainda ver o consolidado da operação.",
  },
  {
    q: "Quanto custa para começar?",
    a: "Você cria sua conta sem pagar e usa o sistema com dados reais durante o período de teste. Sem cartão de crédito no cadastro.",
  },
]

const featurePills = [
  "Multi-fazendas",
  "Controle de lotes",
  "Custos por categoria",
  "Vendas parciais",
  "Indicadores",
  "Histórico auditável",
  "Importação de planilhas",
  "Acesso em qualquer dispositivo",
]

export default function HomePage() {
  return (
    <div
      className={`${dmSans.variable} flex min-h-screen flex-col bg-background text-foreground antialiased selection:bg-primary/25`}
      style={{ fontFamily: "var(--font-dm-sans), ui-sans-serif, system-ui" }}
    >
      <LandingHeader />

      <main className="flex-1">
        {/* ============================= HERO ============================= */}
        <section className="relative isolate overflow-hidden border-b border-border/60">
          {/* Background image */}
          <Image
            alt=""
            aria-hidden="true"
            className="object-cover object-[72%_center] md:object-center"
            fill
            priority
            sizes="100vw"
            src="/landing-hero-agrogest-v2.png"
          />

          {/* Balanced overlay so white text stands out without blacking out the photo */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[linear-gradient(180deg,rgba(5,22,15,0.28)_0%,rgba(5,22,15,0.34)_48%,rgba(5,22,15,0.58)_100%)]"
          />
          {/* Bottom fade for clean transition to next section */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-b from-transparent to-background"
          />

          <div className="relative mx-auto flex min-h-screen max-w-7xl flex-col items-center justify-center px-4 py-24 sm:px-6 sm:py-32 lg:px-8 lg:py-40">
            <div className="relative w-full max-w-4xl">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-x-6 -inset-y-8 -z-10 rounded-3xl bg-black/25 backdrop-blur-[2px] sm:-inset-x-10 sm:-inset-y-10"
              />
              <Reveal>
                <h1 className="mx-auto max-w-4xl text-center text-[40px] font-bold leading-[1.05] tracking-[-0.022em] text-white sm:text-6xl lg:text-[72px]">
                  Gestão agropecuária{" "}
                  <span className="relative inline-block">
                    <span className="relative z-10">no padrão do campo</span>
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-1 -z-0 h-3 rounded-sm bg-accent/50 sm:bottom-2 sm:h-4"
                    />
                  </span>
                  .
                </h1>
              </Reveal>

              <Reveal delay={120}>
                <p className="mx-auto mt-6 max-w-2xl text-center text-base leading-relaxed text-white/85 sm:text-lg">
                  Centralize rebanho, lotes, custos e vendas em uma plataforma
                  feita para o produtor rural — e transforme a rotina do campo em
                  decisões financeiras claras.
                </p>
              </Reveal>

              <Reveal delay={200}>
                <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
                  <Link
                    href="/cadastro"
                    className="group inline-flex h-12 items-center justify-center gap-1.5 rounded-lg bg-white px-6 text-sm font-semibold text-foreground shadow-lg transition hover:bg-white/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black"
                  >
                    Criar minha conta
                    <ArrowRightIcon
                      className="size-4 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                  <Link
                    href="#produto"
                    className="inline-flex h-12 items-center justify-center gap-1.5 rounded-lg border border-white/40 px-5 text-sm font-semibold text-white transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black"
                  >
                    Ver o produto
                    <SparklesIcon className="size-4" aria-hidden="true" />
                  </Link>
                </div>
              </Reveal>

              <Reveal delay={260}>
                <p className="mt-5 text-center text-xs font-medium text-white/75">
                  Sem cartão de crédito · Cadastre e use com dados reais
                </p>
              </Reveal>
            </div>
          </div>
        </section>

        {/* ============================= DASHBOARD SHOWCASE ============================= */}
        <section className="relative overflow-hidden py-16 sm:py-20 lg:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Reveal y={28}>
              <div className="relative mx-auto max-w-6xl">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-x-8 -bottom-10 -top-6 -z-10 lp-glow-primary"
                />
                <div className="relative overflow-hidden rounded-2xl border border-border/70 bg-card lp-card-shadow-strong">
                  <Image
                    alt="Painel do AgroGest com indicadores, lotes e resultado financeiro"
                    className="h-auto w-full"
                    height={1079}
                    sizes="(min-width: 1024px) 1100px, 100vw"
                    src="/dashboard.png"
                    width={1919}
                  />
                </div>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-12 -bottom-10 h-20 lp-fade-bottom bg-gradient-to-b from-background/0 to-background"
                />
              </div>
            </Reveal>
          </div>
        </section>

        {/* ============================= BEFORE / AFTER ============================= */}
        <section id="desafio" className="relative overflow-hidden py-24 sm:py-32">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 lp-dot-bg opacity-40 lp-fade-mask"
          />
          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-3xl text-center">
              <Reveal>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-primary">
                  <span className="size-1.5 rounded-full bg-primary" />
                  O desafio
                </span>
              </Reveal>
              <Reveal delay={80}>
                <h2 className="mt-5 text-3xl font-bold tracking-[-0.02em] text-foreground sm:text-5xl">
                  A gestão precisa acompanhar
                  <br className="hidden sm:inline" /> o ritmo do campo.
                </h2>
              </Reveal>
              <Reveal delay={140}>
                <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                  Planilhas e cadernos resolvem por um tempo. Mas conforme a
                  operação cresce, dados ficam soltos, decisões ficam pesadas e
                  o resultado financeiro fica nebuloso.
                </p>
              </Reveal>
            </div>

            <div className="mx-auto mt-14 grid max-w-5xl gap-6 lg:grid-cols-2">
              <Reveal>
                <div className="relative h-full rounded-2xl border border-border/70 bg-card p-6 lp-card-shadow">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <XIcon className="size-3.5 text-accent" aria-hidden="true" />
                    Antes
                  </div>
                  <h3 className="mt-3 text-2xl font-bold tracking-tight text-foreground">
                    A rotina espalhada
                  </h3>
                  <ul className="mt-6 space-y-4">
                    {beforeItems.map((item) => (
                      <li key={item.title} className="flex gap-3">
                        <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                          <item.icon className="size-4" aria-hidden="true" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-foreground">
                            {item.title}
                          </p>
                          <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                            {item.description}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>

              <Reveal delay={120}>
                <div className="relative h-full rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/5 via-card to-card p-6 lp-card-shadow">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute right-4 top-4 size-24 lp-glow-primary opacity-70"
                  />
                  <div className="relative flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
                    <CheckIcon className="size-3.5" aria-hidden="true" />
                    Com AgroGest
                  </div>
                  <h3 className="relative mt-3 text-2xl font-bold tracking-tight text-foreground">
                    O campo em foco
                  </h3>
                  <ul className="relative mt-6 space-y-4">
                    {afterItems.map((item) => (
                      <li key={item.title} className="flex gap-3">
                        <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
                          <item.icon className="size-4" aria-hidden="true" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-foreground">
                            {item.title}
                          </p>
                          <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                            {item.description}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* ============================= BENTO PRODUCT ============================= */}
        <section
          id="produto"
          className="relative scroll-mt-20 overflow-hidden border-y border-border/60 bg-muted/30 py-24 sm:py-32"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl">
              <Reveal>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-primary">
                  <SparklesIcon className="size-3" aria-hidden="true" />
                  Produto
                </span>
              </Reveal>
              <Reveal delay={80}>
                <h2 className="mt-5 text-3xl font-bold tracking-[-0.02em] text-foreground sm:text-5xl">
                  Da lida ao resultado financeiro,
                  <br className="hidden sm:inline" />
                  <span className="text-muted-foreground"> tudo em uma visão prática.</span>
                </h2>
              </Reveal>
              <Reveal delay={140}>
                <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                  Cada módulo do AgroGest foi desenhado para o jeito que o
                  produtor toca a operação — sem burocracia, sem ruído, com a
                  informação que importa.
                </p>
              </Reveal>
            </div>

            {/* Bento grid */}
            <div className="mt-14 grid auto-rows-[minmax(0,1fr)] grid-cols-1 gap-4 md:grid-cols-6">
              {/* Big card - Lots */}
              <Reveal className="md:col-span-3 md:row-span-2">
                <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border/70 bg-card p-6 transition lp-card-shadow hover:-translate-y-1 hover:lp-card-shadow-strong">
                  <div className="flex items-center gap-2">
                    <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <BeefIcon className="size-4" aria-hidden="true" />
                    </div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Rebanho & lotes
                    </span>
                  </div>
                  <h3 className="mt-4 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                    Cada lote com história, status e saldo em tempo real.
                  </h3>
                  <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                    Cadastre animais, agrupe em lotes, acompanhe movimentações,
                    perdas e ciclos. O quadro real do rebanho em uma leitura
                    rápida.
                  </p>
                  <div className="mt-6 flex-1">
                    <VignetteLots />
                  </div>
                </article>
              </Reveal>

              {/* Indicators */}
              <Reveal delay={80} className="md:col-span-3">
                <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border/70 bg-card p-6 transition lp-card-shadow hover:-translate-y-1 hover:lp-card-shadow-strong">
                  <div className="flex items-center gap-2">
                    <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <BarChart3Icon className="size-4" aria-hidden="true" />
                    </div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Indicadores
                    </span>
                  </div>
                  <h3 className="mt-4 text-xl font-bold tracking-tight text-foreground">
                    GMD, custo/@ e margem em leitura objetiva.
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    Indicadores prontos por lote e por fazenda, com alertas de
                    desvio antes do problema aparecer no caixa.
                  </p>
                  <div className="mt-5">
                    <VignetteIndicator />
                  </div>
                </article>
              </Reveal>

              {/* Costs */}
              <Reveal delay={140} className="md:col-span-3">
                <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border/70 bg-card p-6 transition lp-card-shadow hover:-translate-y-1 hover:lp-card-shadow-strong">
                  <div className="flex items-center gap-2">
                    <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <ReceiptTextIcon className="size-4" aria-hidden="true" />
                    </div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Custos por lote
                    </span>
                  </div>
                  <h3 className="mt-4 text-xl font-bold tracking-tight text-foreground">
                    Cada despesa amarrada ao animal certo.
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    Lance ração, vacina, sal e frete e descubra o custo real
                    antes de tomar a decisão de venda.
                  </p>
                  <div className="mt-5">
                    <VignetteCosts />
                  </div>
                </article>
              </Reveal>

              {/* Sales */}
              <Reveal delay={200} className="md:col-span-2">
                <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border/70 bg-card p-6 transition lp-card-shadow hover:-translate-y-1 hover:lp-card-shadow-strong">
                  <div className="flex items-center gap-2">
                    <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <HandshakeIcon className="size-4" aria-hidden="true" />
                    </div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Vendas
                    </span>
                  </div>
                  <h3 className="mt-4 text-xl font-bold tracking-tight text-foreground">
                    Vendas parciais e totais, com resultado claro.
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    Negociações registradas com preço, quantidade, saldo e
                    margem efetiva.
                  </p>
                  <div className="mt-5">
                    <VignetteSale />
                  </div>
                </article>
              </Reveal>

              {/* Multi-farm + result */}
              <Reveal delay={260} className="md:col-span-2">
                <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border/70 bg-card p-6 transition lp-card-shadow hover:-translate-y-1 hover:lp-card-shadow-strong">
                  <div className="flex items-center gap-2">
                    <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <ScaleIcon className="size-4" aria-hidden="true" />
                    </div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Resultado
                    </span>
                  </div>
                  <h3 className="mt-4 text-xl font-bold tracking-tight text-foreground">
                    Receita, custo e lucro no mesmo painel.
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    Saiba, em segundos, quanto cada lote rendeu de verdade.
                  </p>
                  <div className="mt-5">
                    <VignetteResult />
                  </div>
                </article>
              </Reveal>

              {/* Cashflow */}
              <Reveal delay={320} className="md:col-span-2">
                <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border/70 bg-card p-6 transition lp-card-shadow hover:-translate-y-1 hover:lp-card-shadow-strong">
                  <div className="flex items-center gap-2">
                    <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <CalendarIcon className="size-4" aria-hidden="true" />
                    </div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Fluxo de caixa
                    </span>
                  </div>
                  <h3 className="mt-4 text-xl font-bold tracking-tight text-foreground">
                    O que entra e o que sai, antes de acontecer.
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    Projeções com base nas vendas planejadas e nas despesas
                    recorrentes.
                  </p>
                  <div className="mt-5">
                    <VignetteCashflow />
                  </div>
                </article>
              </Reveal>
            </div>

            {/* Feature pills */}
            <Reveal delay={160}>
              <div className="mt-14 flex flex-wrap items-center justify-center gap-2">
                {featurePills.map((label) => (
                  <span
                    key={label}
                    className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground transition hover:border-primary/30 hover:text-foreground"
                  >
                    {label}
                  </span>
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        {/* ============================= WORKFLOW ============================= */}
        <section id="fluxo" className="relative scroll-mt-20 py-24 sm:py-32">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl">
              <Reveal>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-primary">
                  <span className="size-1.5 rounded-full bg-primary" />
                  Como funciona
                </span>
              </Reveal>
              <Reveal delay={80}>
                <h2 className="mt-5 text-3xl font-bold tracking-[-0.02em] text-foreground sm:text-5xl">
                  Quatro passos.
                  <span className="text-muted-foreground"> Um ciclo claro.</span>
                </h2>
              </Reveal>
              <Reveal delay={140}>
                <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                  Do cadastro inicial à venda, o AgroGest conecta cada ação ao
                  impacto financeiro real. Sem etapas pesadas.
                </p>
              </Reveal>
            </div>

            <div className="relative mt-16">
              {/* Connecting line (desktop) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-0 top-8 hidden h-px w-full bg-gradient-to-r from-transparent via-border to-transparent lg:block"
              />

              <div className="grid gap-12 lg:grid-cols-4 lg:gap-8">
                {workflowSteps.map((step, idx) => (
                  <Reveal key={step.step} delay={idx * 90}>
                    <div className="relative flex flex-col">
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <div className="flex size-16 items-center justify-center rounded-2xl border border-border bg-card font-mono text-lg font-bold tracking-tight text-foreground lp-card-shadow">
                            {step.step}
                          </div>
                          {idx < workflowSteps.length - 1 && (
                            <div
                              aria-hidden="true"
                              className="absolute -right-3 top-1/2 hidden -translate-y-1/2 lg:block"
                            >
                              <ArrowRightIcon className="size-4 text-muted-foreground/50" />
                            </div>
                          )}
                        </div>
                      </div>
                      <h3 className="mt-5 text-lg font-bold tracking-tight text-foreground">
                        {step.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {step.description}
                      </p>
                      <div className="mt-5">{step.vignette}</div>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ============================= FAQ ============================= */}
        <section id="faq" className="scroll-mt-20 py-24 sm:py-32">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-12 lg:grid-cols-[0.9fr_1.4fr]">
              <div>
                <Reveal>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-primary">
                    <span className="size-1.5 rounded-full bg-primary" />
                    Perguntas frequentes
                  </span>
                </Reveal>
                <Reveal delay={80}>
                  <h2 className="mt-5 text-3xl font-bold tracking-[-0.02em] text-foreground sm:text-4xl">
                    Tudo claro,
                    <br /> antes de começar.
                  </h2>
                </Reveal>
                <Reveal delay={140}>
                  <p className="mt-5 text-base leading-relaxed text-muted-foreground">
                    Outras dúvidas? Fale com a gente — respondemos em horas
                    úteis, com gente que entende de campo.
                  </p>
                </Reveal>
                <Reveal delay={200}>
                  <Link
                    href="/cadastro"
                    className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition hover:text-primary/80"
                  >
                    Criar conta e testar
                    <ArrowRightIcon className="size-3.5" aria-hidden="true" />
                  </Link>
                </Reveal>
              </div>

              <div>
                <Reveal>
                  <div className="divide-y divide-border/70 overflow-hidden rounded-2xl border border-border/70 bg-card lp-card-shadow">
                    {faqs.map((faq) => (
                      <details
                        key={faq.q}
                        className="group [&_summary::-webkit-details-marker]:hidden"
                      >
                        <summary className="flex cursor-pointer list-none items-start justify-between gap-6 px-5 py-5 transition hover:bg-muted/40 sm:px-6">
                          <span className="text-sm font-semibold text-foreground sm:text-base">
                            {faq.q}
                          </span>
                          <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition group-open:rotate-180 group-open:border-primary/30 group-open:bg-primary group-open:text-primary-foreground">
                            <PlusIcon
                              className="size-3.5 transition group-open:hidden"
                              aria-hidden="true"
                            />
                            <MinusIcon
                              className="hidden size-3.5 transition group-open:block"
                              aria-hidden="true"
                            />
                          </span>
                        </summary>
                        <div className="px-5 pb-5 text-sm leading-relaxed text-muted-foreground sm:px-6">
                          {faq.a}
                        </div>
                      </details>
                    ))}
                  </div>
                </Reveal>
              </div>
            </div>
          </div>
        </section>

        {/* ============================= FINAL CTA ============================= */}
        <section className="relative overflow-hidden py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Reveal>
              <div className="relative isolate overflow-hidden rounded-3xl bg-[#0c502f] px-6 py-16 text-white sm:px-12 sm:py-20 lg:px-16">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 lp-grid-bg-dark opacity-60 lp-fade-mask"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute right-[-12%] top-[-30%] size-[460px] rounded-full bg-[#ff6f1e]/22 blur-3xl"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-32 left-[-12%] size-[420px] rounded-full bg-[#00bf63]/18 blur-3xl"
                />

                <div className="relative mx-auto max-w-3xl text-center">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-white/80 backdrop-blur">
                    <ShieldCheckIcon className="size-3" aria-hidden="true" />
                    Cadastro sem cartão · suporte humano
                  </span>
                  <h2 className="mt-6 text-3xl font-bold leading-[1.05] tracking-[-0.02em] sm:text-5xl lg:text-6xl">
                    A gestão do campo,
                    <br /> finalmente{" "}
                    <span className="text-[#ffb07b]">em um só lugar</span>.
                  </h2>
                  <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-white/75 sm:text-lg">
                    Crie sua conta, traga seus dados e veja o resultado da
                    fazenda em uma leitura. Sem instalação, sem fricção.
                  </p>
                  <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
                    <Link
                      href="/cadastro"
                      className="group inline-flex h-12 items-center justify-center gap-1.5 rounded-lg bg-[#ff6f1e] px-6 text-sm font-semibold text-white shadow-lg shadow-black/30 transition hover:bg-[#e85f13] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0c502f]"
                    >
                      Criar conta agora
                      <ArrowRightIcon
                        className="size-4 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </Link>
                    <Link
                      href="/entrar"
                      className="inline-flex h-12 items-center justify-center rounded-lg border border-white/25 bg-white/5 px-5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0c502f]"
                    >
                      Entrar no painel
                    </Link>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      {/* ============================= FOOTER ============================= */}
      <footer className="border-t border-border/60 bg-background py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
            <div>
              <BrandMark className="h-8 w-auto" />
              <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
                AgroGest é a plataforma de gestão agropecuária feita para o
                produtor decidir com clareza.
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-foreground">
                Produto
              </p>
              <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
                <li>
                  <Link href="#produto" className="transition hover:text-foreground">
                    Módulos
                  </Link>
                </li>
                <li>
                  <Link href="#fluxo" className="transition hover:text-foreground">
                    Como funciona
                  </Link>
                </li>
                <li>
                  <Link href="#faq" className="transition hover:text-foreground">
                    Perguntas frequentes
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-foreground">
                Conta
              </p>
              <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
                <li>
                  <Link href="/entrar" className="transition hover:text-foreground">
                    Entrar
                  </Link>
                </li>
                <li>
                  <Link href="/cadastro" className="transition hover:text-foreground">
                    Criar conta
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-foreground">
                Recursos
              </p>
              <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
                <li>Documentação</li>
                <li>Suporte</li>
                <li>Status</li>
                <li>Política de privacidade</li>
              </ul>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-border/60 pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center">
            <p>
              &copy; {new Date().getFullYear()} AgroGest · Gestão que faz o
              campo avançar.
            </p>
            <p className="flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-success" />
              Feito para o produtor rural
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
