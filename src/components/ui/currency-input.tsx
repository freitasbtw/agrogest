"use client"

import * as React from "react"

import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

type CurrencyInputProps = Omit<
  React.ComponentProps<"input">,
  "value" | "onChange" | "type"
> & {
  onChange: (value: string) => void
  value: string
}

// "1234.56" → "123456" (centavos como string inteira)
function toCentavos(raw: string): string {
  if (!raw) return ""
  const num = parseFloat(raw)
  if (isNaN(num)) return ""
  return String(Math.round(num * 100))
}

// "123456" → "1234.56" (string decimal para o parent)
function fromCentavos(centavos: string): string {
  if (!centavos) return ""
  const num = parseInt(centavos, 10)
  if (isNaN(num)) return ""
  return (num / 100).toFixed(2)
}

// "123456" → "R$ 1.234,56"
function formatCentavos(centavos: string): string {
  if (!centavos) return ""
  const num = parseInt(centavos, 10)
  if (isNaN(num)) return ""
  return (num / 100).toLocaleString("pt-BR", {
    currency: "BRL",
    style: "currency",
  })
}

export function CurrencyInput({
  className,
  onChange,
  value,
  ...props
}: CurrencyInputProps) {
  const [centavos, setCentavos] = React.useState(() => toCentavos(value))
  const inputRef = React.useRef<HTMLInputElement>(null)
  const prevValue = React.useRef(value)

  React.useEffect(() => {
    if (prevValue.current !== value) {
      prevValue.current = value
      setCentavos(toCentavos(value))
    }
  }, [value])

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    // Extrai apenas dígitos e remove zeros à esquerda
    const digits = e.target.value.replace(/\D/g, "")
    const normalized = digits === "" ? "" : String(parseInt(digits, 10))
    setCentavos(normalized)
    onChange(fromCentavos(normalized))

    // Mantém o cursor sempre no final (comportamento de caixa registradora)
    requestAnimationFrame(() => {
      if (inputRef.current) {
        const len = inputRef.current.value.length
        inputRef.current.setSelectionRange(len, len)
      }
    })
  }

  return (
    <Input
      {...props}
      className={cn(className)}
      inputMode="numeric"
      ref={inputRef}
      type="text"
      value={formatCentavos(centavos)}
      onChange={handleChange}
    />
  )
}
