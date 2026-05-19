"use client"

import { useMemo, useState } from "react"
import {
  BeefIcon,
  CheckIcon,
  LoaderCircleIcon,
  PencilIcon,
  PlusIcon,
  SparklesIcon,
  Trash2Icon,
} from "lucide-react"
import { toast } from "sonner"

import { ConfirmAction } from "@/components/confirm-action"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { apiErrorMessage, readResponseJson } from "@/lib/client/api"
import {
  animalBreedResponseSchema,
  animalSpecies,
  animalSpeciesLabels,
} from "@/lib/schemas/agro"
import {
  defaultBovineBreedNames,
  isDefaultBovineBreed,
} from "@/lib/domain/default-breeds"
import type { AnimalBreed, AnimalSpecies } from "@/lib/supabase/database.types"

type BreedsManagerProps = {
  canWrite?: boolean
  initialBreeds: AnimalBreed[]
}

type BreedDraft = {
  name: string
  species: AnimalSpecies
}

const emptyDraft: BreedDraft = {
  name: "",
  species: "bovino",
}

const speciesItems = animalSpecies.map((species) => ({
  label: animalSpeciesLabels[species],
  value: species,
}))

function breedToDraft(breed: AnimalBreed): BreedDraft {
  return {
    name: breed.name,
    species: breed.species,
  }
}

