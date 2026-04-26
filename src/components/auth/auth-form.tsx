"use client"

import { useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { LoaderCircleIcon } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { createSupabaseBrowserClient } from "@/lib/supabase/client"

type AuthFormProps = {
  isSupabaseConfigured: boolean
  mode: "login" | "register"
}

function safeNextPath(value: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return "/dashboard"
  }

  return value
}

export function AuthForm({ isSupabaseConfigured, mode }: AuthFormProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSuccess(null)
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

    if (mode === "login") {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (signInError) {
        setError(signInError.message)
        setIsPending(false)
        return
      }

      router.replace(safeNextPath(searchParams.get("next")))
      router.refresh()
      return
    }

    const emailRedirectTo = `${window.location.origin}/dashboard`
    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo },
    })

    if (signUpError) {
      setError(signUpError.message)
      setIsPending(false)
      return
    }

    if (data.session) {
      router.replace("/dashboard")
      router.refresh()
      return
    }

    setSuccess("Conta criada. Verifique seu e-mail antes de entrar.")
    setIsPending(false)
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
      {success && (
        <Alert>
          <AlertTitle>Registro recebido</AlertTitle>
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="email">E-mail</FieldLabel>
          <Input autoComplete="email" id="email" name="email" required type="email" />
        </Field>
        <Field>
          <FieldLabel htmlFor="password">Senha</FieldLabel>
          <Input
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            id="password"
            minLength={8}
            name="password"
            required
            type="password"
          />
          {mode === "register" && (
            <FieldDescription>Use pelo menos 8 caracteres.</FieldDescription>
          )}
        </Field>
      </FieldGroup>
      <Button disabled={!isSupabaseConfigured || isPending} type="submit">
        {isPending && <LoaderCircleIcon data-icon="inline-start" />}
        {mode === "login" ? "Entrar" : "Criar conta"}
      </Button>
    </form>
  )
}

