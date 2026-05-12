import Image from "next/image"
import Link from "next/link"

import { BrandMark } from "@/components/brand-mark"

type AuthLayoutProps = {
  children: React.ReactNode
}

export default function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="grid min-h-dvh bg-background lg:grid-cols-[minmax(0,1.05fr)_minmax(420px,0.95fr)]">
      <div className="relative hidden min-h-dvh overflow-hidden bg-primary text-primary-foreground lg:block">
        <Image
          alt="Produtor rural acompanhando um lote de gado ao amanhecer"
          className="object-cover"
          fill
          priority
          sizes="55vw"
          src="/auth-farm-hero.png"
        />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(12,80,47,0.92)_0%,rgba(12,80,47,0.62)_42%,rgba(12,80,47,0.12)_100%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.28)_0%,rgba(0,0,0,0.04)_46%,rgba(0,0,0,0.58)_100%)]" />

        <div className="relative z-10 flex min-h-dvh flex-col justify-between p-10 xl:p-14">
          <Link
            aria-label="AgroGest"
            className="inline-flex w-fit rounded-2xl border border-white/20 bg-white/95 px-4 py-3 shadow-2xl shadow-black/20"
            href="/dashboard"
          >
            <BrandMark className="h-20 w-auto" />
          </Link>

          <div className="max-w-xl">
            <div className="mb-6 inline-flex rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium uppercase tracking-[0.24em] text-white/80 backdrop-blur">
              Gestão agropecuária
            </div>
            <h1 className="font-heading text-4xl font-semibold leading-[1.05] tracking-tight xl:text-5xl">
              A fazenda no centro da decisão.
            </h1>
            <p className="mt-5 max-w-md text-base leading-7 text-white/75">
              Controle lotes, vendas e custos com uma visão clara da operação,
              do curral ao resultado financeiro.
            </p>
          </div>

          <div className="grid max-w-lg grid-cols-3 gap-3">
            {["Rebanho", "Custos", "Vendas"].map((item) => (
              <div
                className="rounded-lg border border-white/15 bg-white/10 px-4 py-3 text-sm font-medium text-white/90 shadow-2xl shadow-black/10 backdrop-blur"
                key={item}
              >
                {item}
              </div>
            ))}
          </div>
        </div>
      </div>

      <main className="flex min-h-dvh flex-col bg-[radial-gradient(circle_at_top_right,oklch(0.94_0.025_100)_0,transparent_34%),linear-gradient(180deg,oklch(0.988_0.005_100),oklch(0.965_0.014_108))] px-4 py-8 sm:px-6 lg:px-10">
        <div className="mx-auto flex w-full max-w-[430px] flex-1 flex-col justify-center gap-8">
          <div className="flex justify-center lg:hidden">
            <Link href="/dashboard">
              <BrandMark className="h-12 w-auto" />
            </Link>
          </div>
          {children}
        </div>
      </main>
    </div>
  )
}
