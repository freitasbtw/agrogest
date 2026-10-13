"use client"

import { RotateCcwIcon } from "lucide-react"
import { useState } from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { defaultGmdProjection } from "@/lib/domain/finance"
import { cn } from "@/lib/utils"

type GmdTargetFieldProps = {
  className?: string
  id: string
  isUsingDefault: boolean
  label?: string
  onReset: () => void
  onValueChange: (value: number) => void
  value: number
}

function formatGmd(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: 2,
  }).format(value)
}

function parseGmd(value: string): number | null {
  const parsed = Number(value)

  if (!Number.isFinite(parsed)) {
    return null
  }

  return Math.min(4, Math.max(0, parsed))
}

export function useGmdProjectionTarget() {
  const [targetDailyGainKg, setTargetDailyGainKg] = useState<number>(
    defaultGmdProjection.dailyGainKg
  )
  const [isUsingDefaultGmd, setIsUsingDefaultGmd] = useState(true)

  function setCustomTargetDailyGainKg(value: number) {
    setTargetDailyGainKg(value)
    setIsUsingDefaultGmd(false)
  }

  function resetDefaultGmd() {
    setTargetDailyGainKg(defaultGmdProjection.dailyGainKg)
    setIsUsingDefaultGmd(true)
  }

  return {
    isUsingDefaultGmd,
    resetDefaultGmd,
    setCustomTargetDailyGainKg,
    targetDailyGainKg,
  }
}

export function GmdTargetField({
  className,
  id,
  isUsingDefault,
  label = "GMD kg/dia",
  onReset,
  onValueChange,
  value,
}: GmdTargetFieldProps) {
  function handleChange(nextValue: string) {
    const parsed = parseGmd(nextValue)

    if (parsed !== null) {
      onValueChange(parsed)
    }
  }

  const helperText = isUsingDefault
    ? `Padrao: ${defaultGmdProjection.category}, ${defaultGmdProjection.breed}, ${defaultGmdProjection.system}.`
    : "Usando valor ajustado para esta projecao."

  return (
    <div className={cn("space-y-1", className)}>
      <div className="flex items-center justify-between gap-2">
        <Label className="text-xs font-medium text-muted-foreground" htmlFor={id}>
          {label}
        </Label>
        <Badge variant={isUsingDefault ? "secondary" : "outline"}>
          {isUsingDefault ? "Padrao" : "Personalizado"}
        </Badge>
      </div>
      <div className="flex gap-2">
        <Input
          id={id}
          min={0}
          onChange={(event) => handleChange(event.target.value)}
          step={0.05}
          type="number"
          value={value}
        />
        {!isUsingDefault && (
          <Button
            aria-label="Restaurar GMD padrao"
            onClick={onReset}
            size="icon"
            title={`Restaurar padrao: ${formatGmd(
              defaultGmdProjection.dailyGainKg
            )} kg/dia`}
            type="button"
            variant="outline"
          >
            <RotateCcwIcon className="size-4" />
          </Button>
        )}
      </div>
      <p className="text-[11px] leading-snug text-muted-foreground" title={helperText}>
        {helperText}
      </p>
    </div>
  )
}
