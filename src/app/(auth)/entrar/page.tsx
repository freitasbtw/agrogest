import Link from "next/link"
import { Suspense } from "react"

import { AuthForm } from "@/components/auth/auth-form"
import { Skeleton } from "@/components/ui/skeleton"
import { getSupabaseRuntimeConfig } from "@/lib/supabase/config"

export default function LoginPage() {
  const isSupabaseConfigured = getSupabaseRuntimeConfig() !== null

  return (
    <div className="flex flex-col gap-7">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-[-0.02em] text-foreground">
          Entrar na sua conta
        </h1>
        <p className="text-sm leading-6 text-muted-foreground">
          Continue para acompanhar lotes, vendas e custos da propriedade.
        </p>
      </header>

      <Suspense fallback={<Skeleton className="h-44 w-full" />}>
        <AuthForm isSupabaseConfigured={isSupabaseConfigured} />
      </Suspense>

      <p className="text-center text-sm text-muted-foreground">
        Ainda não tem conta?{" "}
        <Link
          className="font-semibold text-foreground underline-offset-4 hover:underline"
          href="/cadastro"
        >
          Criar conta
        </Link>
      </p>
    </div>
  )
}
