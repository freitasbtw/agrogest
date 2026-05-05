"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  DatabaseIcon,
  LoaderCircleIcon,
  Trash2Icon,
  UserIcon,
} from "lucide-react"
import { toast } from "sonner"

import { ProfileForm } from "@/components/settings/profile-form"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"

function DangerZoneTab() {
  const router = useRouter()
  const [confirmed, setConfirmed] = useState(false)
  const [isPending, setIsPending] = useState(false)
  const [error, setError] = useState<null | string>(null)

  async function handleClear() {
    if (!confirmed) return
    setError(null)
    setIsPending(true)

    try {
      const response = await fetch("/api/user-data", { method: "DELETE" })

      if (!response.ok) {
        const body = await response.json().catch(() => ({}))
        const message =
          (body as { error?: string }).error ?? "Nao foi possivel limpar os dados."
        setError(message)
        toast.error(message)
        return
      }

      toast.success("Todos os dados foram removidos com sucesso.")
      router.push("/dashboard")
      router.refresh()
    } catch {
      const message = "Erro ao conectar com o servidor."
      setError(message)
      toast.error(message)
    } finally {
      setIsPending(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Zona de perigo</CardTitle>
          <CardDescription>
            Acoes irreversiveis que afetam permanentemente os dados da sua conta.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4">
            <p className="text-sm font-medium text-destructive">
              Limpar todos os dados
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Remove permanentemente todas as fazendas, animais, lotes,
              despesas, vendas, baixas e logs de auditoria da sua conta. Esta
              acao nao pode ser desfeita.
            </p>
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertTitle>Erro ao limpar dados</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="flex items-start gap-3">
            <Checkbox
              checked={confirmed}
              id="confirm-clear"
              onCheckedChange={(v) => setConfirmed(v === true)}
            />
            <label
              className="cursor-pointer text-sm text-muted-foreground leading-snug"
              htmlFor="confirm-clear"
            >
              Entendo que esta acao e irreversivel e que todos os meus dados
              serao excluidos permanentemente.
            </label>
          </div>

          <div className="flex justify-end">
            <Button
              disabled={!confirmed || isPending}
              onClick={handleClear}
              type="button"
              variant="destructive"
            >
              {isPending ? (
                <LoaderCircleIcon
                  aria-hidden="true"
                  className="animate-spin"
                  data-icon="inline-start"
                />
              ) : (
                <Trash2Icon aria-hidden="true" data-icon="inline-start" />
              )}
              Limpar todos os dados
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export function AccountManager({ userEmail }: { userEmail: string }) {
  return (
    <Tabs defaultValue="profile">
      <TabsList className="mb-2 w-full justify-start sm:w-fit">
        <TabsTrigger value="profile">
          <UserIcon data-icon="inline-start" />
          Perfil
        </TabsTrigger>
        <TabsTrigger value="data">
          <DatabaseIcon data-icon="inline-start" />
          Dados
        </TabsTrigger>
      </TabsList>

      <TabsContent value="profile">
        <ProfileForm userEmail={userEmail} />
      </TabsContent>

      <TabsContent value="data">
        <DangerZoneTab />
      </TabsContent>
    </Tabs>
  )
}
