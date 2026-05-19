import { z } from "zod"

import type {
  AnimalHealthStatus,
  AnimalLossType,
  AnimalLotAgeRange,
  AnimalLotEntryType,
  AnimalLotSex,
  AnimalSpecies,
  CultureType,
  ExpenseAllocationMethod,
} from "@/lib/supabase/database.types"
import { farmPermissionScopes } from "@/lib/domain/farm-permissions"

export const cultureTypes = [
  "soja",
  "milho",
  "cafe",
  "cana",
  "algodao",
  "pastagem",
  "recria_engorda",
  "misto",
  "outro",
] as const satisfies readonly CultureType[]

export const animalSpecies = [
  "bovino",
  "suino",
  "ovino",
  "caprino",
  "equino",
  "aves",
  "outro",
] as const satisfies readonly AnimalSpecies[]

export const animalHealthStatuses = [
  "saudavel",
  "observacao",
  "tratamento",
  "quarentena",
] as const satisfies readonly AnimalHealthStatus[]

export const animalLotEntryTypes = [
  "compra",
  "nascimento",
] as const satisfies readonly AnimalLotEntryType[]

export const animalLotSexes = [
  "macho",
  "femea",
  "misto",
] as const satisfies readonly AnimalLotSex[]

export const animalLotAgeRanges = [
  "0_4",
  "5_12",
  "13_24",
  "25_36",
  "36_plus",
] as const satisfies readonly AnimalLotAgeRange[]

export const animalLossTypes = [
  "perda",
  "morte",
] as const satisfies readonly AnimalLossType[]

export const expenseAllocationMethods = [
  "cabecas",
  "peso",
] as const satisfies readonly ExpenseAllocationMethod[]

export const cultureTypeLabels: Record<CultureType, string> = {
  algodao: "Algodao",
  cafe: "Cafe",
  cana: "Cana-de-acucar",
  milho: "Milho",
  misto: "Misto",
  outro: "Outro",
  pastagem: "Pastagem",
  recria_engorda: "Recria e engorda",
  soja: "Soja",
}

export const animalSpeciesLabels: Record<AnimalSpecies, string> = {
  aves: "Aves",
  bovino: "Bovino",
  caprino: "Caprino",
  equino: "Equino",
  outro: "Outro",
  ovino: "Ovino",
  suino: "Suino",
}

export const animalHealthStatusLabels: Record<AnimalHealthStatus, string> = {
  observacao: "Observacao",
  quarentena: "Quarentena",
  saudavel: "Saudavel",
  tratamento: "Tratamento",
}

export const animalLotEntryTypeLabels: Record<AnimalLotEntryType, string> = {
  compra: "Compra",
  nascimento: "Nascimento",
}

export const animalLotSexLabels: Record<AnimalLotSex, string> = {
  femea: "Fêmea",
  macho: "Macho",
  misto: "Misto",
}

export const animalLotAgeRangeLabels: Record<AnimalLotAgeRange, string> = {
  "0_4": "0 a 4",
  "5_12": "5 a 12",
  "13_24": "13 a 24",
  "25_36": "25 a 36",
  "36_plus": "36+",
}

export const animalLossTypeLabels: Record<AnimalLossType, string> = {
  morte: "Morte",
  perda: "Perda",
}

export const expenseAllocationMethodLabels: Record<ExpenseAllocationMethod, string> = {
  cabecas: "Por cabeças",
  peso: "Por peso",
}

export const funruralRates = {
  inss: 0.0132,
  rat: 0.0011,
  senar: 0.002,
  total: 0.0163,
} as const

export const farmInputSchema = z.object({
  area_hectares: z.number().finite().min(0).max(9999999999),
  culture_type: z.enum(cultureTypes),
  location: z.string().trim().min(2).max(160),
  name: z.string().trim().min(2).max(120),
})

export const farmUpdateSchema = farmInputSchema.partial()

export const farmPermissionScopeSchema = z.enum(farmPermissionScopes)

export const farmInvitationInputSchema = z.object({
  email: z.string().trim().email().max(254),
  farm_id: z.string().uuid(),
  read_permissions: z.array(farmPermissionScopeSchema).min(1),
  write_permissions: z.array(farmPermissionScopeSchema).default([]),
})

