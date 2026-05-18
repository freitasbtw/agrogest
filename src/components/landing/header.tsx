"use client"

import Link from "next/link"
import { useEffect, useState, useSyncExternalStore } from "react"
import { ArrowRightIcon, MenuIcon, XIcon } from "lucide-react"

import { BrandMark } from "@/components/brand-mark"
import { cn } from "@/lib/utils"

const NAV = [
  { label: "Produto", href: "#produto" },
  { label: "Como funciona", href: "#fluxo" },
  { label: "Perguntas", href: "#faq" },
]

function subscribeScroll(callback: () => void) {
  if (typeof window === "undefined") return () => {}
  window.addEventListener("scroll", callback, { passive: true })
  return () => window.removeEventListener("scroll", callback)
}

function getScrolled() {
  if (typeof window === "undefined") return false
  return window.scrollY > 12
}

function getScrolledServer() {
  return false
}

export function LandingHeader() {
  const scrolled = useSyncExternalStore(
    subscribeScroll,
    getScrolled,
    getScrolledServer,
  )
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prev
    }
  }, [open])

  return (
    <header
      className={cn(
        "sticky top-0 z-50 w-full transition-all duration-300",
        scrolled
          ? "border-b border-border/60 bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/65"
          : "border-b border-transparent bg-transparent",
      )}
    >
      <div
        className={cn(
          "mx-auto flex max-w-7xl items-center justify-between px-4 transition-all duration-300 sm:px-6 lg:px-8",
          scrolled ? "h-14" : "h-16",
        )}
      >
        <Link href="/" aria-label="AgroGest" className="group flex items-center gap-2">
          <BrandMark
            className={cn(
              "w-auto transition-all duration-300",
              scrolled ? "h-7" : "h-8",
            )}
          />
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative rounded-md px-3 py-1.5 text-sm font-medium transition",
                scrolled
                  ? "text-muted-foreground hover:text-foreground"
                  : "text-white/85 hover:text-white",
              )}
            >
              <span className="relative">
                {item.label}
                <span className="absolute -bottom-0.5 left-0 h-px w-0 bg-primary transition-all duration-300 group-hover:w-full" />
              </span>
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <Link
            href="/login"
            className={cn(
              "rounded-md px-3 py-1.5 text-sm font-medium transition",
              scrolled
                ? "text-muted-foreground hover:text-foreground"
                : "text-white/85 hover:text-white",
            )}
          >
            Entrar
          </Link>
          <Link
            href="/register"
            className={cn(
              "group inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
              scrolled
                ? "bg-foreground text-background hover:bg-foreground/90"
                : "bg-white text-foreground hover:bg-white/90",
            )}
          >
            Começar agora
            <ArrowRightIcon
              className="size-3.5 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>

        <button
          type="button"
          className={cn(
            "inline-flex size-9 items-center justify-center rounded-md transition md:hidden",
            scrolled
              ? "border border-border bg-card text-foreground hover:bg-muted"
              : "border border-white/30 bg-white/10 text-white hover:bg-white/20",
          )}
          aria-label={open ? "Fechar menu" : "Abrir menu"}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? (
            <XIcon className="size-4" aria-hidden="true" />
          ) : (
            <MenuIcon className="size-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Mobile panel */}
      <div
        className={cn(
          "md:hidden",
          "overflow-hidden transition-[max-height,opacity] duration-300",
          open ? "max-h-[420px] opacity-100" : "max-h-0 opacity-0",
        )}
        aria-hidden={!open}
      >
        <div className="border-t border-border bg-background/95 px-4 pb-5 pt-3 backdrop-blur-md sm:px-6">
          <nav className="flex flex-col">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="-mx-2 flex items-center justify-between rounded-md px-2 py-3 text-base font-medium text-foreground transition hover:bg-muted"
              >
                {item.label}
                <ArrowRightIcon className="size-4 text-muted-foreground" aria-hidden="true" />
              </Link>
            ))}
          </nav>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <Link
              href="/login"
              onClick={() => setOpen(false)}
              className="inline-flex h-11 items-center justify-center rounded-lg border border-border bg-card text-sm font-semibold text-foreground"
            >
              Entrar
            </Link>
            <Link
              href="/register"
              onClick={() => setOpen(false)}
              className="inline-flex h-11 items-center justify-center rounded-lg bg-foreground text-sm font-semibold text-background"
            >
              Criar conta
            </Link>
          </div>
        </div>
      </div>
    </header>
  )
}
