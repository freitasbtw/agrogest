import Link from "next/link"

import { BrandMark } from "@/components/brand-mark"

type AuthLayoutProps = {
  children: React.ReactNode
}

export default function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen">
      {/* Painel esquerdo — identidade da marca */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-primary p-12 text-primary-foreground lg:flex lg:w-[480px] lg:shrink-0">
        {/* Círculos decorativos */}
        <div className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-white/5" />
        <div className="pointer-events-none absolute -bottom-12 -left-12 size-48 rounded-full bg-white/5" />
        <div className="pointer-events-none absolute bottom-32 right-8 size-24 rounded-full bg-white/5" />

        <BrandMark className="relative h-10 w-auto brightness-0 invert" />

        <div className="relative flex flex-col gap-4">
          <blockquote className="font-heading text-3xl font-bold leading-tight">
            &quot;Gestao que faz o campo avancar&quot;
          </blockquote>
          <p className="text-base text-primary-foreground/70">
            Plataforma de gestao agropecuaria para produtores que buscam
            decisoes estrategicas com clareza e eficiencia.
          </p>
        </div>

        <p className="relative text-xs text-primary-foreground/40">
          © {new Date().getFullYear()} AgroGest. Todos os direitos reservados.
        </p>
      </div>

      {/* Painel direito — formulario */}
      <div className="flex flex-1 flex-col items-center justify-center bg-background px-4 py-10">
        <div className="flex w-full max-w-sm flex-col gap-8">
          {/* Logo visível somente no mobile */}
          <div className="flex justify-center lg:hidden">
            <Link href="/dashboard">
              <BrandMark className="h-10 w-auto" />
            </Link>
          </div>
          {children}
        </div>
      </div>
    </div>
  )
}
