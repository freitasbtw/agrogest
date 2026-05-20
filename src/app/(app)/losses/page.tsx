import { redirect } from "next/navigation"

import { getSingleSearchParam, type SearchParamsRecord } from "@/lib/data/farm-view"

type LossesPageProps = {
  searchParams: Promise<SearchParamsRecord>
}

export default async function LossesPage({ searchParams }: LossesPageProps) {
  const params = await searchParams
  const query = new URLSearchParams({ area: "losses" })
  const farmId = getSingleSearchParam(params, "farmId")

  if (farmId) {
    query.set("farmId", farmId)
  }

  redirect(`/management?${query.toString()}`)
}
