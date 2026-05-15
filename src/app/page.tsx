import Image from "next/image"
import Link from "next/link"
import { DM_Sans } from "next/font/google"
import {
  ArrowRightIcon,
  BarChart3Icon,
  BeefIcon,
  Building2Icon,
  CheckCircle2Icon,
  HandshakeIcon,
  ReceiptTextIcon,
  ShieldCheckIcon,
} from "lucide-react"

import { BrandMark } from "@/components/brand-mark"

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
})

const productFeatures = [
  {
    name: "Rebanho e lotes",
    description:
      "Cadastre animais e lotes, acompanhe saldos, perdas e movimentações sem depender de planilhas soltas.",
    icon: BeefIcon,
  },
  {
    name: "Custos por lote",
    description:
      "Centralize despesas e entenda quanto cada lote realmente custa antes de tomar uma decisão de venda.",
    icon: ReceiptTextIcon,
  },
  {
    name: "Vendas com contexto",
    description:
      "Registre negociações parciais ou totais e acompanhe preço, quantidade vendida, saldo e resultado.",
    icon: HandshakeIcon,
  },
  {
    name: "Indicadores de gestão",
    description:
      "Veja ciclos, margens e sinais importantes em uma leitura rápida, objetiva e pronta para ação.",
    icon: BarChart3Icon,
  },
  {
    name: "Fazendas organizadas",
    description:
      "Separe propriedades e mantenha a gestão estruturada mesmo quando a operação cresce.",
    icon: Building2Icon,
  },
  {
    name: "Histórico seguro",
    description:
      "Mantenha dados importantes rastreáveis para consultar decisões, ajustes e evolução da produção.",
    icon: ShieldCheckIcon,
  },
]

const softwarePromises = [
  {
    title: "Dados do campo em um só lugar",
    text: "O AgroGest organiza informações que normalmente ficam espalhadas entre cadernos, conversas e planilhas.",
  },
  {
    title: "Decisão rápida e estratégica",
    text: "A proposta do produto é transformar dados complexos em uma leitura simples para decidir com mais segurança.",
  },
  {
    title: "Tecnologia sem perder a rotina rural",
    text: "A experiência foi pensada para produtores de todos os portes, com linguagem clara e uso prático no dia a dia.",
  },
]

const managementFlow = [
  "Cadastre fazendas, animais e lotes",
  "Registre despesas, perdas e movimentações",
  "Acompanhe indicadores e ciclos por lote",
  "Venda com visão de custo, saldo e resultado",
]

