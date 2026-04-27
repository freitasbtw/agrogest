import type { SVGProps } from "react"

import { cn } from "@/lib/utils"

export function BrandMark({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      aria-hidden="true"
      className={cn("size-9 shrink-0", className)}
      fill="none"
      viewBox="0 0 512 512"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <rect fill="#246B3D" height="512" rx="112" width="512" />
      <path
        d="M145 362L245 146C249 137 263 137 267 146L367 362"
        stroke="#F7FAF2"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="42"
      />
      <path
        d="M199 294H313"
        stroke="#D9B45D"
        strokeLinecap="round"
        strokeWidth="34"
      />
      <path
        d="M260 172C307 168 352 124 376 82C382 141 349 205 285 224C271 228 260 215 260 172Z"
        fill="#BEE07A"
      />
    </svg>
  )
}
