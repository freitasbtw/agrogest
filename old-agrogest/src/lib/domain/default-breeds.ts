import type { AnimalBreed } from "@/lib/supabase/database.types"

export const defaultBovineBreedNames = [
  "Nelore",
  "Angus",
  "Hereford",
  "Brahman",
  "Charolês",
  "Limousin",
  "Holandesa",
  "Jersey",
  "Gir",
  "Wagyu",
] as const

const defaultBovineBreedSet = new Set(
  defaultBovineBreedNames.map(normalizeBreedName)
)

export function normalizeBreedName(name: string): string {
  return name.trim().toLocaleLowerCase("pt-BR")
}

export function isDefaultBovineBreed(
  breed: Pick<AnimalBreed, "name" | "species">
): boolean {
  return (
    breed.species === "bovino" &&
    defaultBovineBreedSet.has(normalizeBreedName(breed.name))
  )
}