export const farmMemberUpdateSchema = z.object({
  read_permissions: z.array(farmPermissionScopeSchema).min(1),
  write_permissions: z.array(farmPermissionScopeSchema).default([]),
})

export const farmInvitationAcceptInputSchema = z.object({
  token: z.string().trim().min(32).max(256),
})

export const animalBreedInputSchema = z.object({
  name: z.string().trim().min(2).max(80),
  species: z.enum(animalSpecies),
})

export const animalBreedUpdateSchema = animalBreedInputSchema.partial()

const optionalDocumentSchema = z
  .string()
  .trim()
  .max(80)
  .nullable()
  .optional()

const optionalDiaSchema = z
  .string()
  .trim()
  .min(2)
  .max(80)
  .nullable()
  .optional()

export const animalInputSchema = z.object({
  age_range: z.enum(animalLotAgeRanges),
  breed_id: z.string().uuid(),
  dia: optionalDiaSchema,
  entry_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  entry_type: z.enum(animalLotEntryTypes),
  farm_id: z.string().uuid().nullable().optional(),
  gta: optionalDocumentSchema,
  health_status: z.enum(animalHealthStatuses),
  invoice_number: optionalDocumentSchema,
  lot_id: z.string().uuid().nullable().optional(),
  price_per_kg: z.number().finite().min(0).max(99999999),
  species: z.enum(animalSpecies),
  tag: z.string().trim().min(2).max(80),
  weight_kg: z.number().finite().positive().max(99999999),
})

export const animalUpdateSchema = animalInputSchema.partial()

export const animalLotInputSchema = z.object({
  age_range: z.enum(animalLotAgeRanges),
  breed_id: z.string().uuid(),
  entry_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  entry_type: z.enum(animalLotEntryTypes),
  entry_weight_kg: z.number().finite().positive().max(99999999),
  farm_id: z.string().uuid().nullable().optional(),
  gta: optionalDocumentSchema,
  health_status: z.enum(animalHealthStatuses),
  invoice_number: optionalDocumentSchema,
  name: z.string().trim().min(2).max(80),
  price_per_kg: z.number().finite().min(0).max(99999999),
  quantity: z.number().int().positive().max(999999),
  sex: z.enum(animalLotSexes),
  species: z.enum(animalSpecies),
})

export const animalLotUpdateSchema = animalLotInputSchema.partial()

export const animalLotCreateSchema = animalLotInputSchema

export const animalLotLossInputSchema = z.object({
  loss_type: z.enum(animalLossTypes),
  occurred_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  quantity: z.number().int().positive().max(999999),
  reason: z.string().trim().min(2).max(240),
})

export const animalLossInputSchema = z.object({
  loss_type: z.enum(animalLossTypes),
  occurred_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reason: z.string().trim().min(2).max(240),
})

export const animalLotLossUpdateSchema = animalLotLossInputSchema

export const animalLossUpdateSchema = animalLossInputSchema

export const expenseInputSchema = z.object({
  allocation_method: z.enum(expenseAllocationMethods),
  amount: z.number().finite().positive().max(9999999999),
  description: z.string().trim().min(2).max(160),
  expense_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  lot_ids: z.array(z.string().uuid()).min(1).max(200),
})

export const expenseUpdateSchema = z.object({
  amount: z.number().finite().positive().max(9999999999).optional(),
  description: z.string().trim().min(2).max(160).optional(),
  expense_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
})

export const lotSaleInputSchema = z.object({
  average_live_weight_kg: z
    .number()
    .finite()
    .positive()
    .max(99999999)
    .nullable()
    .optional(),
  average_weight_kg: z.number().finite().positive().max(99999999),
  buyer_name: z.string().trim().min(2).max(160),
  disclassification_discount: z.number().finite().min(0).max(9999999999),
  lot_id: z.string().uuid(),
  price_per_arroba: z.number().finite().positive().max(9999999999),
  quantity_sold: z.number().int().positive().max(999999),
  sale_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
})

export const lotSaleUpdateInputSchema = lotSaleInputSchema
  .omit({ lot_id: true })
  .extend({
    sale_id: z.string().uuid(),
  })

export const salePriceReferenceInputSchema = z.object({
  sale_id: z.string().uuid(),
})

