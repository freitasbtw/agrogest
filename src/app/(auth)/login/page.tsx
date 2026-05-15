import Link from "next/link"
import { Suspense } from "react"

import { AuthForm } from "@/components/auth/auth-form"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { getSupabaseRuntimeConfig } from "@/lib/supabase/config"

export default function LoginPage() {
  const isSupabaseConfigured = getSupabaseRuntimeConfig() !== null

  return (
    <Card className="overflow-hidden border-border bg-card shadow-sm">
      <CardHeader className="gap-3 pb-5">
        <div className="space-y-2">
          <CardTitle className="text-2xl font-semibold tracking-tight">
            Entrar no AgroGest
          </CardTitle>
          <CardDescription className="text-sm leading-6">
            Continue para acompanhar lotes, vendas e custos da propriedade.
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <Suspense fallback={<Skeleton className="h-44 w-full" />}>
          <AuthForm isSupabaseConfigured={isSupabaseConfigured} />
        </Suspense>
      </CardContent>
      <CardFooter className="justify-center gap-1.5 text-sm text-muted-foreground">
        <span>Ainda não tem conta?</span>
        <Link
          className="font-medium text-primary underline-offset-4 hover:underline"
          href="/register"
        >
          Criar conta
        </Link>
      </CardFooter>
    </Card>
  )
}
