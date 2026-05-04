import Image from "next/image"

import { cn } from "@/lib/utils"

type BrandMarkProps = {
  className?: string
}

export function BrandMark({ className }: BrandMarkProps) {
  return (
    <Image
      alt="AgroGest"
      className={cn("h-9 w-auto shrink-0 object-contain", className)}
      height={54}
      priority
      src="/agrogest-logo.png"
      width={162}
    />
  )
}
