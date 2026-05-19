"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { CheckIcon, LoaderCircleIcon } from "lucide-react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { apiErrorMessage, readResponseJson } from "@/lib/client/api"

type InvitationAcceptCardProps = {
  token: string
  userEmail: string
}

export function InvitationAcceptCard({
  token,
  userEmail,
}: InvitationAcceptCardProps) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)

  async function acceptInvitation() {
    setError(null)
    setIsPending(true)

    try {
      const response = await fetch("/api/farm-invitations/accept", {
        body: JSON.stringify({ token }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      })
      const body = await readResponseJson(response)

      if (!response.ok) {
        const message = apiErrorMessage(body, "Nao foi possivel aceitar o convite.")
        setError(message)
        toast.error(message)
        return
      }

      toast.success("Convite aceito. A fazenda ja esta disponivel.")
      router.replace("/dashboard")
      router.refresh()
    } catch {
      const message = "Nao foi possivel conectar ao servidor."
      setError(message)
      toast.error(message)
    } finally {
      setIsPending(false)
    }
  }

  return (
    <Card className="w-full max-w-md shadow-sm">
      <CardHeader>
        <CardTitle>Convite para fazenda</CardTitle>
        <CardDescription>
          Voce esta conectado como {userEmail}. Aceite para liberar o acesso
          nesta conta.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {error ? (
          <Alert variant="destructive">
            <AlertTitle>Convite nao aceito</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : (
          <Alert>
            <AlertTitle>Acesso por convite</AlertTitle>
            <AlertDescription>
              O link sera validado antes de adicionar sua conta como membro da
              fazenda.
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
      <CardFooter className="justify-end">
        <Button disabled={isPending} onClick={acceptInvitation} type="button">
          {isPending ? (
            <LoaderCircleIcon data-icon="inline-start" />
          ) : (
            <CheckIcon data-icon="inline-start" />
          )}
          Aceitar convite
        </Button>
      </CardFooter>
    </Card>
  )
}
