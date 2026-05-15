import Image from "next/image"

import { cn } from "@/lib/utils"

type BrandMarkProps = {
  className?: string
}

export function BrandMark({ className }: BrandMarkProps) {
  return (
    <Image
      alt="AgroGest"
      className={cn("h-9 w-auto shrink-0 object-contain mix-blend-multiply dark:mix-blend-normal", className)}
      height={274}
      priority
      src="/agrogest-logo.png"
      width={299}
    />
  )
}
