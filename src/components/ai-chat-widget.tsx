"use client"

import {
  BotIcon,
  Loader2Icon,
  SendIcon,
  UserIcon,
  XIcon,
} from "lucide-react"
import { type FormEvent, useEffect, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { apiErrorMessage, readResponseJson } from "@/lib/client/api"
import { cn } from "@/lib/utils"

type ChatMessage = {
  content: string
  role: "assistant" | "user"
}

const initialMessage: ChatMessage = {
  content: "Olá. Posso ajudar com lotes, GMD, despesas, vendas e análises.",
  role: "assistant",
}

function isAiChatResponse(payload: unknown): payload is { message: string } {
  return (
    typeof payload === "object" &&
    payload !== null &&
    "message" in payload &&
    typeof (payload as { message?: unknown }).message === "string"
  )
}

export function AiChatWidget() {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState("")
  const [messages, setMessages] = useState<ChatMessage[]>([initialMessage])
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" })
  }, [loading, messages])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const content = input.trim()

    if (!content || loading) {
      return
    }

    const userMessage: ChatMessage = { content, role: "user" }
    const nextMessages: ChatMessage[] = [...messages, userMessage].slice(-12)

    setMessages(nextMessages)
    setInput("")
    setLoading(true)

    try {
      const response = await fetch("/api/ai-chat", {
        body: JSON.stringify({ messages: nextMessages }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      })
      const payload = await readResponseJson(response)

      if (!response.ok) {
        throw new Error(
          apiErrorMessage(payload, "Não foi possível responder agora.")
        )
      }

      if (!isAiChatResponse(payload)) {
        throw new Error("A API retornou uma resposta inesperada.")
      }

      setMessages((current) => [
        ...current,
        { content: payload.message, role: "assistant" },
      ])
    } catch (error) {
      setMessages((current) => [
        ...current,
        {
          content:
            error instanceof Error
              ? error.message
              : "Não foi possível responder agora.",
          role: "assistant",
        },
      ])
    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }

  return (
    <div className="fixed right-4 bottom-4 z-40 flex max-w-[calc(100vw-2rem)] flex-col items-end gap-3">
      {open && (
        <section className="flex h-[min(620px,calc(100vh-7rem))] w-[min(420px,calc(100vw-2rem))] flex-col overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-2xl shadow-primary/10">
          <header className="flex items-center justify-between gap-3 border-b border-primary/10 bg-primary px-4 py-3 text-primary-foreground">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-white/15 text-white">
                <BotIcon className="size-4" />
              </span>
              <div className="min-w-0">
                <h2 className="truncate font-heading text-sm font-semibold">
                  Assistente AgroGest
                </h2>
                <p className="truncate text-xs text-primary-foreground/75">
                  Respostas gerais, sem consulta aos seus dados reais.
                </p>
              </div>
            </div>
            <Button
              aria-label="Fechar chat IA"
              className="text-primary-foreground/85 hover:bg-white/10 hover:text-white"
              onClick={() => setOpen(false)}
              size="icon-sm"
              type="button"
              variant="ghost"
            >
              <XIcon className="size-4" />
            </Button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto p-3">
            {messages.map((message, index) => (
              <div
                className={cn(
                  "flex gap-2",
                  message.role === "user" && "justify-end"
                )}
                key={`${message.role}-${index}`}
              >
                {message.role === "assistant" && (
                  <span className="mt-1 flex size-6 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                    <BotIcon className="size-3.5" />
                  </span>
                )}
                <div
                  className={cn(
                    "max-w-[82%] rounded-lg px-3 py-2 text-sm leading-relaxed whitespace-pre-wrap",
                    message.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-foreground"
                  )}
                >
                  {message.content}
                </div>
                {message.role === "user" && (
                  <span className="mt-1 flex size-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <UserIcon className="size-3.5" />
                  </span>
                )}
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2Icon className="size-4 animate-spin" />
                Gerando resposta...
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form className="border-t p-3" onSubmit={handleSubmit}>
            <div className="flex items-end gap-2">
              <Textarea
                aria-label="Mensagem para o assistente IA"
                className="max-h-32 min-h-10 resize-none"
                disabled={loading}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault()
                    event.currentTarget.form?.requestSubmit()
                  }
                }}
                placeholder="Pergunte sobre GMD, lote, custo ou venda..."
                ref={inputRef}
                value={input}
              />
              <Button
                aria-label="Enviar mensagem"
                disabled={!input.trim() || loading}
                size="icon"
                type="submit"
              >
                {loading ? (
                  <Loader2Icon className="size-4 animate-spin" />
                ) : (
                  <SendIcon className="size-4" />
                )}
              </Button>
            </div>
          </form>
        </section>
      )}

      <Button
        aria-expanded={open}
        aria-label={open ? "Fechar chat IA" : "Abrir assistente AgroGest"}
        className="size-14 rounded-full shadow-lg shadow-primary/30 ring-2 ring-accent/40 ring-offset-2 ring-offset-background transition-transform hover:scale-105"
        onClick={() => setOpen((current) => !current)}
        title={open ? "Fechar assistente" : "Abrir assistente AgroGest"}
        type="button"
      >
        {open ? (
          <XIcon className="size-5" />
        ) : (
          <BotIcon className="size-6" />
        )}
      </Button>
    </div>
  )
}
