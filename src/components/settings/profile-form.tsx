"use client"

import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { createSupabaseBrowserClient } from "@/lib/supabase/client"

export function ProfileForm({ userEmail }: { userEmail: string }) {
  const [name, setName] = useState("")
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [savingName, setSavingName] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)

  async function handleSaveName(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return

    setSavingName(true)
    try {
      const supabase = createSupabaseBrowserClient()
      if (!supabase) {
        toast.error("Supabase nao configurado.")
        return
      }
      const { error } = await supabase.auth.updateUser({ data: { full_name: name.trim() } })
      if (error) {
        toast.error("Nao foi possivel atualizar o nome.")
      } else {
        toast.success("Nome atualizado com sucesso.")
        setName("")
      }
    } finally {
      setSavingName(false)
    }
  }

  async function handleSavePassword(e: React.FormEvent) {
    e.preventDefault()
    if (!newPassword || !confirmPassword) return

    if (newPassword !== confirmPassword) {
      toast.error("As senhas nao conferem.")
      return
    }
    if (newPassword.length < 8) {
      toast.error("A senha deve ter pelo menos 8 caracteres.")
      return
    }

    setSavingPassword(true)
    try {
      const supabase = createSupabaseBrowserClient()
      if (!supabase) {
        toast.error("Supabase nao configurado.")
        return
      }
      const { error } = await supabase.auth.updateUser({ password: newPassword })
      if (error) {
        toast.error("Nao foi possivel atualizar a senha.")
      } else {
        toast.success("Senha atualizada com sucesso.")
        setCurrentPassword("")
        setNewPassword("")
        setConfirmPassword("")
      }
    } finally {
      setSavingPassword(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Informacoes da conta</CardTitle>
          <CardDescription>Email: {userEmail}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveName} className="flex flex-col gap-4">
            <FieldGroup>
              <Field>
                <FieldLabel>Novo nome de exibicao</FieldLabel>
                <Input
                  placeholder="Seu nome"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </Field>
            </FieldGroup>
            <div className="flex justify-end">
              <Button type="submit" disabled={savingName || !name.trim()}>
                {savingName ? "Salvando..." : "Salvar nome"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Alterar senha</CardTitle>
          <CardDescription>
            Escolha uma senha segura com pelo menos 8 caracteres.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSavePassword} className="flex flex-col gap-4">
            <FieldGroup>
              <Field>
                <FieldLabel>Nova senha</FieldLabel>
                <Input
                  type="password"
                  placeholder="Nova senha"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </Field>
              <Field>
                <FieldLabel>Confirmar nova senha</FieldLabel>
                <Input
                  type="password"
                  placeholder="Repita a nova senha"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </Field>
            </FieldGroup>
            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={savingPassword || !newPassword || !confirmPassword}
              >
                {savingPassword ? "Salvando..." : "Alterar senha"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
