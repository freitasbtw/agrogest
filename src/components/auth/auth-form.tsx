"use client"

import { useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { LoaderCircleIcon } from "lucide-react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { createSupabaseBrowserClient } from "@/lib/supabase/client"

type AuthFormProps = {
  isSupabaseConfigured: boolean
}

function safeNextPath(value: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return "/dashboard"
  }

  return value
}

export function AuthForm({ isSupabaseConfigured }: AuthFormProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [error, setError] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setIsPending(true)

    const formData = new FormData(event.currentTarget)
    const email = String(formData.get("email") ?? "").trim()
    const password = String(formData.get("password") ?? "")
    const supabase = createSupabaseBrowserClient()

    if (supabase === null) {
      setError("Supabase nao configurado.")
      setIsPending(false)
      return
    }

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (signInError) {
      setError(signInError.message)
      setIsPending(false)
      return
    }

    toast.success("Bem-vindo! Sessao iniciada com sucesso.")
    router.replace(safeNextPath(searchParams.get("next")))
    router.refresh()
  }

  return (
    <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
      {!isSupabaseConfigured && (
        <Alert>
          <AlertTitle>Supabase pendente</AlertTitle>
          <AlertDescription>
            Configure as variaveis de ambiente antes de autenticar usuarios.
          </AlertDescription>
        </Alert>
      )}
      {error && (
        <Alert variant="destructive">
          <AlertTitle>Falha na autenticacao</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <FieldGroup className="gap-4">
        <Field>
          <FieldLabel htmlFor="email">E-mail</FieldLabel>
          <Input
            autoComplete="email"
            className="h-11"
            id="email"
            name="email"
            placeholder="voce@fazenda.com"
            required
            type="email"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="password">Senha</FieldLabel>
          <Input
            autoComplete="current-password"
            className="h-11"
            id="password"
            minLength={8}
            name="password"
            placeholder="Digite sua senha"
            required
            type="password"
          />
        </Field>
      </FieldGroup>
      <Button
        className="h-11 font-semibold"
        disabled={!isSupabaseConfigured || isPending}
        type="submit"
      >
        {isPending && <LoaderCircleIcon data-icon="inline-start" />}
        Acessar painel
      </Button>
    </form>
  )
}
