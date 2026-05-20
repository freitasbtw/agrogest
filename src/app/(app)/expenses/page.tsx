import { redirect } from "next/navigation"

import { getSingleSearchParam, type SearchParamsRecord } from "@/lib/data/farm-view"

type ExpensesPageProps = {
  searchParams: Promise<SearchParamsRecord>
}

export default async function ExpensesPage({ searchParams }: ExpensesPageProps) {
  const params = await searchParams
  const query = new URLSearchParams({ area: "expenses" })
  const farmId = getSingleSearchParam(params, "farmId")

  if (farmId) {
    query.set("farmId", farmId)
  }

  redirect(`/management?${query.toString()}`)
}
