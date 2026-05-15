import Image from "next/image"

import { cn } from "@/lib/utils"

type BrandMarkProps = {
  className?: string
  onDark?: boolean
}

export function BrandMark({ className, onDark = false }: BrandMarkProps) {
  return (
    <Image
      alt="AgroGest"
      className={cn(
        "h-9 w-auto shrink-0 object-contain",
        onDark
          ? "rounded-md bg-white p-1 mix-blend-normal"
          : "mix-blend-multiply dark:mix-blend-normal",
        className
      )}
      height={274}
      priority
      src="/agrogest-logo.png"
      width={299}
    />
  )
}
