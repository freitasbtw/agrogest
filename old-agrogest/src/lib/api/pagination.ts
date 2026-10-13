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

/**
 * Builds a safe PostgREST `.or()` filter that matches `term` as a substring
 * across `columns`. The value is wrapped in double quotes (escaping `\` and
 * `"`) so a term containing PostgREST reserved characters (`,` `(` `)`) cannot
 * break out of the value and inject extra filter conditions.
 *
 * `term` is expected to already be wildcard-escaped via `cleanSearchTerm`.
 */
export function ilikeOrFilter(columns: string[], term: string): string {
  const value = `%${term}%`.replaceAll("\\", "\\\\").replaceAll('"', '\\"')

  return columns.map((column) => `${column}.ilike."${value}"`).join(",")
}
