"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import {
  ArrowRightIcon,
  CheckCircle2Icon,
  CircleIcon,
  LoaderCircleIcon,
  MapPinnedIcon,
  PlayIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { apiErrorMessage, readResponseJson } from "@/lib/client/api"
import {
  cultureTypeLabels,
  cultureTypes,
  farmResponseSchema,
} from "@/lib/schemas/agro"
import type { OnboardingState } from "@/lib/data/onboarding"
import type { CultureType } from "@/lib/supabase/database.types"

type DashboardOnboardingProps = {
  state: OnboardingState
}

type FarmDraft = {
  area_hectares: string
  culture_type: CultureType
  location: string
  name: string
}

const emptyFarmDraft: FarmDraft = {
  area_hectares: "",
  culture_type: "recria_engorda",
  location: "",
  name: "",
}

const cultureItems = cultureTypes.map((type) => ({
  label: cultureTypeLabels[type],
  value: type,
}))

function formatInteger(value: number): string {
  return new Intl.NumberFormat("pt-BR").format(value)
}

function StepStatusIcon({ completed }: { completed: boolean }) {
  return completed ? (
    <CheckCircle2Icon aria-hidden="true" className="size-4 text-primary" />
  ) : (
    <CircleIcon aria-hidden="true" className="size-4 text-muted-foreground" />
  )
}

