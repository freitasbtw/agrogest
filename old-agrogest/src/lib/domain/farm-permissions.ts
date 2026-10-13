export const farmPermissionScopes = [
  "dashboard",
  "analytics",
  "farms",
  "animals",
  "losses",
  "expenses",
  "sales",
  "settings",
  "audit",
] as const

export type FarmPermissionScope = (typeof farmPermissionScopes)[number]

export const farmPermissionLabels: Record<FarmPermissionScope, string> = {
  analytics: "Analises",
  animals: "Animais",
  audit: "Logs",
  dashboard: "Inicio",
  expenses: "Despesas",
  farms: "Fazendas",
  losses: "Baixas",
  sales: "Vendas",
  settings: "Parametros",
}

export const farmPermissionDescriptions: Record<FarmPermissionScope, string> = {
  analytics: "Indicadores financeiros, GMD, margens e simuladores.",
  animals: "Animais individuais, lotes e dados zootecnicos.",
  audit: "Historico de acoes realizadas na fazenda.",
  dashboard: "Resumo operacional e ciclos por lote.",
  expenses: "Despesas, rateios e historico financeiro.",
  farms: "Cadastro da propriedade compartilhada.",
  losses: "Baixas e mortalidade por animal ou lote.",
  sales: "Vendas, resultado por lote e referencias de preco.",
  settings: "Racas e parametros usados nos cadastros.",
}

export const farmPermissionHref: Record<FarmPermissionScope, string> = {
  analytics: "/analises",
  animals: "/animais",
  audit: "/auditoria",
  dashboard: "/inicio",
  expenses: "/despesas",
  farms: "/fazendas",
  losses: "/perdas",
  sales: "/vendas",
  settings: "/configuracoes",
}

const writableScopes = new Set<FarmPermissionScope>([
  "animals",
  "expenses",
  "farms",
  "losses",
  "sales",
  "settings",
])

export function isWritableFarmPermissionScope(
  scope: FarmPermissionScope
): boolean {
  return writableScopes.has(scope)
}

export function isFarmPermissionScope(
  value: string
): value is FarmPermissionScope {
  return farmPermissionScopes.includes(value as FarmPermissionScope)
}

export function normalizePermissionScopes(
  scopes: readonly string[] | null | undefined
): FarmPermissionScope[] {
  const normalized = new Set<FarmPermissionScope>()

  for (const scope of scopes ?? []) {
    if (isFarmPermissionScope(scope)) {
      normalized.add(scope)
    }
  }

  return farmPermissionScopes.filter((scope) => normalized.has(scope))
}

export function normalizeWritablePermissionScopes(
  readScopes: readonly string[] | null | undefined,
  writeScopes: readonly string[] | null | undefined
): FarmPermissionScope[] {
  const normalizedReadScopes = new Set(normalizePermissionScopes(readScopes))
  const normalizedWriteScopes = normalizePermissionScopes(writeScopes).filter(
    (scope) => isWritableFarmPermissionScope(scope) && normalizedReadScopes.has(scope)
  )

  return farmPermissionScopes.filter((scope) =>
    normalizedWriteScopes.includes(scope)
  )
}

export function editorPermissionScopes(): FarmPermissionScope[] {
  return [...farmPermissionScopes]
}

export function editorWritablePermissionScopes(): FarmPermissionScope[] {
  return farmPermissionScopes.filter(isWritableFarmPermissionScope)
}
