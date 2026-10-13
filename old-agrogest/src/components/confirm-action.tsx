"use client"

import * as React from "react"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

type ConfirmActionProps = {
  cancelLabel?: string
  children: React.ReactElement
  confirmLabel?: string
  description: string
  onConfirm: () => Promise<void> | void
  title: string
}

export function ConfirmAction({
  cancelLabel = "Cancelar",
  children,
  confirmLabel = "Confirmar",
  description,
  onConfirm,
  title,
}: ConfirmActionProps) {
  const [isPending, setIsPending] = React.useState(false)
  const [open, setOpen] = React.useState(false)

  async function handleConfirm() {
    setIsPending(true)

    try {
      await onConfirm()
      setOpen(false)
    } finally {
      setIsPending(false)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={children} />
      <AlertDialogContent size="sm">
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending} variant="ghost">
            {cancelLabel}
          </AlertDialogCancel>
          <AlertDialogAction
            disabled={isPending}
            onClick={handleConfirm}
            variant="destructive"
          >
            {isPending ? "Processando..." : confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