export const lotSaleUndoInputSchema = z.object({
  sale_id: z.string().uuid(),
})

export const farmRowSchema = z.object({
  area_hectares: z.number(),
  created_at: z.string(),
  culture_type: z.enum(cultureTypes),
  id: z.string().uuid(),
  location: z.string(),
  name: z.string(),
  updated_at: z.string(),
  user_id: z.string().uuid(),
})

export const animalBreedRowSchema = z.object({
  created_at: z.string(),
  id: z.string().uuid(),
  name: z.string(),
  species: z.enum(animalSpecies),
  updated_at: z.string(),
  user_id: z.string().uuid(),
})

export const animalRowSchema = z.object({
  age_range: z.enum(animalLotAgeRanges),
  breed_id: z.string().uuid().nullable(),
  created_at: z.string(),
  dia: z.string().nullable(),
  entry_date: z.string(),
  entry_type: z.enum(animalLotEntryTypes),
  farm_id: z.string().uuid().nullable(),
  gta: z.string().nullable(),
  health_status: z.enum(animalHealthStatuses),
  id: z.string().uuid(),
  initial_cost: z.number(),
  invoice_number: z.string().nullable(),
  is_active: z.boolean(),
  lot_id: z.string().uuid().nullable(),
  exit_date: z.string().nullable(),
  exit_reason: z.string().nullable(),
  exit_type: z.enum(animalLossTypes).nullable(),
  price_per_kg: z.number(),
  species: z.enum(animalSpecies),
  tag: z.string(),
  updated_at: z.string(),
  user_id: z.string().uuid(),
  weight_kg: z.number(),
})

export const animalLotRowSchema = z.object({
  age_range: z.enum(animalLotAgeRanges),
  breed_id: z.string().uuid(),
  created_at: z.string(),
  entry_date: z.string(),
  entry_type: z.enum(animalLotEntryTypes),
  entry_weight_kg: z.number(),
  farm_id: z.string().uuid().nullable(),
  gta: z.string().nullable(),
  health_status: z.enum(animalHealthStatuses),
  id: z.string().uuid(),
  initial_cost: z.number(),
  initial_quantity: z.number(),
  invoice_number: z.string().nullable(),
  name: z.string(),
  price_per_kg: z.number(),
  quantity: z.number(),
  sex: z.enum(animalLotSexes),
  species: z.enum(animalSpecies),
  updated_at: z.string(),
  user_id: z.string().uuid(),
})

export const animalLotLossRowSchema = z.object({
  created_at: z.string(),
  id: z.string().uuid(),
  loss_type: z.enum(animalLossTypes),
  lot_id: z.string().uuid(),
  occurred_on: z.string(),
  quantity: z.number(),
  reason: z.string(),
  user_id: z.string().uuid(),
})

export const animalLossRowSchema = z.object({
  animal_id: z.string().uuid().nullable(),
  created_at: z.string(),
  dia: z.string().nullable(),
  id: z.string().uuid(),
  loss_type: z.enum(animalLossTypes),
  lot_id: z.string().uuid().nullable(),
  occurred_on: z.string(),
  reason: z.string(),
  tag: z.string(),
  user_id: z.string().uuid(),
})

export const expenseRowSchema = z.object({
  allocation_method: z.enum(expenseAllocationMethods),
  amount: z.number(),
  created_at: z.string(),
  description: z.string(),
  expense_date: z.string(),
  id: z.string().uuid(),
  updated_at: z.string(),
  user_id: z.string().uuid(),
})

export const expenseAllocationRowSchema = z.object({
  allocated_amount: z.number(),
  basis_value: z.number(),
  created_at: z.string(),
  expense_id: z.string().uuid(),
  id: z.string().uuid(),
  lot_id: z.string().uuid(),
  user_id: z.string().uuid(),
})

export const lotSaleRowSchema = z.object({
  average_live_weight_kg: z.number().nullable().default(null),
  average_weight_kg: z.number(),
  buyer_name: z.string(),
  created_at: z.string(),
  disclassification_discount: z.number(),
  id: z.string().uuid(),
  lot_id: z.string().uuid(),
  price_per_arroba: z.number(),
  quantity_sold: z.number(),
  sale_date: z.string(),
  updated_at: z.string(),
  user_id: z.string().uuid(),
})