function FarmCultureSelect({
  onValueChange,
  value,
}: {
  onValueChange: (value: CultureType) => void
  value: CultureType
}) {
  return (
    <Field>
      <FieldLabel>Atividade principal</FieldLabel>
      <Select<CultureType>
        items={cultureItems}
        onValueChange={(nextValue) => {
          if (nextValue !== null) {
            onValueChange(nextValue)
          }
        }}
        value={value}
      >
        <SelectTrigger className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {cultureItems.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </Field>
  )
}

export function DashboardOnboarding({ state }: DashboardOnboardingProps) {
  const router = useRouter()
  const [isWizardOpen, setIsWizardOpen] = useState(state.shouldShowWizard)
  const [wizardStep, setWizardStep] = useState(0)
  const [farmDraft, setFarmDraft] = useState<FarmDraft>(emptyFarmDraft)
  const [farmCreated, setFarmCreated] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [isSavingFarm, setIsSavingFarm] = useState(false)
  const [isMutatingStatus, setIsMutatingStatus] = useState(false)

  const steps = useMemo(
    () =>
      state.steps.map((step) =>
        step.id === "farm" && farmCreated ? { ...step, completed: true } : step
      ),
    [farmCreated, state.steps]
  )
  const completedStepCount = steps.filter((step) => step.completed).length
  const completionPercent = Math.round((completedStepCount / steps.length) * 100)
  const farmStepCompleted = steps.some(
    (step) => step.id === "farm" && step.completed
  )
  const lastWizardStep = 2

  if (state.completed) {
    return null
  }

  async function updateOnboarding(action: "skip" | "complete") {
    if (!state.canPersist) {
      setIsWizardOpen(false)
      return
    }

    setIsMutatingStatus(true)

    try {
      const response = await fetch("/api/onboarding", {
        body: JSON.stringify({ action }),
        headers: { "Content-Type": "application/json" },
        method: "PATCH",
      })
      const body = await readResponseJson(response)

      if (!response.ok) {
        toast.error(apiErrorMessage(body, "Nao foi possivel atualizar o onboarding."))
        return
      }

      setIsWizardOpen(false)
      router.refresh()
    } catch {
      toast.error("Nao foi possivel conectar a API de onboarding.")
    } finally {
      setIsMutatingStatus(false)
    }
  }

  async function submitFarm(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    setIsSavingFarm(true)

    try {
      const response = await fetch("/api/farms", {
        body: JSON.stringify({
          area_hectares: Number(farmDraft.area_hectares),
          culture_type: farmDraft.culture_type,
          location: farmDraft.location,
          name: farmDraft.name,
        }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      })
      const body = await readResponseJson(response)

      if (!response.ok) {
        const message = apiErrorMessage(body, "Nao foi possivel salvar a fazenda.")
        setFormError(message)
        toast.error(message)
        return
      }

      const parsed = farmResponseSchema.safeParse(body)

      if (!parsed.success) {
        setFormError("A API retornou uma fazenda em formato inesperado.")
        return
      }

      setFarmCreated(true)
      setFarmDraft(emptyFarmDraft)
      setWizardStep(2)
      toast.success("Fazenda cadastrada. Proximo passo: animais.")
      router.refresh()
    } catch {
      const message = "Nao foi possivel conectar a API de fazendas."
      setFormError(message)
      toast.error(message)
    } finally {
      setIsSavingFarm(false)
    }
  }

  function goTo(href: string) {
    setIsWizardOpen(false)
    router.push(href)
  }

  function nextWizardStep() {
    if (wizardStep < lastWizardStep) {
      setWizardStep((current) => current + 1)
      return
    }

    if (completionPercent === 100) {
      void updateOnboarding("complete")
      return
    }

    setIsWizardOpen(false)
  }

  return (
    <>
      <Card className="border-primary/20 bg-primary/5">
        <CardHeader className="gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle>Proximos passos</CardTitle>
              <Badge variant={state.skipped ? "outline" : "secondary"}>
                {state.skipped ? "Em aberto" : "Novo usuario"}
              </Badge>
            </div>
            <CardDescription>
              Complete a base inicial para começar o controle do rebanho.
            </CardDescription>
          </div>
          <Button onClick={() => setIsWizardOpen(true)} variant="outline">
            <PlayIcon data-icon="inline-start" />
            Abrir guia
          </Button>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="text-muted-foreground">
              {formatInteger(completedStepCount)} de {formatInteger(steps.length)} etapas
            </span>
            <span className="font-medium tabular-nums">{completionPercent}%</span>
          </div>
          <div className="h-2 rounded-full bg-background">
            <div
              className="h-full rounded-full bg-primary transition-[width]"
              style={{ width: `${completionPercent}%` }}
            />
          </div>
          <div className="grid gap-2 md:grid-cols-2">
            {steps.map((step) => (
              <button
                className="flex h-full min-h-[104px] items-start gap-3 rounded-lg border bg-card p-3 text-left transition-colors hover:bg-muted/50"
                key={step.id}
                onClick={() => goTo(step.href)}
                type="button"
              >
                <StepStatusIcon completed={step.completed} />
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{step.title}</span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    {step.description}
                  </span>
                </span>
                <ArrowRightIcon
                  aria-hidden="true"
                  className="ml-auto size-4 shrink-0 text-muted-foreground"
                />
              </button>
            ))}
          </div>
          {state.canPersist ? (
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                disabled={isMutatingStatus}
                onClick={() => updateOnboarding("skip")}
                variant="ghost"
              >
                Pular por enquanto
              </Button>
            </div>
          ) : (
            <Alert>
              <AlertTitle>Status sem persistencia</AlertTitle>
              <AlertDescription>
                Aplique a migration de onboarding para habilitar a opcao de
                pular este guia.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      <Dialog open={isWizardOpen} onOpenChange={setIsWizardOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {wizardStep === 0 && "Comece pelo ciclo operacional"}
              {wizardStep === 1 && "Primeira fazenda"}
              {wizardStep === 2 && "Animais e lotes"}
            </DialogTitle>
            <DialogDescription>
              {wizardStep === 0 &&
                "O AgroGest fica pronto para uso quando existe uma fazenda e o primeiro rebanho cadastrado."}
              {wizardStep === 1 &&
                "Cadastre uma propriedade agora ou avance para fazer isso depois."}
              {wizardStep === 2 &&
                "A tela de Animais aceita tanto animal unico quanto lote."}
            </DialogDescription>
          </DialogHeader>

          {wizardStep === 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              {steps.map((step) => (
                <div className="rounded-lg border bg-card p-3" key={step.id}>
                  <div className="flex items-center gap-2">
                    <StepStatusIcon completed={step.completed} />
                    <span className="text-sm font-medium">{step.title}</span>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          )}

          {wizardStep === 1 && (
            <>
              {farmStepCompleted ? (
                <Alert>
                  <AlertTitle>Fazenda criada</AlertTitle>
                  <AlertDescription>
                    A proxima etapa e registrar o rebanho como animal unico ou lote.
                  </AlertDescription>
                </Alert>
              ) : (
                <form className="flex flex-col gap-4" onSubmit={submitFarm}>
                  {formError && (
                    <Alert variant="destructive">
                      <AlertTitle>Erro no cadastro</AlertTitle>
                      <AlertDescription>{formError}</AlertDescription>
                    </Alert>
                  )}
                  <FieldGroup>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field>
                        <FieldLabel htmlFor="onboarding-farm-name">Nome</FieldLabel>
                        <Input
                          id="onboarding-farm-name"
                          maxLength={120}
                          onChange={(event) =>
                            setFarmDraft((current) => ({
                              ...current,
                              name: event.target.value,
                            }))
                          }
                          required
                          value={farmDraft.name}
                        />
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="onboarding-farm-location">
                          Localizacao
                        </FieldLabel>
                        <Input
                          id="onboarding-farm-location"
                          maxLength={160}
                          onChange={(event) =>
                            setFarmDraft((current) => ({
                              ...current,
                              location: event.target.value,
                            }))
                          }
                          required
                          value={farmDraft.location}
                        />
                      </Field>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field>
                        <FieldLabel htmlFor="onboarding-farm-area">
                          Area em hectares
                        </FieldLabel>
                        <Input
                          id="onboarding-farm-area"
                          min="0"
                          onChange={(event) =>
                            setFarmDraft((current) => ({
                              ...current,
                              area_hectares: event.target.value,
                            }))
                          }
                          required
                          step="0.01"
                          type="number"
                          value={farmDraft.area_hectares}
                        />
                      </Field>
                      <FarmCultureSelect
                        onValueChange={(value) =>
                          setFarmDraft((current) => ({
                            ...current,
                            culture_type: value,
                          }))
                        }
                        value={farmDraft.culture_type}
                      />
                    </div>
                  </FieldGroup>
                  <Button className="w-fit" disabled={isSavingFarm} type="submit">
                    {isSavingFarm ? (
                      <LoaderCircleIcon data-icon="inline-start" />
                    ) : (
                      <MapPinnedIcon data-icon="inline-start" />
                    )}
                    Salvar fazenda
                  </Button>
                </form>
              )}
            </>
          )}

          {wizardStep === 2 && (
            <div className="rounded-lg border bg-card p-4">
              <h3 className="text-sm font-medium">Cadastro do rebanho</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Use Animal unico para controle por cabeca ou Lote para entrada
                em grupo com registros individuais gerados automaticamente.
                Depois do primeiro cadastro, o onboarding sera concluido.
              </p>
              <Button className="mt-4" onClick={() => goTo("/animals")}>
                Ir para Animais
                <ArrowRightIcon data-icon="inline-end" />
              </Button>
            </div>
          )}

          <DialogFooter>
            <Button
              disabled={isMutatingStatus}
              onClick={() => updateOnboarding("skip")}
              variant="ghost"
            >
              Pular por enquanto
            </Button>
            <Button
              disabled={wizardStep === 0}
              onClick={() => setWizardStep((current) => Math.max(0, current - 1))}
              variant="outline"
            >
              Voltar
            </Button>
            <Button disabled={isMutatingStatus} onClick={nextWizardStep}>
              {wizardStep === lastWizardStep ? "Fechar guia" : "Continuar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
