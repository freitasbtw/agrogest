"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import {
  AlertCircleIcon,
  CalendarIcon,
  CheckIcon,
  LoaderCircleIcon,
  LogOutIcon,
  MailIcon,
  MapPinIcon,
  SproutIcon,
  TractorIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { apiErrorMessage, readResponseJson } from "@/lib/client/api"
import {
  farmPermissionLabels,
  type FarmPermissionScope,
} from "@/lib/domain/farm-permissions"
import { cultureTypeLabels } from "@/lib/schemas/agro"
import { createSupabaseBrowserClient } from "@/lib/supabase/client"
import type { CultureType } from "@/lib/supabase/database.types"

type InvitationAcceptCardProps = {
  token: string
  userEmail: string
}

type PreviewInvitation = {
  id: string
  invited_email: string
  status: string
  expires_at: string
  created_at: string
  revoked_at: string | null
  read_permissions: string[]
  write_permissions: string[]
}

type PreviewFarm = {
  id: string
  name: string
  location: string
  culture_type: CultureType
  area_hectares: number
  created_at: string
}

type PreviewInviter = {
  name: string | null
  email: string | null
}

type InvitationPreview = {
  invitation: PreviewInvitation
  farm: PreviewFarm | null
  inviter: PreviewInviter | null
}

function formatArea(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: 2,
  }).format(value)
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(value))
}

function formatShortDate(value: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    month: "short",
    year: "numeric",
  }).format(new Date(value))
}

function getInitials(name: string | null, email: string | null): string {
  const source = (name ?? email ?? "").trim()
  if (!source) return "?"
  const parts = source.split(/\s+/).filter(Boolean)
  if (parts.length === 1) {
    return parts[0]!.slice(0, 2).toUpperCase()
  }
  return (parts[0]![0]! + parts[parts.length - 1]![0]!).toUpperCase()
}

function isFarmPermissionScope(value: string): value is FarmPermissionScope {
  return value in farmPermissionLabels
}

