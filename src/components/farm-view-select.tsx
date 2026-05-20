"use client"

import { LayersIcon, MapPinIcon, MapPinnedIcon } from "lucide-react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useEffect, useMemo } from "react"

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"

export type FarmViewOption = {
  id: string
  name: string
}

type FarmViewSelectProps = {
  className?: string
  farms: FarmViewOption[]
  onChange?: () => void
}

const allFarmsValue = "all"
const farmViewStorageKey = "agrogest:farm-view"

function hasFarm(farms: FarmViewOption[], farmId: string | null) {
  return farmId !== null && farms.some((farm) => farm.id === farmId)
}

function buildFarmViewHref(
  pathname: string,
  searchParams: URLSearchParams,
  value: string
) {
  const nextParams = new URLSearchParams(searchParams.toString())

  if (value === allFarmsValue) {
    nextParams.delete("farmId")
  } else {
    nextParams.set("farmId", value)
  }

  nextParams.delete("page")

  const query = nextParams.toString()

  return query ? `${pathname}?${query}` : pathname
}

export function FarmViewSelect({
  className,
  farms,
  onChange,
}: FarmViewSelectProps) {
  const pathname = usePathname()
  const router = useRouter()
  const searchParams = useSearchParams()
  const farmIdParam = searchParams.get("farmId")
  const currentFarmId = hasFarm(farms, farmIdParam) ? farmIdParam : null
  const value = currentFarmId ?? allFarmsValue
  const items = useMemo(
    () => [
      { label: "Geral", value: allFarmsValue },
      ...farms.map((farm) => ({ label: farm.name, value: farm.id })),
    ],
    [farms]
  )

  useEffect(() => {
    if (!farmIdParam) return
    if (hasFarm(farms, farmIdParam)) return

    router.replace(
      buildFarmViewHref(pathname, searchParams, allFarmsValue),
      { scroll: false }
    )
  }, [farmIdParam, farms, pathname, router, searchParams])

  useEffect(() => {
    if (farmIdParam || farms.length === 0) return

    const storedFarmId = window.localStorage.getItem(farmViewStorageKey)

    if (!hasFarm(farms, storedFarmId)) {
      if (storedFarmId) {
        window.localStorage.removeItem(farmViewStorageKey)
      }
      return
    }

    const validStoredFarmId = storedFarmId

    if (validStoredFarmId === null) return

    router.replace(
      buildFarmViewHref(pathname, searchParams, validStoredFarmId),
      { scroll: false }
    )
  }, [farmIdParam, farms, pathname, router, searchParams])

  function handleValueChange(nextValue: string | null) {
    if (!nextValue) return

    if (nextValue === allFarmsValue) {
      window.localStorage.removeItem(farmViewStorageKey)
    } else {
      window.localStorage.setItem(farmViewStorageKey, nextValue)
    }

    onChange?.()
    router.replace(buildFarmViewHref(pathname, searchParams, nextValue), {
      scroll: false,
    })
  }

  return (
    <Select items={items} onValueChange={handleValueChange} value={value}>
      <SelectTrigger
        aria-label="Selecionar visao por fazenda"
        className={cn(
          "h-10 min-w-44 max-w-60 gap-2 rounded-lg border-white/20 bg-white/[0.08] pl-3 pr-2.5 text-sm font-medium text-sidebar-foreground shadow-sm transition-colors hover:bg-white/[0.14] hover:border-white/25 focus-visible:ring-white/25",
          "data-popup-open:bg-white/[0.14] [&_svg]:text-sidebar-foreground/80",
          className
        )}
      >
        <MapPinnedIcon aria-hidden="true" className="size-4 shrink-0" />
        <SelectValue className="truncate" />
      </SelectTrigger>
      <SelectContent
        align="start"
        side="bottom"
        sideOffset={8}
        alignItemWithTrigger={false}
        className="w-72 p-1.5"
      >
        <SelectGroup className="p-0">
          <SelectLabel className="px-2.5 pt-1.5 pb-1 text-[0.65rem] font-semibold uppercase tracking-[0.08em] text-muted-foreground/80">
            Visualizacao
          </SelectLabel>
          <SelectItem
            value={allFarmsValue}
            className={cn(
              "group/item gap-3 rounded-lg py-2 pl-2 pr-9 transition-colors [&>span.absolute]:text-primary",
              value === allFarmsValue
                ? "bg-primary/[0.08] focus:bg-primary/[0.14]"
                : "focus:bg-primary/[0.06]"
            )}
          >
            <span
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors",
                value === allFarmsValue
                  ? "bg-primary !text-primary-foreground shadow-sm shadow-primary/20"
                  : "bg-primary/10 !text-primary group-hover/item:bg-primary/15"
              )}
            >
              <LayersIcon aria-hidden="true" className="size-4" />
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="text-sm font-semibold leading-tight !text-foreground">
                Geral
              </span>
              <span className="truncate text-xs leading-tight !text-muted-foreground">
                Visao consolidada das fazendas
              </span>
            </span>
          </SelectItem>
        </SelectGroup>
        {farms.length > 0 && (
          <>
            <SelectSeparator className="my-1.5" />
            <SelectGroup className="p-0">
              <div className="flex items-center justify-between px-2.5 pt-1.5 pb-1">
                <SelectLabel className="p-0 text-[0.65rem] font-semibold uppercase tracking-[0.08em] text-muted-foreground/80">
                  Fazendas
                </SelectLabel>
                <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-muted px-1.5 text-[0.6rem] font-semibold leading-none text-muted-foreground">
                  {farms.length}
                </span>
              </div>
              {farms.map((farm) => {
                const isSelected = farm.id === value
                return (
                  <SelectItem
                    key={farm.id}
                    value={farm.id}
                    className={cn(
                      "group/item gap-3 rounded-lg py-2 pl-2 pr-9 transition-colors [&>span.absolute]:text-primary",
                      isSelected
                        ? "bg-primary/[0.08] focus:bg-primary/[0.14]"
                        : "focus:bg-primary/[0.06]"
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors",
                        isSelected
                          ? "bg-primary !text-primary-foreground shadow-sm shadow-primary/20"
                          : "bg-muted !text-muted-foreground group-hover/item:bg-primary/10 group-hover/item:!text-primary"
                      )}
                    >
                      <MapPinIcon aria-hidden="true" className="size-4" />
                    </span>
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate text-sm font-semibold leading-tight !text-foreground">
                        {farm.name}
                      </span>
                      <span className="truncate text-xs leading-tight !text-muted-foreground">
                        Apenas esta fazenda
                      </span>
                    </span>
                  </SelectItem>
                )
              })}
            </SelectGroup>
          </>
        )}
      </SelectContent>
    </Select>
  )
}
