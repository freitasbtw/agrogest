import { cache } from "react"
import type { SupabaseClient } from "@supabase/supabase-js"

import type { AgroDataResult } from "@/lib/data/agro"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import type { Database, UserOnboarding } from "@/lib/supabase/database.types"
import {
  isMissingSupabaseTable,
  onboardingMigrationMessage,
} from "@/lib/supabase/errors"

type AgroSupabaseClient = SupabaseClient<Database>

type AuthenticatedOnboardingContext =
  | { status: "ready"; supabase: AgroSupabaseClient; userId: string }
  | { status: "unconfigured" }
  | { status: "unauthenticated" }

export type OnboardingStepId = "farm" | "animals"

export type OnboardingStep = {
  completed: boolean
  description: string
  href: string
  id: OnboardingStepId
  title: string
}

export type OnboardingCounts = {
  animals: number
  farms: number
  lots: number
}

export type OnboardingState = {
  canPersist: boolean
  completed: boolean
  completedAt: string | null
  completionPercent: number
  counts: OnboardingCounts
  dataCompleted: boolean
  shouldShowWizard: boolean
  skipped: boolean
  skippedAt: string | null
  steps: OnboardingStep[]
}

const missingSupabaseConfigMessage =
  "Configure as variaveis NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY."
const invalidSessionMessage = "Sessao invalida. Entre novamente para carregar os dados."

const emptyCounts: OnboardingCounts = {
  animals: 0,
  farms: 0,
  lots: 0,
}

const getAuthenticatedOnboardingContext = cache(
  async (): Promise<AuthenticatedOnboardingContext> => {
    const supabase = await createSupabaseServerClient()

    if (supabase === null) {
      return { status: "unconfigured" }
    }

    const { data, error } = await supabase.auth.getClaims()
    const userId = data?.claims.sub

    if (error || !userId) {
      return { status: "unauthenticated" }
    }

    return { status: "ready", supabase, userId }
  }
)

function buildSteps(counts: OnboardingCounts): OnboardingStep[] {
  const hasAnimals = counts.animals + counts.lots > 0

  return [
    {
      completed: counts.farms > 0,
      description: "Cadastre a propriedade que recebera os animais.",
      href: "/farms",
      id: "farm",
      title: "Criar primeira fazenda",
    },
    {
      completed: hasAnimals,
      description: "Registre um animal unico ou um lote inicial.",
      href: "/management?area=animals",
      id: "animals",
      title: "Adicionar animais ou lote",
    },
  ]
}

function buildState(
  counts: OnboardingCounts,
  status: UserOnboarding | null,
  canPersist: boolean
): OnboardingState {
  const steps = buildSteps(counts)
  const completedStepCount = steps.filter((step) => step.completed).length
  const dataCompleted = completedStepCount === steps.length
  const completed = dataCompleted || Boolean(status?.completed_at)
  const skipped = !completed && Boolean(status?.skipped_at)

  return {
    canPersist,
    completed,
    completedAt: status?.completed_at ?? null,
    completionPercent: Math.round((completedStepCount / steps.length) * 100),
    counts,
    dataCompleted,
    shouldShowWizard: canPersist && status === null && !dataCompleted,
    skipped,
    skippedAt: status?.skipped_at ?? null,
    steps,
  }
}

function emptyState(): OnboardingState {
  return buildState(emptyCounts, null, false)
}

export const getOnboardingState = cache(
  async (): Promise<AgroDataResult<OnboardingState>> => {
    const context = await getAuthenticatedOnboardingContext()

    if (context.status === "unconfigured") {
      return {
        data: emptyState(),
        error: missingSupabaseConfigMessage,
        isConfigured: false,
      }
    }

    if (context.status === "unauthenticated") {
      return {
        data: emptyState(),
        error: invalidSessionMessage,
        isConfigured: true,
      }
    }

    const onboardingPromise = context.supabase
      .from("user_onboarding")
      .select("*")
      .eq("user_id", context.userId)
      .maybeSingle()
    const farmsPromise = context.supabase
      .from("farms")
      .select("id", { count: "exact", head: true })
      .eq("user_id", context.userId)
    const animalsPromise = context.supabase
      .from("animals")
      .select("id", { count: "exact", head: true })
      .eq("user_id", context.userId)
      .eq("is_active", true)
    const lotsPromise = context.supabase
      .from("animal_lots")
      .select("id", { count: "exact", head: true })
      .eq("user_id", context.userId)
    const [
      onboardingResult,
      farmsResult,
      animalsResult,
      lotsResult,
    ] = await Promise.all([
      onboardingPromise,
      farmsPromise,
      animalsPromise,
      lotsPromise,
    ])

    const errors: string[] = []
    const canPersist = !onboardingResult.error

    if (onboardingResult.error) {
      errors.push(
        isMissingSupabaseTable(onboardingResult.error, "user_onboarding")
          ? onboardingMigrationMessage()
          : "Nao foi possivel carregar o status de onboarding."
      )
    }

    if (farmsResult.error) {
      errors.push("Nao foi possivel conferir as fazendas para o onboarding.")
    }

    if (animalsResult.error) {
      errors.push("Nao foi possivel conferir os animais para o onboarding.")
    }

    if (lotsResult.error) {
      errors.push("Nao foi possivel conferir os lotes para o onboarding.")
    }

    const counts: OnboardingCounts = {
      animals: animalsResult.count ?? 0,
      farms: farmsResult.count ?? 0,
      lots: lotsResult.count ?? 0,
    }
    const data = buildState(counts, onboardingResult.data ?? null, canPersist)

    if (errors.length > 0) {
      return {
        data,
        error: errors.join(" "),
        isConfigured: true,
      }
    }

    return { data, error: null, isConfigured: true }
  }
)
