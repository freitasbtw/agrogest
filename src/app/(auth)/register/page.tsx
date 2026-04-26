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

export default function RegisterPage() {
  const isSupabaseConfigured = getSupabaseRuntimeConfig() !== null

  return (
    <Card>
      <CardHeader>
        <CardTitle>Criar conta</CardTitle>
        <CardDescription>Registre sua equipe para comecar o controle agropecuario.</CardDescription>
      </CardHeader>
      <CardContent>
        <Suspense fallback={<Skeleton className="h-48 w-full" />}>
          <AuthForm isSupabaseConfigured={isSupabaseConfigured} mode="register" />
        </Suspense>
      </CardContent>
      <CardFooter className="justify-center gap-2 text-sm text-muted-foreground">
        <span>Ja tem conta?</span>
        <Link className="font-medium text-primary underline-offset-4 hover:underline" href="/login">
          Entrar
        </Link>
      </CardFooter>
    </Card>
  )
}
