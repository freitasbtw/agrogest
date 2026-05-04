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
    <Card className="shadow-sm">
      <CardHeader className="pb-4">
        <CardTitle className="text-xl">Entrar na sua conta</CardTitle>
        <CardDescription>
          Acesse o painel de gestao da sua propriedade.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Suspense fallback={<Skeleton className="h-44 w-full" />}>
          <AuthForm isSupabaseConfigured={isSupabaseConfigured} />
        </Suspense>
      </CardContent>
      <CardFooter className="justify-center gap-1.5 text-sm text-muted-foreground">
        <span>Ainda nao tem conta?</span>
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
