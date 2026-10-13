"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { LogOutIcon, LoaderCircleIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { createSupabaseBrowserClient } from "@/lib/supabase/client"

type LogoutButtonProps = {
  className?: string
  iconOnly?: boolean
  variant?: "outline" | "ghost"
}

export function LogoutButton({ className, iconOnly, variant = "outline" }: LogoutButtonProps) {
  const router = useRouter()
  const [isPending, setIsPending] = useState(false)

  async function handleLogout() {
    setIsPending(true)
    const supabase = createSupabaseBrowserClient()

    if (supabase !== null) {
      await supabase.auth.signOut()
    }

    toast.success("Sessao encerrada com sucesso.")
    router.replace("/entrar")
    router.refresh()
  }

  if (iconOnly) {
    return (
      <Button
        className={className}
        disabled={isPending}
        onClick={handleLogout}
        size="icon"
        type="button"
        variant={variant}
      >
        {isPending ? (
          <LoaderCircleIcon aria-label="Saindo..." className="animate-spin" />
        ) : (
          <LogOutIcon aria-label="Sair" />
        )}
      </Button>
    )
  }

  return (
    <Button
      className={className}
      disabled={isPending}
      onClick={handleLogout}
      type="button"
      variant={variant}
    >
      {isPending ? (
        <LoaderCircleIcon className="animate-spin" data-icon="inline-start" />
      ) : (
        <LogOutIcon data-icon="inline-start" />
      )}
      Sair
    </Button>
  )
}
