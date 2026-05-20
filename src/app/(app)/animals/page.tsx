import { redirect } from "next/navigation"

import { getSingleSearchParam, type SearchParamsRecord } from "@/lib/data/farm-view"

type AnimalsPageProps = {
  searchParams: Promise<SearchParamsRecord>
}

export default async function AnimalsPage({ searchParams }: AnimalsPageProps) {
  const params = await searchParams
  const query = new URLSearchParams({ area: "animals" })
  const farmId = getSingleSearchParam(params, "farmId")

  if (farmId) {
    query.set("farmId", farmId)
  }

  redirect(`/management?${query.toString()}`)
}
