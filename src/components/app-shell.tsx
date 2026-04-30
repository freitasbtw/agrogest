"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  BeefIcon,
  ChartNoAxesCombinedIcon,
  HandshakeIcon,
  LogOutIcon,
  MapPinnedIcon,
  ReceiptTextIcon,
  SkullIcon,
  SlidersHorizontalIcon,
} from "lucide-react"

import { signOut } from "@/app/(app)/actions"
import { BrandMark } from "@/components/brand-mark"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"

type AppShellProps = {
  children: React.ReactNode
  userEmail: string
}

const navigation = [
  {
    href: "/dashboard",
    icon: ChartNoAxesCombinedIcon,
    label: "Dashboard",
  },
  {
    href: "/farms",
    icon: MapPinnedIcon,
    label: "Fazendas",
  },
  {
    href: "/animals",
    icon: BeefIcon,
    label: "Animais",
  },
  {
    href: "/losses",
    icon: SkullIcon,
    label: "Baixas",
  },
  {
    href: "/expenses",
    icon: ReceiptTextIcon,
    label: "Financeiro",
  },
  {
    href: "/sales",
    icon: HandshakeIcon,
    label: "Vendas",
  },
  {
    href: "/settings",
    icon: SlidersHorizontalIcon,
    label: "Parametros",
  },
]

export function AppShell({ children, userEmail }: AppShellProps) {
  const pathname = usePathname()

  function isActive(href: string) {
    return pathname === href || pathname.startsWith(href + "/")
  }

  return (
    <div className="flex min-h-screen w-full max-w-full overflow-x-hidden bg-background">
      <aside className="hidden w-64 shrink-0 border-r bg-sidebar text-sidebar-foreground lg:flex lg:flex-col">
        <div className="flex h-16 items-center gap-2 px-5">
          <BrandMark />
          <div className="flex flex-col">
            <span className="font-heading text-base font-semibold">AgroGest</span>
            <span className="text-xs text-muted-foreground">Gestao SaaS</span>
          </div>
        </div>
        <Separator />
        <nav className="flex flex-1 flex-col gap-1 p-3">
          {navigation.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={cn(
                "flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors",
                isActive(item.href)
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              )}
            >
              <item.icon aria-hidden="true" className="size-4" />
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex flex-col gap-3 border-t p-3">
          <div className="truncate text-xs text-muted-foreground">{userEmail}</div>
          <form action={signOut}>
            <Button className="w-full justify-start" type="submit" variant="outline">
              <LogOutIcon data-icon="inline-start" />
              Sair
            </Button>
          </form>
        </div>
      </aside>
      <div className="flex min-w-0 max-w-full flex-1 flex-col overflow-x-hidden">
        <header className="flex h-16 items-center justify-between border-b bg-background px-4 lg:hidden">
          <Link href="/dashboard" className="flex items-center gap-2 font-semibold">
            <BrandMark className="size-7" />
            AgroGest
          </Link>
          <form action={signOut}>
            <Button size="icon" type="submit" variant="outline">
              <LogOutIcon aria-label="Sair" />
            </Button>
          </form>
        </header>
        <nav className="flex max-w-full gap-2 overflow-x-auto border-b bg-background px-3 py-2 lg:hidden">
          {navigation.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={cn(
                "flex h-10 shrink-0 items-center gap-2 rounded-lg border px-3 text-sm font-medium transition-colors",
                isActive(item.href)
                  ? "border-primary bg-primary/10 text-primary"
                  : "text-muted-foreground"
              )}
            >
              <item.icon aria-hidden="true" className="size-4" />
              {item.label}
            </Link>
          ))}
        </nav>
        <main className="mx-auto flex w-full max-w-screen-2xl min-w-0 flex-1 flex-col overflow-x-hidden px-3 py-4 sm:px-6 sm:py-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  )
}
