"use client"

import {
  Children,
  isValidElement,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ElementType,
  type ReactElement,
  type ReactNode,
} from "react"

import { cn } from "@/lib/utils"

type RevealProps = {
  as?: ElementType
  delay?: number
  y?: number
  duration?: number
  once?: boolean
  className?: string
  style?: CSSProperties
  children: ReactNode
}

function subscribeReducedMotion(callback: () => void) {
  if (typeof window === "undefined") return () => {}
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
  mq.addEventListener?.("change", callback)
  return () => mq.removeEventListener?.("change", callback)
}

function getReducedMotion() {
  if (typeof window === "undefined") return false
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

function getServerReducedMotion() {
  return false
}

export function useReducedMotion() {
  return useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotion,
    getServerReducedMotion,
  )
}

function useInView<T extends Element>(
  ref: React.RefObject<T | null>,
  once = true,
) {
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node || typeof IntersectionObserver === "undefined") return

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true)
            if (once) observer.disconnect()
          } else if (!once) {
            setInView(false)
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [ref, once])

  return inView
}

export function Reveal({
  as: Tag = "div",
  delay = 0,
  y = 14,
  duration = 620,
  once = true,
  className,
  style,
  children,
}: RevealProps) {
  const ref = useRef<HTMLElement | null>(null)
  const inView = useInView(ref, once)
  const reduced = useReducedMotion()

  const animateOut = !inView && !reduced

  return (
    <Tag
      ref={ref as React.Ref<HTMLElement>}
      className={cn(
        "motion-reveal",
        inView && "motion-reveal--in",
        className,
      )}
      style={{
        ...style,
        transform: animateOut ? `translateY(${y}px)` : "none",
        opacity: animateOut ? 0 : 1,
        transition: reduced
          ? "none"
          : `opacity ${duration}ms cubic-bezier(.2,.7,.2,1) ${delay}ms, transform ${duration}ms cubic-bezier(.2,.7,.2,1) ${delay}ms`,
        willChange: "transform, opacity",
      }}
    >
      {children}
    </Tag>
  )
}

type StaggerProps = {
  as?: ElementType
  className?: string
  step?: number
  startDelay?: number
  y?: number
  duration?: number
  children: ReactNode
}

export function Stagger({
  as: Tag = "div",
  className,
  step = 70,
  startDelay = 0,
  y = 16,
  duration = 620,
  children,
}: StaggerProps) {
  const items = Children.toArray(children).filter(isValidElement)

  return (
    <Tag className={className}>
      {items.map((child, index) => (
        <Reveal
          key={(child as ReactElement<{ key?: string | number }>).key ?? index}
          delay={startDelay + index * step}
          y={y}
          duration={duration}
          className="contents"
        >
          {child}
        </Reveal>
      ))}
    </Tag>
  )
}

type CountUpProps = {
  to: number
  duration?: number
  decimals?: number
  className?: string
  suffix?: string
  prefix?: string
}

function formatValue(value: number, decimals: number) {
  if (decimals > 0) {
    return value.toLocaleString("pt-BR", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })
  }
  return Math.round(value).toLocaleString("pt-BR")
}

export function CountUp({
  to,
  duration = 1400,
  decimals = 0,
  className,
  suffix = "",
  prefix = "",
}: CountUpProps) {
  const ref = useRef<HTMLSpanElement | null>(null)
  const inView = useInView(ref, true)
  const reduced = useReducedMotion()
  const [value, setValue] = useState(() => (reduced ? to : 0))

  useEffect(() => {
    if (!inView || reduced) return
    let raf = 0
    const start = performance.now()

    const tick = (now: number) => {
      const elapsed = now - start
      const t = Math.min(1, elapsed / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      setValue(to * eased)
      if (t < 1) raf = requestAnimationFrame(tick)
      else setValue(to)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [inView, reduced, to, duration])

  const display = formatValue(reduced ? to : value, decimals)

  return (
    <span ref={ref} className={className}>
      {prefix}
      {display}
      {suffix}
    </span>
  )
}