export function BreedsManager({
  canWrite = true,
  initialBreeds,
}: BreedsManagerProps) {
  const [breeds, setBreeds] = useState(initialBreeds)
  const [draft, setDraft] = useState<BreedDraft>(emptyDraft)
  const [editingBreed, setEditingBreed] = useState<AnimalBreed | null>(null)
  const [editDraft, setEditDraft] = useState<BreedDraft>(emptyDraft)
  const [error, setError] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)

  const totalsBySpecies = useMemo(() => {
    const totals = new Map<AnimalSpecies, number>()
    breeds.forEach((breed) => {
      totals.set(breed.species, (totals.get(breed.species) ?? 0) + 1)
    })
    return totals
  }, [breeds])
  const defaultBovineBreedCount = useMemo(
    () => breeds.filter(isDefaultBovineBreed).length,
    [breeds]
  )
  const customBreedCount = breeds.length - defaultBovineBreedCount
  const bovineBreedCount = totalsBySpecies.get("bovino") ?? 0

  function startEdit(breed: AnimalBreed) {
    setEditDraft(breedToDraft(breed))
    setEditingBreed(breed)
    setError(null)
  }

  function cancelEdit() {
    setEditingBreed(null)
    setError(null)
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setIsPending(true)

    const payload = {
      name: draft.name,
      species: draft.species,
    }

    try {
      const response = await fetch("/api/animal-breeds", {
        body: JSON.stringify(payload),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      })

      const body = await readResponseJson(response)

      if (!response.ok) {
        const message = apiErrorMessage(body, "Não foi possível salvar a raça.")
        setError(message)
        toast.error(message)
        return
      }

      const parsed = animalBreedResponseSchema.safeParse(body)

      if (!parsed.success) {
        setError("A API retornou uma raça em formato inesperado.")
        toast.error("A API retornou uma raça em formato inesperado.")
        return
      }

      setBreeds((current) => [parsed.data.breed, ...current])
      setDraft(emptyDraft)
      toast.success("Raça cadastrada com sucesso.")
    } catch {
      setError("Não foi possível conectar a API de raças.")
      toast.error("Não foi possível conectar a API de raças.")
    } finally {
      setIsPending(false)
    }
  }

  async function handleSaveEdit() {
    if (!editingBreed) return
    setIsPending(true)

    const payload = {
      name: editDraft.name,
      species: editDraft.species,
    }

    try {
      const response = await fetch(`/api/animal-breeds/${editingBreed.id}`, {
        body: JSON.stringify(payload),
        headers: { "Content-Type": "application/json" },
        method: "PATCH",
      })
      const body = await readResponseJson(response)

      if (!response.ok) {
        const message = apiErrorMessage(body, "Não foi possível atualizar a raça.")
        toast.error(message)
        return
      }

      const parsed = animalBreedResponseSchema.safeParse(body)

      if (!parsed.success) {
        toast.error("A API retornou uma raça em formato inesperado.")
        return
      }

      setBreeds((current) =>
        current.map((breed) =>
          breed.id === parsed.data.breed.id ? parsed.data.breed : breed
        )
      )
      cancelEdit()
      toast.success("Raça atualizada com sucesso.")
    } catch {
      toast.error("Não foi possível conectar a API de raças.")
    } finally {
      setIsPending(false)
    }
  }

  async function deleteBreed(breed: AnimalBreed) {
    try {
      const response = await fetch(`/api/animal-breeds/${breed.id}`, {
        method: "DELETE",
      })
      const body = await readResponseJson(response)

      if (!response.ok) {
        const message = apiErrorMessage(body, "Não foi possível remover a raça.")
        toast.error(message)
        return
      }

      setBreeds((current) => current.filter((item) => item.id !== breed.id))
      if (editingBreed?.id === breed.id) cancelEdit()
      toast.success("Raça removida com sucesso.")
    } catch {
      toast.error("Não foi possível conectar a API de raças.")
    }
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(320px,420px)_1fr]">
      <div className="rounded-lg border bg-muted/30 p-4 xl:col-span-2">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
              <BeefIcon aria-hidden="true" className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium">Raças bovinas padrão</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Novas contas já começam com {defaultBovineBreedNames.length} opções
                bovinas prontas para cadastros de animais e lotes.
              </p>
            </div>
          </div>
          <div className="grid gap-2 text-sm sm:grid-cols-3 lg:min-w-[420px]">
            <div className="rounded-md border bg-background px-3 py-2">
              <span className="block text-lg font-semibold">
                {defaultBovineBreedCount}
              </span>
              <span className="text-muted-foreground">padrão na conta</span>
            </div>
            <div className="rounded-md border bg-background px-3 py-2">
              <span className="block text-lg font-semibold">
                {customBreedCount}
              </span>
              <span className="text-muted-foreground">personalizadas</span>
            </div>
            <div className="rounded-md border bg-background px-3 py-2">
              <span className="block text-lg font-semibold">
                {bovineBreedCount}
              </span>
              <span className="text-muted-foreground">bovinas</span>
            </div>
          </div>
        </div>
      </div>
      {canWrite && (
      <>
      <Card>
        <CardHeader>
          <CardTitle>Nova raça</CardTitle>
          <CardDescription>
            Adicione variações específicas da sua operação sem perder as raças
            padrão.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
            {error && (
              <Alert variant="destructive">
                <AlertTitle>Erro no cadastro</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="breed-name">Nome da raça</FieldLabel>
                <Input
                  id="breed-name"
                  maxLength={80}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                  required
                  value={draft.name}
                />
              </Field>
              <Field>
                <FieldLabel>Espécie</FieldLabel>
                <Select<AnimalSpecies>
                  items={speciesItems}
                  onValueChange={(value) => {
                    if (value !== null) {
                      setDraft((current) => ({ ...current, species: value }))
                    }
                  }}
                  value={draft.species}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {speciesItems.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>
            </FieldGroup>
            <Button disabled={isPending} type="submit">
              {isPending ? (
                <LoaderCircleIcon data-icon="inline-start" />
              ) : (
                <PlusIcon data-icon="inline-start" />
              )}
              Cadastrar
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>Raças cadastradas</CardTitle>
          <CardDescription>
            {breeds.length} raças em {totalsBySpecies.size} espécies.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {defaultBovineBreedNames.map((name) => (
              <Badge
                className="gap-1 rounded-md px-2 py-1"
                key={name}
                variant="secondary"
              >
                <SparklesIcon aria-hidden="true" className="size-3" />
                {name}
              </Badge>
            ))}
          </div>
          <div className="overflow-x-auto">
            <Table className="min-w-[620px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Raça</TableHead>
                  <TableHead>Espécie</TableHead>
                  <TableHead>Origem</TableHead>
                  <TableHead className="w-20" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {breeds.length ? (
                  breeds.map((breed) => {
                    const isDefaultBreed = isDefaultBovineBreed(breed)

                    return (
                      <TableRow key={breed.id}>
                        <TableCell className="font-medium">
                          {breed.name}
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">
                            {animalSpeciesLabels[breed.species]}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge
                            className="gap-1"
                            variant={isDefaultBreed ? "default" : "outline"}
                          >
                            {isDefaultBreed && (
                              <SparklesIcon
                                aria-hidden="true"
                                className="size-3"
                              />
                            )}
                            {isDefaultBreed ? "Padrão" : "Personalizada"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {canWrite && (
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              onClick={() => startEdit(breed)}
                              size="icon"
                              title="Editar"
                              variant="ghost"
                            >
                              <PencilIcon
                                aria-hidden="true"
                                className="size-4"
                              />
                            </Button>
                            <ConfirmAction
                              confirmLabel="Remover"
                              description={`A raça "${breed.name}" será removida do cadastro.`}
                              onConfirm={() => deleteBreed(breed)}
                              title="Remover raça?"
                            >
                              <Button
                                size="icon"
                                title="Remover"
                                variant="ghost"
                              >
                                <Trash2Icon
                                  aria-hidden="true"
                                  className="size-4 text-destructive"
                                />
                              </Button>
                            </ConfirmAction>
                          </div>
                          )}
                        </TableCell>
                      </TableRow>
                    )
                  })
                ) : (
                  <TableRow>
                    <TableCell
                      className="h-28 text-center text-muted-foreground"
                      colSpan={4}
                    >
                      Nenhuma raça cadastrada.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
      </>
      )}

      {/* Edit dialog */}
      <Dialog
        onOpenChange={(open) => { if (!open) cancelEdit() }}
        open={editingBreed !== null}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar raça</DialogTitle>
          </DialogHeader>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="edit-breed-name">Nome da raça</FieldLabel>
              <Input
                id="edit-breed-name"
                maxLength={80}
                onChange={(e) => setEditDraft((d) => ({ ...d, name: e.target.value }))}
                required
                value={editDraft.name}
              />
            </Field>
            <Field>
              <FieldLabel>Espécie</FieldLabel>
              <Select<AnimalSpecies>
                items={speciesItems}
                onValueChange={(value) => {
                  if (value !== null) setEditDraft((d) => ({ ...d, species: value }))
                }}
                value={editDraft.species}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {speciesItems.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
          </FieldGroup>
          <DialogFooter>
            <DialogClose disabled={isPending}>Cancelar</DialogClose>
            <Button disabled={isPending} onClick={handleSaveEdit}>
              {isPending ? (
                <LoaderCircleIcon data-icon="inline-start" />
              ) : (
                <CheckIcon data-icon="inline-start" />
              )}
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
