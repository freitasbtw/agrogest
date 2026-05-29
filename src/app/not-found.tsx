import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium text-muted-foreground">Erro 404</p>
        <h1 className="text-lg font-semibold">Pagina nao encontrada</h1>
        <p className="max-w-md text-sm text-muted-foreground">
          A pagina que voce procura nao existe ou foi movida.
        </p>
      </div>
      <Link
        href="/dashboard"
        className={cn(buttonVariants({ size: "lg", variant: "default" }))}
      >
        Voltar ao inicio
      </Link>
    </div>
  )
}
