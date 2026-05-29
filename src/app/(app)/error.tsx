"use client"

import { useEffect } from "react"
import { RotateCcwIcon } from "lucide-react"

import { Button } from "@/components/ui/button"

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
      <div className="flex flex-col gap-2">
        <h1 className="text-lg font-semibold">Algo deu errado</h1>
        <p className="max-w-md text-sm text-muted-foreground">
          Não foi possível carregar esta página. Tente novamente; se o problema
          persistir, recarregue a aplicação.
        </p>
        {error.digest ? (
          <p className="text-xs text-muted-foreground">
            Código do erro: {error.digest}
          </p>
        ) : null}
      </div>
      <Button onClick={reset} size="lg" variant="outline">
        <RotateCcwIcon />
        Tentar novamente
      </Button>
    </div>
  )
}
