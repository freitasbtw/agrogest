"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  BarChart3Icon,
  BeefIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClipboardListIcon,
  HandshakeIcon,
  LayoutDashboardIcon,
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
import type { FarmPermissionScope } from "@/lib/domain/farm-permissions"
import { cn } from "@/lib/utils"

type AppShellProps = {
  accessProfile: {
    readableScopes: FarmPermissionScope[]
  }
  children: React.ReactNode
  userEmail: string
}

type NavItem = {
  href: string
  icon: React.ElementType
  label: string
  scope?: FarmPermissionScope
}

type NavGroup = {
  items: NavItem[]
}

const navigationGroups: NavGroup[] = [
  {
    items: [
      { href: "/dashboard", icon: LayoutDashboardIcon, label: "Dashboard", scope: "dashboard" },
      { href: "/analytics", icon: BarChart3Icon, label: "Analises", scope: "analytics" },
      { href: "/farms", icon: MapPinnedIcon, label: "Fazendas", scope: "farms" },
      { href: "/animals", icon: BeefIcon, label: "Animais", scope: "animals" },
      { href: "/losses", icon: SkullIcon, label: "Baixas", scope: "losses" },
      { href: "/expenses", icon: ReceiptTextIcon, label: "Despesas", scope: "expenses" },
      { href: "/sales", icon: HandshakeIcon, label: "Vendas", scope: "sales" },
    ],
  },
  {
    items: [
      { href: "/settings", icon: SlidersHorizontalIcon, label: "Parâmetros" },
      { href: "/audit", icon: ClipboardListIcon, label: "Logs", scope: "audit" },
      { href: "/account", icon: UserIcon, label: "Conta" },
    ],
  },
]

const scopeByHref: Partial<Record<string, FarmPermissionScope>> = {
  "/settings": "settings",
}

export function AppShell({ accessProfile, children, userEmail }: AppShellProps) {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)
  const readableScopes = new Set(accessProfile.readableScopes)
  const visibleNavigationGroups = navigationGroups
    .map((group) => ({
      items: group.items.filter((item) => {
        const scope = item.scope ?? scopeByHref[item.href]

        return !scope || readableScopes.has(scope)
      }),
    }))
    .filter((group) => group.items.length > 0)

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
              <BrandMark onDark className="h-10 w-auto" />
            </Link>
          )}
          <button
            aria-label={collapsed ? "Expandir menu" : "Recolher menu"}
            onClick={() => setCollapsed((v) => !v)}
            className="flex size-8 items-center justify-center rounded-md text-sidebar-foreground/60 transition-colors hover:bg-white/10 hover:text-white"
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
          {visibleNavigationGroups.map((group, groupIndex) => (
            <div key={groupIndex} className="flex flex-col gap-1">
              {groupIndex > 0 && (
                <div className="mx-1 my-1.5 border-t border-sidebar-border" />
              )}
              {group.items.map((item) => {
                const active = isActive(item.href)
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={collapsed ? item.label : undefined}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative flex h-10 items-center gap-3 rounded-lg text-sm font-medium transition-all duration-200",
                      collapsed ? "w-10 justify-center" : "px-3.5",
                      active
                        ? "bg-white/10 text-white before:absolute before:left-0 before:top-1.5 before:bottom-1.5 before:w-[3px] before:rounded-r-full before:bg-accent"
                        : "text-sidebar-foreground/85 hover:bg-white/[0.06] hover:text-white"
                    )}
                  >
                    <item.icon
                      aria-hidden="true"
                      className={cn("size-4.5 shrink-0 transition-colors", active ? "text-white" : "text-sidebar-foreground/70")}
                    />
                    {!collapsed && item.label}
                  </Link>
                )
              })}
            </div>
          ))}
        </nav>

        {/* Footer */}
        <div
          className={cn(
            "flex flex-col gap-2 border-t border-sidebar-border p-3",
            collapsed && "items-center"
          )}
        >
          {!collapsed && (
            <p className="truncate px-2 text-xs font-medium text-sidebar-foreground/60">{userEmail}</p>
          )}
          <LogoutButton
            iconOnly={collapsed}
            className={cn(
              "text-sidebar-foreground/80 hover:bg-white/10 hover:text-white",
              collapsed ? "size-10" : "w-full justify-start px-2"
            )}
            variant="ghost"
          />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Header mobile */}
        <header className="flex h-14 items-center justify-between border-b border-sidebar-border bg-sidebar px-4 text-sidebar-foreground lg:hidden">
          <Link href="/dashboard">
            <BrandMark onDark className="h-9 w-auto" />
          </Link>
          <LogoutButton
            iconOnly
            variant="ghost"
            className="text-sidebar-foreground/80 hover:bg-white/10 hover:text-white"
          />
        </header>

        {/* Nav mobile */}
        <nav className="flex max-w-full items-center gap-1.5 overflow-x-auto border-b bg-card px-4 py-2.5 lg:hidden">
          {visibleNavigationGroups.map((group, groupIndex) => (
            <div key={groupIndex} className="flex shrink-0 items-center gap-1.5">
              {groupIndex > 0 && (
                <div className="mx-0.5 h-5 w-px shrink-0 bg-border" />
              )}
              {group.items.map((item) => {
                const active = isActive(item.href)
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex h-9 shrink-0 items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors",
                      active
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    <item.icon aria-hidden="true" className="size-4 shrink-0" />
                    {item.label}
                  </Link>
                )
              })}
            </div>
          ))}
        </nav>

        <main className="flex min-w-0 flex-1 flex-col overflow-y-auto px-4 py-6 [scrollbar-gutter:stable] sm:px-6 sm:py-8 lg:px-8 lg:py-10">
          {children}
        </main>
        <AiChatWidget />
      </div>
    </div>
  )
}