export const salePriceReferenceRowSchema = z.object({
  age_range: z.enum(animalLotAgeRanges),
  average_weight_kg: z.number(),
  created_at: z.string(),
  id: z.string().uuid(),
  price_per_arroba: z.number(),
  sale_month: z.string(),
  sex: z.enum(animalLotSexes),
  species: z.enum(animalSpecies),
})

export const farmsResponseSchema = z.object({
  farms: z.array(farmRowSchema),
})

export const farmResponseSchema = z.object({
  farm: farmRowSchema,
})

export const animalBreedsResponseSchema = z.object({
  breeds: z.array(animalBreedRowSchema),
})

export const animalBreedResponseSchema = z.object({
  breed: animalBreedRowSchema,
})

export const animalsResponseSchema = z.object({
  animals: z.array(animalRowSchema),
})

export const animalResponseSchema = z.object({
  animal: animalRowSchema,
})

export const animalLotsResponseSchema = z.object({
  lots: z.array(animalLotRowSchema),
})

export const animalLotResponseSchema = z.object({
  lot: animalLotRowSchema,
})

export const animalLotCreateResponseSchema = z.object({
  animals: z.array(animalRowSchema).optional(),
  lot: animalLotRowSchema,
})

export const animalLotLossResponseSchema = z.object({
  loss: animalLotLossRowSchema,
  lot: animalLotRowSchema,
})

export const animalLossResponseSchema = z.object({
  animal: animalRowSchema,
  loss: animalLossRowSchema,
  lot: animalLotRowSchema.nullable().optional(),
})

export const animalLotLossMutationResponseSchema = z.object({
  loss: animalLotLossRowSchema,
  lot: animalLotRowSchema,
})

export const animalLossMutationResponseSchema = z.object({
  animal: animalRowSchema.nullable().optional(),
  loss: animalLossRowSchema,
  lot: animalLotRowSchema.nullable().optional(),
})

export const lossesResponseSchema = z.object({
  animalLosses: z.array(animalLossRowSchema),
  lotLosses: z.array(animalLotLossRowSchema),
})

export const expensesResponseSchema = z.object({
  allocations: z.array(expenseAllocationRowSchema),
  expenses: z.array(expenseRowSchema),
})

export const expenseResponseSchema = z.object({
  allocations: z.array(expenseAllocationRowSchema),
  expense: expenseRowSchema,
})

export const lotSalesResponseSchema = z.object({
  sales: z.array(lotSaleRowSchema),
})

export const lotSaleResponseSchema = z.object({
  sale: lotSaleRowSchema,
})

export const lotSaleMutationResponseSchema = z.object({
  lot: animalLotRowSchema,
  sale: lotSaleRowSchema,
})

export const salePriceReferencesResponseSchema = z.object({
  references: z.array(salePriceReferenceRowSchema),
})

export const salePriceReferenceResponseSchema = z.object({
  reference: salePriceReferenceRowSchema,
})

export const apiErrorSchema = z.object({
  error: z.string(),
  issues: z.array(z.string()).optional(),
})

export type FarmInput = z.infer<typeof farmInputSchema>
export type AnimalBreedInput = z.infer<typeof animalBreedInputSchema>
export type AnimalInput = z.infer<typeof animalInputSchema>
export type AnimalLossInput = z.infer<typeof animalLossInputSchema>
export type AnimalLotInput = z.infer<typeof animalLotInputSchema>
export type AnimalLossUpdateInput = z.infer<typeof animalLossUpdateSchema>
export type AnimalLotLossUpdateInput = z.infer<typeof animalLotLossUpdateSchema>
export type ExpenseInput = z.infer<typeof expenseInputSchema>
export type ExpenseUpdateInput = z.infer<typeof expenseUpdateSchema>
export type LotSaleInput = z.infer<typeof lotSaleInputSchema>
export type LotSaleUpdateInput = z.infer<typeof lotSaleUpdateInputSchema>
export type LotSaleUndoInput = z.infer<typeof lotSaleUndoInputSchema>
export type SalePriceReferenceInput = z.infer<
  typeof salePriceReferenceInputSchema
>
