"use client"

import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import {
  BarChart3Icon,
  ClipboardListIcon,
  LayoutDashboardIcon,
  MapPinnedIcon,
  MenuIcon,
  PanelsTopLeftIcon,
  SlidersHorizontalIcon,
  UserIcon,
  XIcon,
} from "lucide-react"
import { useEffect, useState } from "react"

import { AiChatWidget } from "@/components/ai-chat-widget"
import { LogoutButton } from "@/components/auth/logout-button"
import { BrandMark } from "@/components/brand-mark"
import { ThemeToggle } from "@/components/theme-toggle"
import {
  FarmViewSelect,
  type FarmViewOption,
} from "@/components/farm-view-select"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { FarmPermissionScope } from "@/lib/domain/farm-permissions"
import { cn } from "@/lib/utils"

type AppShellProps = {
  accessProfile: {
    readableScopes: FarmPermissionScope[]
  }
  children: React.ReactNode
  farms: FarmViewOption[]
  userEmail: string
}

type NavItem = {
  href: string
  icon: React.ElementType
  label: string
  scope?: FarmPermissionScope
  scopes?: FarmPermissionScope[]
}

const primaryNavItems: NavItem[] = [
  { href: "/inicio", icon: LayoutDashboardIcon, label: "Início", scope: "dashboard" },
  { href: "/analises", icon: BarChart3Icon, label: "Análises", scope: "analytics" },
  { href: "/fazendas", icon: MapPinnedIcon, label: "Fazendas", scope: "farms" },
  {
    href: "/gestao",
    icon: PanelsTopLeftIcon,
    label: "Gestão",
    scopes: ["animals", "losses", "expenses", "sales"],
  },
]

const secondaryNavItems: NavItem[] = [
  { href: "/configuracoes", icon: SlidersHorizontalIcon, label: "Parâmetros", scope: "settings" },
  { href: "/auditoria", icon: ClipboardListIcon, label: "Logs", scope: "audit" },
  { href: "/conta", icon: UserIcon, label: "Conta" },
]

function getInitials(email: string) {
  const cleaned = email.trim()
  if (cleaned.length === 0) return "?"
  const namePart = cleaned.split("@")[0] ?? cleaned
  const segments = namePart.split(/[._-]+/).filter(Boolean)
  if (segments.length === 0) return cleaned.slice(0, 2).toUpperCase()
  if (segments.length === 1) return segments[0].slice(0, 2).toUpperCase()
  return (segments[0][0] + segments[1][0]).toUpperCase()
}

function selectedFarmIdFromParams(
  searchParams: URLSearchParams,
  farms: FarmViewOption[]
) {
  const farmId = searchParams.get("farmId")

  return farmId && farms.some((farm) => farm.id === farmId) ? farmId : null
}

function hrefWithFarmId(href: string, farmId: string | null) {
  if (!farmId) return href

  return `${href}?farmId=${encodeURIComponent(farmId)}`
}

