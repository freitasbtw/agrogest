import Image from "next/image"

import { cn } from "@/lib/utils"

type BrandMarkProps = {
  className?: string
  onDark?: boolean
  variant?: "default" | "header"
}

export function BrandMark({
  className,
  onDark = false,
  variant = "default",
}: BrandMarkProps) {
  const isHeader = variant === "header"

  return (
    <Image
      alt="AgroGest"
      className={cn(
        "w-auto shrink-0 object-contain",
        isHeader ? "h-12 mix-blend-normal" : "h-9",
        !isHeader &&
          (onDark
            ? "rounded-md bg-white p-1 mix-blend-normal"
            : "mix-blend-multiply dark:mix-blend-normal"),
        className
      )}
      height={isHeader ? 284 : 274}
      priority
      src={isHeader ? "/agrogest-header-logo.png" : "/agrogest-logo.png"}
      width={isHeader ? 900 : 299}
    />
  )
}