export default function HomePage() {
  return (
    <div
      className={`${dmSans.variable} flex min-h-screen flex-col bg-background font-[var(--font-dm-sans)] text-foreground selection:bg-primary/25`}
    >
      <header className="sticky top-0 z-50 w-full border-b border-border/60 bg-background/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" aria-label="AgroGest">
            <BrandMark className="h-9 w-auto" />
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-semibold text-muted-foreground md:flex">
            <Link className="transition hover:text-foreground" href="#desafio">
              Desafio
            </Link>
            <Link className="transition hover:text-foreground" href="#produto">
              Produto
            </Link>
            <Link className="transition hover:text-foreground" href="#gestao">
              Gestão
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-sm font-semibold text-muted-foreground transition hover:text-foreground"
            >
              Entrar
            </Link>
            <Link
              href="/register"
              className="inline-flex h-9 items-center justify-center rounded-[8px] bg-primary px-4 text-sm font-bold text-primary-foreground shadow-sm transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              Criar conta
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="relative isolate min-h-[78svh] overflow-hidden bg-[#082d1d] text-white">
          <Image
            alt="Produtor rural usando um painel digital de gestão agropecuária com rebanho ao fundo"
            className="absolute inset-0 z-0 h-full w-full object-cover"
            fill
            priority
            sizes="100vw"
            src="/landing-hero-agrogest.png"
          />
          <div className="absolute inset-0 z-[1] bg-[linear-gradient(180deg,rgba(5,34,22,0.84)_0%,rgba(5,34,22,0.66)_52%,rgba(5,34,22,0.78)_100%)] md:bg-[linear-gradient(90deg,rgba(5,34,22,0.74)_0%,rgba(5,34,22,0.52)_35%,rgba(5,34,22,0.14)_66%,rgba(5,34,22,0)_100%)]" />
          <div className="relative z-[2] mx-auto flex min-h-[78svh] max-w-7xl items-center px-4 py-16 sm:px-6 lg:px-8">
            <div className="max-w-3xl">
              <h1 className="text-5xl font-black leading-none tracking-normal sm:text-7xl lg:text-8xl">
                AgroGest
              </h1>
              <p className="mt-5 max-w-2xl text-3xl font-bold leading-tight text-[#ffb07b] sm:text-5xl">
                Gestão agropecuária simples para decidir melhor
              </p>
              <p className="mt-7 max-w-2xl text-lg leading-8 text-white/86 sm:text-xl">
                Controle rebanho, lotes, despesas e vendas em uma plataforma
                prática e confiável, feita para transformar a rotina do campo
                em decisões claras e estratégicas.
              </p>
              <div className="mt-10 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/register"
                  className="inline-flex h-12 items-center justify-center rounded-[8px] bg-[#ff6f1e] px-6 text-sm font-black text-white shadow-lg shadow-black/20 transition hover:bg-[#e85f13] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#082d1d]"
                >
                  Começar agora
                  <ArrowRightIcon className="ml-2 size-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex h-12 items-center justify-center rounded-[8px] border border-white/45 px-6 text-sm font-bold text-white transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#082d1d]"
                >
                  Acessar painel
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section id="desafio" className="bg-background py-20 sm:py-24">
          <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-[0.85fr_1.15fr] lg:px-8">
            <div>
              <p className="text-sm font-black uppercase tracking-[0.18em] text-primary">
                O desafio
              </p>
              <h2 className="mt-4 max-w-xl text-4xl font-black tracking-normal text-foreground sm:text-5xl">
                A gestão do campo precisa ser tão prática quanto a rotina exige.
              </h2>
            </div>
            <div className="space-y-6 text-lg leading-8 text-muted-foreground">
              <p>
                Muitos produtores enfrentam dificuldade para organizar
                informações, controlar produção e tomar decisões rápidas. O
                resultado é uma operação mais cansativa e com menos clareza
                sobre custos, desempenho e vendas.
              </p>
              <p>
                O AgroGest nasceu para simplificar esse processo: conectar
                tecnologia e agropecuária em uma ferramenta acessível, moderna e
                focada no que ajuda o produtor a agir com segurança.
              </p>
            </div>
          </div>

          <div className="mx-auto mt-14 grid max-w-7xl gap-4 px-4 sm:px-6 md:grid-cols-3 lg:px-8">
            {softwarePromises.map((promise) => (
              <article
                className="rounded-[8px] border border-border bg-card p-6 shadow-sm"
                key={promise.title}
              >
                <CheckCircle2Icon className="size-6 text-primary" aria-hidden="true" />
                <h3 className="mt-5 text-xl font-black text-card-foreground">
                  {promise.title}
                </h3>
                <p className="mt-3 text-sm leading-7 text-muted-foreground">
                  {promise.text}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section id="produto" className="border-y border-border bg-[#f4f8f5] py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-end">
              <div>
                <p className="text-sm font-black uppercase tracking-[0.18em] text-primary">
                  Produto de gestão
                </p>
                <h2 className="mt-4 max-w-2xl text-4xl font-black tracking-normal text-foreground sm:text-5xl">
                  Da lida ao resultado financeiro, tudo em uma visão prática.
                </h2>
              </div>
              <p className="max-w-2xl text-lg leading-8 text-muted-foreground lg:justify-self-end">
                O foco do AgroGest é dar controle operacional e financeiro para
                produtores rurais de todos os portes, sem transformar a gestão
                em burocracia.
              </p>
            </div>

            <div className="mt-14 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {productFeatures.map((feature) => (
                <article
                  className="group rounded-[8px] border border-[#dbe7de] bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                  key={feature.name}
                >
                  <div className="flex size-11 items-center justify-center rounded-[8px] bg-primary text-primary-foreground">
                    <feature.icon className="size-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-5 text-xl font-black text-foreground">
                    {feature.name}
                  </h3>
                  <p className="mt-3 text-sm leading-7 text-muted-foreground">
                    {feature.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="gestao" className="bg-background py-20 sm:py-24">
          <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-[1fr_1fr] lg:items-center lg:px-8">
            <div>
              <p className="text-sm font-black uppercase tracking-[0.18em] text-primary">
                Como funciona
              </p>
              <h2 className="mt-4 max-w-xl text-4xl font-black tracking-normal text-foreground sm:text-5xl">
                Um fluxo simples para transformar dados em decisão.
              </h2>
              <p className="mt-6 max-w-2xl text-lg leading-8 text-muted-foreground">
                A plataforma acompanha o ciclo da produção: entrada dos animais,
                custos, indicadores e venda. Assim, cada ação fica conectada ao
                impacto real no resultado da fazenda.
              </p>
            </div>

            <div className="rounded-[8px] border border-border bg-[#0c502f] p-3 shadow-xl shadow-primary/10">
              <div className="rounded-[6px] bg-white p-5">
                <div className="flex items-center justify-between border-b border-border pb-4">
                  <div>
                    <p className="text-xs font-black uppercase tracking-[0.16em] text-primary">
                      Ciclo de gestão
                    </p>
                    <h3 className="mt-1 text-2xl font-black text-foreground">
                      Do cadastro à venda
                    </h3>
                  </div>
                  <div className="hidden h-10 items-center rounded-[8px] bg-[#ff6f1e] px-4 text-sm font-black text-white sm:flex">
                    Resultado claro
                  </div>
                </div>

                <ol className="mt-6 space-y-3">
                  {managementFlow.map((item, index) => (
                    <li
                      className="flex items-center gap-4 rounded-[8px] border border-[#dbe7de] bg-[#f7faf7] p-4 text-sm font-bold text-foreground"
                      key={item}
                    >
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-black text-primary-foreground">
                        {index + 1}
                      </span>
                      {item}
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-[#0c502f] py-20 text-white sm:py-24">
          <div className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
            <h2 className="text-4xl font-black tracking-normal sm:text-5xl">
              Gestão que faz o campo avançar.
            </h2>
            <p className="mx-auto mt-6 max-w-3xl text-lg leading-8 text-white/78">
              Saia da gestão espalhada e coloque rebanho, custos, vendas e
              indicadores em uma plataforma pensada para o produtor rural.
            </p>
            <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                href="/register"
                className="inline-flex h-12 items-center justify-center rounded-[8px] bg-[#ff6f1e] px-6 text-sm font-black text-white transition hover:bg-[#e85f13] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0c502f]"
              >
                Criar conta
                <ArrowRightIcon className="ml-2 size-4" aria-hidden="true" />
              </Link>
              <Link
                href="/login"
                className="inline-flex h-12 items-center justify-center rounded-[8px] border border-white/35 px-6 text-sm font-bold text-white transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0c502f]"
              >
                Entrar no painel
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-background py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8">
          <BrandMark className="h-7 w-auto opacity-80" />
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
            <span>&copy; {new Date().getFullYear()} AgroGest.</span>
            <span>Gestão que faz o campo avançar.</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
