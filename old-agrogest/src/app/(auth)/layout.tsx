import Image from "next/image"
import Link from "next/link"
import { CheckIcon } from "lucide-react"

import { BrandMark } from "@/components/brand-mark"
import { ThemeToggle } from "@/components/theme-toggle"

type AuthLayoutProps = {
  children: React.ReactNode
}

const HIGHLIGHTS = [
  "Rebanho, lotes e custos em um lugar",
  "Indicadores e margem em tempo real",
  "Funciona offline e sincroniza depois",
]

export default function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="grid min-h-dvh bg-background lg:grid-cols-[minmax(0,1.05fr)_minmax(440px,0.95fr)]">
      {/* LEFT — branded image panel */}
      <aside className="relative hidden min-h-dvh overflow-hidden lg:block">
        <Image
          alt="Produtor rural acompanhando lotes e indicadores da fazenda"
          className="object-cover"
          fill
          priority
          sizes="55vw"
          src="/landing-hero-agrogest-v2.png"
        />
        {/* Dark overlay so white copy stands out */}
        <div aria-hidden="true" className="absolute inset-0 bg-black/55" />

        <div className="relative z-10 flex min-h-dvh flex-col justify-between p-10 xl:p-14">
          <Link aria-label="AgroGest" className="inline-flex w-fit" href="/">
            <BrandMark className="h-10 w-auto" onDark />
          </Link>

          <div className="max-w-xl">
            <h1 className="text-4xl font-bold leading-[1.05] tracking-[-0.02em] text-white xl:text-5xl">
              A fazenda no centro da decisão.
            </h1>
            <p className="mt-5 max-w-md text-base leading-7 text-white/80">
              Controle lotes, vendas e custos com uma visão clara da operação —
              do curral ao resultado financeiro.
            </p>

            <ul className="mt-8 space-y-3">
              {HIGHLIGHTS.map((item) => (
                <li
                  className="flex items-start gap-3 text-sm text-white/90"
                  key={item}
                >
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-white/15 ring-1 ring-inset ring-white/25">
                    <CheckIcon
                      className="size-3 text-white"
                      aria-hidden="true"
                    />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <p className="text-xs text-white/60">
            &copy; {new Date().getFullYear()} AgroGest · Gestão que faz o campo
            avançar.
          </p>
        </div>
      </aside>

      {/* RIGHT — form panel */}
      <main className="relative flex min-h-dvh flex-col bg-background px-4 py-10 sm:px-6 lg:px-10">
        <div className="absolute right-4 top-4 z-10 sm:right-6 lg:right-8">
          <ThemeToggle variant="button" />
        </div>
        <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center gap-8">
          <div className="flex justify-center lg:hidden">
            <Link href="/">
              <BrandMark className="h-10 w-auto" />
            </Link>
          </div>
          {children}
        </div>
      </main>
    </div>
  )
}
