"use client"

import { useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { EyeIcon, EyeOffIcon, LoaderCircleIcon, LockIcon, MailIcon } from "lucide-react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldError,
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
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({})
  const [isPending, setIsPending] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setFieldErrors({})
    setIsPending(true)

    const formData = new FormData(event.currentTarget)
    const email = String(formData.get("email") ?? "").trim()
    const password = String(formData.get("password") ?? "")

    const newFieldErrors: { email?: string; password?: string } = {}
    
    if (!email) {
      newFieldErrors.email = "Por favor, digite seu e-mail."
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newFieldErrors.email = "Por favor, digite um e-mail válido."
    }
    
    if (!password) {
      newFieldErrors.password = "A senha é obrigatória."
    } else if (password.length < 8) {
      newFieldErrors.password = "A senha deve conter no mínimo 8 caracteres."
    }

    if (Object.keys(newFieldErrors).length > 0) {
      setFieldErrors(newFieldErrors)
      setIsPending(false)
      return
    }

    const supabase = createSupabaseBrowserClient()

    if (supabase === null) {
      setError("Supabase não configurado.")
      setIsPending(false)
      return
    }

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (signInError) {
      setError(
        signInError.message === "Invalid login credentials"
          ? "E-mail ou senha incorretos."
          : "Ocorreu um erro ao tentar acessar a conta. Tente novamente."
      )
      setIsPending(false)
      return
    }

    toast.success("Bem-vindo! Sessão iniciada com sucesso.")
    router.replace(safeNextPath(searchParams.get("next")))
    router.refresh()
  }

  return (
    <form className="flex flex-col gap-5" onSubmit={handleSubmit} noValidate>
      {!isSupabaseConfigured && (
        <Alert>
          <AlertTitle>Supabase pendente</AlertTitle>
          <AlertDescription>
            Configure as variáveis de ambiente antes de autenticar usuários.
          </AlertDescription>
        </Alert>
      )}
      {error && (
        <Alert variant="destructive">
          <AlertTitle>Falha na autenticação</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <FieldGroup className="gap-4">
        <Field data-invalid={!!fieldErrors.email}>
          <FieldLabel htmlFor="email">E-mail</FieldLabel>
          <div className="relative">
            <MailIcon className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground group-data-[invalid=true]:text-destructive" />
            <Input
              autoComplete="email"
              className="h-11 pl-10 data-[invalid=true]:border-destructive data-[invalid=true]:focus-visible:ring-destructive"
              id="email"
              name="email"
              placeholder="voce@fazenda.com"
              type="email"
              data-invalid={!!fieldErrors.email}
              aria-invalid={!!fieldErrors.email}
            />
          </div>
          {fieldErrors.email && <FieldError>{fieldErrors.email}</FieldError>}
        </Field>
        <Field data-invalid={!!fieldErrors.password}>
          <FieldLabel htmlFor="password">Senha</FieldLabel>
          <div className="relative">
            <LockIcon className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground group-data-[invalid=true]:text-destructive" />
            <Input
              autoComplete="current-password"
              className="h-11 px-10 data-[invalid=true]:border-destructive data-[invalid=true]:focus-visible:ring-destructive"
              id="password"
              name="password"
              placeholder="Digite sua senha"
              type={showPassword ? "text" : "password"}
              data-invalid={!!fieldErrors.password}
              aria-invalid={!!fieldErrors.password}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground focus:outline-none group-data-[invalid=true]:text-destructive"
              aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
            >
              {showPassword ? (
                <EyeIcon className="size-4" />
              ) : (
                <EyeOffIcon className="size-4" />
              )}
            </button>
          </div>
          {fieldErrors.password && (
            <FieldError>{fieldErrors.password}</FieldError>
          )}
        </Field>
      </FieldGroup>
      <Button
        className="h-12 text-sm font-semibold"
        disabled={!isSupabaseConfigured || isPending}
        type="submit"
      >
        {isPending && <LoaderCircleIcon data-icon="inline-start" />}
        Acessar painel
      </Button>
    </form>
  )
}
