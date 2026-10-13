export const auditResourceTypeLabels = {
  animal: "Animal",
  animal_breed: "Raca",
  animal_loss: "Baixa individual",
  animal_lot: "Lote",
  expense: "Despesa",
  farm: "Fazenda",
  farm_invitation: "Convite de fazenda",
  farm_member: "Membro da fazenda",
  lot_loss: "Baixa de lote",
  lot_sale: "Venda de lote",
} as const

export type AuditResourceType = keyof typeof auditResourceTypeLabels

const legacyResourceTypeAliases: Record<string, AuditResourceType> = {
  breed: "animal_breed",
  lot: "animal_lot",
  sale: "lot_sale",
}

export function normalizeAuditResourceType(
  resourceType: string
): AuditResourceType | null {
  if (resourceType in auditResourceTypeLabels) {
    return resourceType as AuditResourceType
  }

  return legacyResourceTypeAliases[resourceType] ?? null
}

export function auditResourceTypeLabel(resourceType: string): string {
  const normalized = normalizeAuditResourceType(resourceType)

  if (normalized) {
    return auditResourceTypeLabels[normalized]
  }

  return resourceType
}

export function auditResourceTypeFilterValues(resourceType: string): string[] {
  const normalized = normalizeAuditResourceType(resourceType)

  if (!normalized) {
    return [resourceType]
  }

  const aliases = Object.entries(legacyResourceTypeAliases)
    .filter(([, value]) => value === normalized)
    .map(([alias]) => alias)

  return [normalized, ...aliases]
}

export const auditResourceTypeOptions = Object.entries(
  auditResourceTypeLabels
).map(([value, label]) => ({
  label,
  value: value as AuditResourceType,
}))
