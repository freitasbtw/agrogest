export type PaginationParams = {
  from: number
  page: number
  pageSize: number
  to: number
}

export type PaginationMeta = {
  page: number
  pageCount: number
  pageSize: number
  total: number
}

const defaultPageSize = 25
const maxPageSize = 100

function parsePositiveInteger(value: string | null, fallback: number): number {
  const parsed = Number.parseInt(value ?? "", 10)

  if (!Number.isFinite(parsed) || parsed < 1) {
    return fallback
  }

  return parsed
}

export function paginationFromSearchParams(
  searchParams: URLSearchParams
): PaginationParams {
  const page = parsePositiveInteger(searchParams.get("page"), 1)
  const requestedPageSize = parsePositiveInteger(
    searchParams.get("pageSize"),
    defaultPageSize
  )
  const pageSize = Math.min(requestedPageSize, maxPageSize)
  const from = (page - 1) * pageSize

  return {
    from,
    page,
    pageSize,
    to: from + pageSize - 1,
  }
}

export function paginationMeta(
  total: number | null,
  params: PaginationParams
): PaginationMeta {
  const safeTotal = total ?? 0

  return {
    page: params.page,
    pageCount: Math.max(1, Math.ceil(safeTotal / params.pageSize)),
    pageSize: params.pageSize,
    total: safeTotal,
  }
}

export function cleanSearchTerm(value: string | null): string | null {
  const term = value?.trim()

  if (!term) {
    return null
  }

  return term.replaceAll("%", "\\%").replaceAll("_", "\\_")
}