export function AppShell({
  accessProfile,
  children,
  farms,
  userEmail,
}: AppShellProps) {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [mobileOpen, setMobileOpen] = useState(false)
  const readableScopes = new Set(accessProfile.readableScopes)
  const selectedFarmId = selectedFarmIdFromParams(searchParams, farms)

  const visiblePrimary = primaryNavItems.filter(
    (item) =>
      (!item.scope || readableScopes.has(item.scope)) &&
      (!item.scopes || item.scopes.some((scope) => readableScopes.has(scope)))
  )
  const visibleSecondary = secondaryNavItems.filter(
    (item) =>
      (!item.scope || readableScopes.has(item.scope)) &&
      (!item.scopes || item.scopes.some((scope) => readableScopes.has(scope)))
  )

  function isActive(href: string) {
    return pathname === href || pathname.startsWith(href + "/")
  }

  const [lastPathname, setLastPathname] = useState(pathname)
  if (lastPathname !== pathname) {
    setLastPathname(pathname)
    if (mobileOpen) setMobileOpen(false)
  }

  useEffect(() => {
    if (!mobileOpen) return
    const original = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = original
    }
  }, [mobileOpen])

  const initials = getInitials(userEmail)

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <a
        href="#conteudo-principal"
        className="sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:left-4 focus-visible:top-3 focus-visible:z-50 focus-visible:rounded-md focus-visible:bg-primary focus-visible:px-4 focus-visible:py-2 focus-visible:text-sm focus-visible:font-medium focus-visible:text-primary-foreground focus-visible:shadow-lg focus-visible:outline-none"
      >
        Pular para o conteúdo
      </a>
      <header className="sticky top-0 z-40 w-full border-b border-sidebar-border bg-sidebar text-sidebar-foreground shadow-sm">
        <div className="relative flex h-[4.5rem] w-full items-center gap-3 pl-0 pr-4 sm:gap-4 sm:pl-1 sm:pr-6 lg:pl-2 lg:pr-8">
          {/* Left cluster: Logo + FarmViewSelect */}
          <div className="flex shrink-0 items-center gap-3 sm:gap-4">
            <Link
              href={hrefWithFarmId("/inicio", selectedFarmId)}
              className="flex shrink-0 items-center transition-opacity hover:opacity-90"
            >
              <BrandMark
                variant="header"
                className="h-14 max-w-[220px] sm:h-16 sm:max-w-[260px]"
              />
            </Link>

            <FarmViewSelect className="hidden lg:flex" farms={farms} />
          </div>

          {/* Desktop nav — absolutely centered to the header width */}
          <nav className="pointer-events-none absolute left-1/2 hidden -translate-x-1/2 items-center gap-1 lg:flex">
            {visiblePrimary.map((item) => {
              const active = isActive(item.href)
              return (
                <Link
                  key={item.href}
                  href={hrefWithFarmId(item.href, selectedFarmId)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "pointer-events-auto flex h-9 items-center gap-2 rounded-md px-3 text-sm font-medium transition-colors",
                    active
                      ? "bg-white/12 text-white"
                      : "text-sidebar-foreground/85 hover:bg-white/[0.07] hover:text-white"
                  )}
                >
                  <item.icon aria-hidden="true" className="size-4 shrink-0" />
                  {item.label}
                </Link>
              )
            })}
          </nav>

          {/* Right area: user menu (desktop) + mobile toggle */}
          <div className="ml-auto flex items-center gap-2">
            {/* Desktop user dropdown */}
            <div className="hidden lg:block">
              <DropdownMenu>
                <DropdownMenuTrigger
                  className={cn(
                    "flex h-10 items-center gap-2 rounded-full pl-1 pr-3 text-sm font-medium text-sidebar-foreground/90 transition-colors outline-none",
                    "hover:bg-white/[0.08] hover:text-white",
                    "data-popup-open:bg-white/10 data-popup-open:text-white"
                  )}
                  aria-label="Abrir menu do usuário"
                >
                  <span className="flex size-8 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">
                    {initials}
                  </span>
                  <span className="max-w-[160px] truncate">{userEmail}</span>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel className="truncate">{userEmail}</DropdownMenuLabel>
                    {visibleSecondary.length > 0 && <DropdownMenuSeparator />}
                    {visibleSecondary.map((item) => (
                      <DropdownMenuItem
                        key={item.href}
                        render={
                          <Link href={hrefWithFarmId(item.href, selectedFarmId)}>
                            <item.icon aria-hidden="true" />
                            {item.label}
                          </Link>
                        }
                      />
                    ))}
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <div className="flex items-center justify-between gap-2 px-1.5 py-1">
                    <span className="text-xs font-medium text-muted-foreground">
                      Tema
                    </span>
                    <ThemeToggle variant="segmented" />
                  </div>
                  <DropdownMenuSeparator />
                  <div className="p-1">
                    <LogoutButton
                      className="w-full justify-start"
                      variant="ghost"
                    />
                  </div>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {/* Mobile toggle */}
            <button
              type="button"
              aria-label={mobileOpen ? "Fechar menu" : "Abrir menu"}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((v) => !v)}
              className="flex size-10 items-center justify-center rounded-md text-sidebar-foreground/80 transition-colors hover:bg-white/10 hover:text-white lg:hidden"
            >
              {mobileOpen ? (
                <XIcon className="size-5" />
              ) : (
                <MenuIcon className="size-5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile panel */}
        {mobileOpen && (
          <>
            <button
              type="button"
              aria-label="Fechar menu"
              onClick={() => setMobileOpen(false)}
              className="fixed inset-x-0 top-[4.5rem] bottom-0 z-30 bg-black/40 lg:hidden"
            />
            <div
              id="mobile-nav-panel"
              className="absolute inset-x-0 top-full z-40 max-h-[calc(100vh-4.5rem)] overflow-y-auto border-t border-sidebar-border bg-sidebar text-sidebar-foreground shadow-lg lg:hidden"
            >
              <div className="flex items-center gap-3 border-b border-sidebar-border px-4 py-3">
                <span className="flex size-9 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground">
                  {initials}
                </span>
                <p className="min-w-0 truncate text-sm font-medium">{userEmail}</p>
              </div>
              <div className="border-b border-sidebar-border p-3">
                <FarmViewSelect
                  className="w-full max-w-none justify-between"
                  farms={farms}
                  onChange={() => setMobileOpen(false)}
                />
              </div>
              <nav className="flex flex-col gap-1 p-3">
                {visiblePrimary.map((item) => {
                  const active = isActive(item.href)
                  return (
                    <Link
                      key={item.href}
                      href={hrefWithFarmId(item.href, selectedFarmId)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
                        active
                          ? "bg-white/12 text-white"
                          : "text-sidebar-foreground/85 hover:bg-white/[0.07] hover:text-white"
                      )}
                    >
                      <item.icon aria-hidden="true" className="size-5 shrink-0" />
                      {item.label}
                    </Link>
                  )
                })}
                {visibleSecondary.length > 0 && (
                  <div className="my-1 border-t border-sidebar-border" />
                )}
                {visibleSecondary.map((item) => {
                  const active = isActive(item.href)
                  return (
                    <Link
                      key={item.href}
                      href={hrefWithFarmId(item.href, selectedFarmId)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
                        active
                          ? "bg-white/12 text-white"
                          : "text-sidebar-foreground/85 hover:bg-white/[0.07] hover:text-white"
                      )}
                    >
                      <item.icon aria-hidden="true" className="size-5 shrink-0" />
                      {item.label}
                    </Link>
                  )
                })}
              </nav>
              <div className="flex items-center justify-between gap-3 border-t border-sidebar-border px-4 py-3">
                <span className="text-sm font-medium text-sidebar-foreground/85">
                  Tema
                </span>
                <ThemeToggle variant="segmented" tone="onDark" />
              </div>
              <div className="border-t border-sidebar-border p-3">
                <LogoutButton
                  className="w-full justify-start text-sidebar-foreground/85 hover:bg-white/10 hover:text-white"
                  variant="ghost"
                />
              </div>
            </div>
          </>
        )}
      </header>

      <main
        id="conteudo-principal"
        tabIndex={-1}
        className="flex min-w-0 flex-1 flex-col px-4 py-6 outline-none sm:px-6 sm:py-8 lg:px-8 lg:py-10"
      >
        {children}
      </main>
      <AiChatWidget />
    </div>
  )
}