export function InvitationAcceptCard({
  token,
  userEmail,
}: InvitationAcceptCardProps) {
  const router = useRouter()
  const [preview, setPreview] = useState<InvitationPreview | null>(null)
  const [previewError, setPreviewError] = useState<string | null>(null)
  const [isLoadingPreview, setIsLoadingPreview] = useState(true)
  const [acceptError, setAcceptError] = useState<string | null>(null)
  const [isAccepting, setIsAccepting] = useState(false)
  const [isExpired, setIsExpired] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function loadPreview() {
      setIsLoadingPreview(true)
      setPreviewError(null)

      try {
        const response = await fetch(
          `/api/farm-invitations/preview?token=${encodeURIComponent(token)}`
        )
        const body = await readResponseJson(response)

        if (cancelled) return

        if (!response.ok) {
          setPreviewError(
            apiErrorMessage(body, "Nao foi possivel carregar o convite.")
          )
          return
        }

        const data = body as { preview?: InvitationPreview }
        const fetched = data.preview ?? null
        setPreview(fetched)
        setIsExpired(
          fetched
            ? new Date(fetched.invitation.expires_at).getTime() < Date.now()
            : false
        )
      } catch {
        if (!cancelled) {
          setPreviewError("Nao foi possivel conectar ao servidor.")
        }
      } finally {
        if (!cancelled) {
          setIsLoadingPreview(false)
        }
      }
    }

    loadPreview()

    return () => {
      cancelled = true
    }
  }, [token])

  const readScopes = useMemo(
    () =>
      (preview?.invitation.read_permissions ?? []).filter(
        isFarmPermissionScope
      ),
    [preview]
  )

  const writeScopes = useMemo(
    () =>
      (preview?.invitation.write_permissions ?? []).filter(
        isFarmPermissionScope
      ),
    [preview]
  )

  const writeSet = useMemo(() => new Set(writeScopes), [writeScopes])

  const invitation = preview?.invitation
  const isRevoked = invitation?.revoked_at !== null && invitation !== undefined
  const isAccepted = invitation?.status === "accepted"
  const emailMismatch =
    invitation !== undefined &&
    invitation.invited_email.toLowerCase() !== userEmail.toLowerCase()
  const blockingReason = isAccepted
    ? "Este convite ja foi aceito."
    : isRevoked
      ? "Este convite foi revogado pelo dono da fazenda."
      : isExpired
        ? "Este convite expirou. Peça um novo link para o dono da fazenda."
        : emailMismatch
          ? `Este convite foi enviado para ${invitation?.invited_email}. Voce esta conectado como ${userEmail}.`
          : null

  async function acceptInvitation() {
    setAcceptError(null)
    setIsAccepting(true)

    try {
      const response = await fetch("/api/farm-invitations/accept", {
        body: JSON.stringify({ token }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      })
      const body = await readResponseJson(response)

      if (!response.ok) {
        const message = apiErrorMessage(body, "Nao foi possivel aceitar o convite.")
        setAcceptError(message)
        toast.error(message)
        return
      }

      toast.success("Convite aceito. A fazenda ja esta disponivel.")
      router.replace("/dashboard")
      router.refresh()
    } catch {
      const message = "Nao foi possivel conectar ao servidor."
      setAcceptError(message)
      toast.error(message)
    } finally {
      setIsAccepting(false)
    }
  }

  async function signOutAndRetry() {
    try {
      const supabase = createSupabaseBrowserClient()
      if (supabase) {
        await supabase.auth.signOut()
      }
    } finally {
      router.replace(`/login?next=/convites/${encodeURIComponent(token)}`)
    }
  }

  if (isLoadingPreview) {
    return (
      <Card className="w-full max-w-lg shadow-sm">
        <CardHeader>
          <Skeleton className="h-5 w-32" />
          <Skeleton className="mt-2 h-4 w-48" />
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-16 w-full" />
        </CardContent>
      </Card>
    )
  }

  if (previewError || !preview) {
    return (
      <Card className="w-full max-w-lg shadow-sm">
        <CardHeader>
          <div className="flex items-center gap-2">
            <AlertCircleIcon
              aria-hidden="true"
              className="size-5 text-destructive"
            />
            <h2 className="text-lg font-semibold">Convite indisponivel</h2>
          </div>
        </CardHeader>
        <CardContent>
          <Alert variant="destructive">
            <AlertTitle>Nao foi possivel carregar o convite</AlertTitle>
            <AlertDescription>
              {previewError ?? "Convite nao encontrado."}
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    )
  }

  const farm = preview.farm
  const inviter = preview.inviter

  return (
    <Card className="w-full max-w-lg shadow-sm">
      <CardHeader className="gap-4">
        <div className="flex items-start gap-3">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-base font-semibold text-primary">
            {getInitials(inviter?.name ?? null, inviter?.email ?? null)}
          </div>
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              Convite de
            </p>
            <p className="truncate text-base font-semibold">
              {inviter?.name?.trim() || inviter?.email || "Dono da fazenda"}
            </p>
            {inviter?.name && inviter.email && (
              <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                <MailIcon aria-hidden="true" className="size-3" />
                {inviter.email}
              </p>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-5">
        {farm ? (
          <div className="overflow-hidden rounded-xl border bg-muted/30">
            <div className="flex items-start gap-3 border-b bg-background/60 px-4 py-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <TractorIcon aria-hidden="true" className="size-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-base font-semibold leading-tight">
                  {farm.name}
                </p>
                <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                  <MapPinIcon aria-hidden="true" className="size-3" />
                  {farm.location}
                </p>
              </div>
            </div>
            <dl className="grid grid-cols-3 divide-x">
              <div className="flex flex-col gap-0.5 px-3 py-3 text-center">
                <dt className="text-[10px] uppercase tracking-wide text-muted-foreground">
                  Area
                </dt>
                <dd className="text-sm font-semibold">
                  {formatArea(farm.area_hectares)} ha
                </dd>
              </div>
              <div className="flex flex-col gap-0.5 px-3 py-3 text-center">
                <dt className="text-[10px] uppercase tracking-wide text-muted-foreground">
                  <SproutIcon
                    aria-hidden="true"
                    className="mx-auto size-3"
                  />
                  Cultura
                </dt>
                <dd className="text-sm font-semibold capitalize">
                  {cultureTypeLabels[farm.culture_type]}
                </dd>
              </div>
              <div className="flex flex-col gap-0.5 px-3 py-3 text-center">
                <dt className="text-[10px] uppercase tracking-wide text-muted-foreground">
                  <CalendarIcon
                    aria-hidden="true"
                    className="mx-auto size-3"
                  />
                  Cadastrada
                </dt>
                <dd className="text-sm font-semibold capitalize">
                  {formatShortDate(farm.created_at)}
                </dd>
              </div>
            </dl>
          </div>
        ) : null}

        <div className="flex flex-col gap-2">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            O que voce podera fazer
          </p>
          {readScopes.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhuma tela liberada neste convite.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {readScopes.map((scope) => {
                const canEdit = writeSet.has(scope)
                return (
                  <Badge
                    className="gap-1"
                    key={scope}
                    variant={canEdit ? "default" : "secondary"}
                  >
                    {farmPermissionLabels[scope]}
                    <span className="text-[10px] opacity-80">
                      {canEdit ? "editar" : "ver"}
                    </span>
                  </Badge>
                )
              })}
            </div>
          )}
        </div>

        {blockingReason ? (
          <Alert variant="destructive">
            <AlertTitle>Convite nao pode ser aceito</AlertTitle>
            <AlertDescription>{blockingReason}</AlertDescription>
          </Alert>
        ) : (
          <div className="rounded-md border bg-muted/40 p-3 text-xs text-muted-foreground">
            Voce esta conectado como{" "}
            <span className="font-medium text-foreground">{userEmail}</span>.
            Ao aceitar, a fazenda ficara disponivel nesta conta.
          </div>
        )}

        {acceptError && (
          <Alert variant="destructive">
            <AlertTitle>Nao foi possivel aceitar</AlertTitle>
            <AlertDescription>{acceptError}</AlertDescription>
          </Alert>
        )}
      </CardContent>

      <CardFooter className="flex flex-col gap-3 sm:flex-row sm:justify-between">
        {emailMismatch ? (
          <Button
            className="gap-1.5 text-sm"
            onClick={signOutAndRetry}
            type="button"
            variant="ghost"
          >
            <LogOutIcon aria-hidden="true" className="size-4" />
            Sair e entrar com outra conta
          </Button>
        ) : (
          <span className="text-xs text-muted-foreground">
            Convite criado em {formatDate(preview.invitation.created_at)}
          </span>
        )}
        <Button
          disabled={isAccepting || blockingReason !== null}
          onClick={acceptInvitation}
          type="button"
        >
          {isAccepting ? (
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
