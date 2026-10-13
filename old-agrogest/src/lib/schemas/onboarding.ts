import { z } from "zod"

export const onboardingActions = ["skip", "complete"] as const

export const onboardingActionSchema = z.object({
  action: z.enum(onboardingActions),
})

export const userOnboardingRowSchema = z.object({
  completed_at: z.string().nullable(),
  completed_reason: z.string().nullable(),
  created_at: z.string(),
  first_seen_at: z.string(),
  skipped_at: z.string().nullable(),
  updated_at: z.string(),
  user_id: z.string().uuid(),
})

export const onboardingMutationResponseSchema = z.object({
  onboarding: userOnboardingRowSchema,
})

export type OnboardingAction = z.infer<typeof onboardingActionSchema>["action"]
