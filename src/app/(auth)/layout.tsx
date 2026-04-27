import Link from "next/link"

import { BrandMark } from "@/components/brand-mark"

type AuthLayoutProps = {
  children: React.ReactNode
}

export default function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/40 px-4 py-8">
      <div className="flex w-full max-w-md flex-col gap-6">
        <Link href="/dashboard" className="flex items-center justify-center gap-2">
          <BrandMark />
          <span className="font-heading text-xl font-semibold">AgroGest Web</span>
        </Link>
        {children}
      </div>
    </main>
  )
}
