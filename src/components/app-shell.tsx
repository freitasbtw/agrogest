"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  BeefIcon,
  ChartNoAxesCombinedIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClipboardListIcon,
  HandshakeIcon,
  MapPinnedIcon,
  ReceiptTextIcon,
  SkullIcon,
  SlidersHorizontalIcon,
  UserIcon,
} from "lucide-react"
import { useState } from "react"

import { AiChatWidget } from "@/components/ai-chat-widget"
import { LogoutButton } from "@/components/auth/logout-button"
import { BrandMark } from "@/components/brand-mark"
import { cn } from "@/lib/utils"

type AppShellProps = {
  children: React.ReactNode
  userEmail: string
}

const navigation = [
  { href: "/dashboard", icon: ChartNoAxesCombinedIcon, label: "Dashboard" },
  { href: "/analytics", icon: ChartNoAxesCombinedIcon, label: "Analises" },
  { href: "/farms", icon: MapPinnedIcon, label: "Fazendas" },
  { href: "/animals", icon: BeefIcon, label: "Animais" },
  { href: "/losses", icon: SkullIcon, label: "Baixas" },
  { href: "/expenses", icon: ReceiptTextIcon, label: "Despesas" },
  { href: "/sales", icon: HandshakeIcon, label: "Vendas" },
  { href: "/settings", icon: SlidersHorizontalIcon, label: "Parâmetros" },
  { href: "/audit", icon: ClipboardListIcon, label: "Logs" },
  { href: "/account", icon: UserIcon, label: "Conta" },
]

export function AppShell({ children, userEmail }: AppShellProps) {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)

  function isActive(href: string) {
    return pathname === href || pathname.startsWith(href + "/")
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      {/* Sidebar desktop */}
      <aside
        className={cn(
          "hidden shrink-0 overflow-hidden border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 ease-in-out lg:flex lg:flex-col",
          collapsed ? "w-[52px]" : "w-60"
        )}
      >
        {/* Logo + toggle */}
        <div
          className={cn(
            "flex h-20 items-center",
            collapsed ? "justify-center" : "justify-between px-6"
          )}
        >
          {!collapsed && (
            <Link href="/dashboard" className="transition-opacity hover:opacity-80">
              <BrandMark className="h-12 w-auto mix-blend-multiply" />
            </Link>
          )}
          <button
            aria-label={collapsed ? "Expandir menu" : "Recolher menu"}
            onClick={() => setCollapsed((v) => !v)}
            className="flex size-8 items-center justify-center rounded-md text-sidebar-foreground/50 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          >
            {collapsed ? (
              <ChevronRightIcon className="size-4" />
            ) : (
              <ChevronLeftIcon className="size-4" />
            )}
          </button>
        </div>

        <div className="mx-4 border-t border-sidebar-border" />

        <nav className="flex flex-1 flex-col gap-1 p-3">
          {navigation.map((item) => {
            const active = isActive(item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-10 items-center gap-3 rounded-lg text-sm font-medium transition-all duration-200",
                  collapsed ? "w-10 justify-center" : "px-3.5",
                  active
                    ? "bg-primary/[0.08] text-primary"
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                )}
              >
                <item.icon
                  aria-hidden="true"
                  className={cn("size-4.5 shrink-0 transition-colors", active ? "text-primary" : "text-sidebar-foreground/70")}
                />
                {!collapsed && item.label}
              </Link>
            )
          })}
        </nav>

        {/* Footer */}
        <div
          className={cn(
            "flex flex-col gap-2 border-t border-sidebar-border p-3",
            collapsed && "items-center"
          )}
        >
          {!collapsed && (
            <p className="truncate px-2 text-xs font-medium text-sidebar-foreground/50">{userEmail}</p>
          )}
          <LogoutButton
            iconOnly={collapsed}
            className={cn(
              "text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              collapsed ? "size-10" : "w-full justify-start px-2"
            )}
            variant="ghost"
          />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Header mobile */}
        <header className="flex h-14 items-center justify-between border-b bg-background px-4 lg:hidden">
          <Link href="/dashboard">
            <BrandMark className="h-10 w-auto" />
          </Link>
          <LogoutButton iconOnly variant="outline" />
        </header>

        {/* Nav mobile */}
        <nav className="flex max-w-full gap-1.5 overflow-x-auto border-b bg-background px-4 py-2.5 lg:hidden">
          {navigation.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={cn(
                "flex h-9 shrink-0 items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors",
                isActive(item.href)
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted"
              )}
            >
              <item.icon aria-hidden="true" className="size-4 shrink-0" />
              {item.label}
            </Link>
          ))}
        </nav>

        <main className="mx-auto flex w-full max-w-screen-2xl min-w-0 flex-1 flex-col overflow-y-auto px-4 py-6 [scrollbar-gutter:stable] sm:px-6 sm:py-8 lg:px-8 lg:py-10">
          {children}
        </main>
        <AiChatWidget />
      </div>
    </div>
  )
}
