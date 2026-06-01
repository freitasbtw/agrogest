"use client"

import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react"
import { useTheme } from "next-themes"
import { useSyncExternalStore } from "react"

import { cn } from "@/lib/utils"

const OPTIONS = [
  { value: "light", label: "Tema claro", icon: SunIcon },
  { value: "dark", label: "Tema escuro", icon: MoonIcon },
  { value: "system", label: "Tema do sistema", icon: MonitorIcon },
] as const

type ThemeToggleProps = {
  className?: string
  /** "segmented" shows the three options inline; "button" cycles on click. */
  variant?: "segmented" | "button"
  /** Visual tone — "onDark" for dark surfaces (sidebar/landing), "default" otherwise. */
  tone?: "default" | "onDark"
}

// Mount guard without setState-in-effect: false on the server / first paint,
// true once hydrated. Avoids a theme-dependent hydration mismatch.
function subscribe() {
  return () => {}
}
function getSnapshot() {
  return true
}
function getServerSnapshot() {
  return false
}

export function ThemeToggle({
  className,
  variant = "segmented",
  tone = "default",
}: ThemeToggleProps) {
  const { theme, setTheme, resolvedTheme } = useTheme()
  const mounted = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  if (!mounted) {
    // Reserve layout space to avoid a layout shift once the toggle mounts.
    return (
      <div
        aria-hidden="true"
        className={cn(
          variant === "segmented" ? "h-9 w-[7.5rem]" : "size-9",
          "shrink-0 rounded-md",
          className
        )}
      />
    )
  }

  if (variant === "button") {
    const isDark = resolvedTheme === "dark"
    const Icon = isDark ? SunIcon : MoonIcon
    return (
      <button
        type="button"
        onClick={() => setTheme(isDark ? "light" : "dark")}
        aria-label={isDark ? "Ativar tema claro" : "Ativar tema escuro"}
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-md transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
          tone === "onDark"
            ? "text-sidebar-foreground/80 hover:bg-white/10 hover:text-white"
            : "text-muted-foreground hover:bg-muted hover:text-foreground",
          className
        )}
      >
        <Icon className="size-5" />
      </button>
    )
  }

  return (
    <div
      role="radiogroup"
      aria-label="Tema da interface"
      className={cn(
        "inline-flex items-center gap-0.5 rounded-lg p-0.5",
        tone === "onDark" ? "bg-white/10" : "bg-muted",
        className
      )}
    >
      {OPTIONS.map((option) => {
        const active = theme === option.value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={option.label}
            title={option.label}
            onClick={() => setTheme(option.value)}
            className={cn(
              "flex size-8 items-center justify-center rounded-md transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
              active
                ? tone === "onDark"
                  ? "bg-white/15 text-white shadow-sm"
                  : "bg-card text-foreground shadow-sm"
                : tone === "onDark"
                  ? "text-sidebar-foreground/70 hover:text-white"
                  : "text-muted-foreground hover:text-foreground"
            )}
          >
            <option.icon className="size-4" />
          </button>
        )
      })}
    </div>
  )
}
