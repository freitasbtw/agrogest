import Link from "next/link"
import { LeafIcon } from "lucide-react"

type AuthLayoutProps = {
  children: React.ReactNode
}

export default function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/40 px-4 py-8">
      <div className="flex w-full max-w-md flex-col gap-6">
        <Link href="/dashboard" className="flex items-center justify-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <LeafIcon aria-hidden="true" className="size-5" />
          </span>
          <span className="font-heading text-xl font-semibold">AgroGest Web</span>
        </Link>
        {children}
      </div>
    </main>
  )
}

