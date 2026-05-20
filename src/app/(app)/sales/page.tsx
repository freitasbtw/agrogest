import { redirect } from "next/navigation"

import { getSingleSearchParam, type SearchParamsRecord } from "@/lib/data/farm-view"

type SalesPageProps = {
  searchParams: Promise<SearchParamsRecord>
}

export default async function SalesPage({ searchParams }: SalesPageProps) {
  const params = await searchParams
  const query = new URLSearchParams({ area: "sales" })
  const farmId = getSingleSearchParam(params, "farmId")

  if (farmId) {
    query.set("farmId", farmId)
  }

  redirect(`/management?${query.toString()}`)
}
