import type { Dispatch, FormEvent, SetStateAction } from "react"
import { LoaderCircleIcon, PlusIcon } from "lucide-react"

import {
  SelectField,
  type SelectFieldOption as SelectItemOption,
} from "@/components/shared/select-field"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { CurrencyInput } from "@/components/ui/currency-input"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

import {
  ageRangeItems,
  entryTypeItems,
  healthStatusItems,
  noBreedValue,
  speciesItems,
} from "./constants"
import { formatCurrency } from "./helpers"
import type { AnimalDraft } from "./types"

type AnimalFormProps = {
  draft: AnimalDraft
  setDraft: Dispatch<SetStateAction<AnimalDraft>>
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  error: string | null
  canWrite: boolean
  isPending: boolean
  initialCost: number
  farmItems: SelectItemOption<string>[]
  breedItems: SelectItemOption<string>[]
  onFarmSelect: (value: string) => void
  onBreedSelect: (value: string) => void
}

export function AnimalForm({
  draft,
  setDraft,
  onSubmit,
  error,
  canWrite,
  isPending,
  initialCost,
  farmItems,
  breedItems,
  onFarmSelect,
  onBreedSelect,
}: AnimalFormProps) {
  return (
    <Card className="order-2 xl:order-1">
      <CardHeader>
        <CardTitle>Novo animal individual</CardTitle>
        <CardDescription>
          Cadastre um animal avulso por entrada, raca, peso e custo.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="flex flex-col gap-5" onSubmit={onSubmit}>
          {error && (
            <Alert variant="destructive">
              <AlertTitle>Erro no cadastro</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <FieldGroup>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="animal-dia">DIA</FieldLabel>
                <Input
                  id="animal-dia"
                  maxLength={80}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      dia: event.target.value,
                    }))
                  }
                  value={draft.dia}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="animal-tag">Identificação</FieldLabel>
                <Input
                  id="animal-tag"
                  maxLength={80}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      tag: event.target.value,
                    }))
                  }
                  required
                  value={draft.tag}
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="animal-gta">GTA</FieldLabel>
                <Input
                  id="animal-gta"
                  maxLength={80}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      gta: event.target.value,
                    }))
                  }
                  value={draft.gta}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="animal-invoice">
                  Nota Fiscal
                </FieldLabel>
                <Input
                  id="animal-invoice"
                  maxLength={80}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      invoice_number: event.target.value,
                    }))
                  }
                  value={draft.invoice_number}
                />
              </Field>
            </div>
            <SelectField
              items={farmItems}
              label="Fazenda"
              onValueChange={(value) => onFarmSelect(value)}
              value={draft.farm_id}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                items={speciesItems}
                label="Espécie"
                onValueChange={(value) =>
                  setDraft((current) => ({
                    ...current,
                    breed_id: noBreedValue,
                    species: value,
                  }))
                }
                value={draft.species}
              />
              <SelectField
                items={breedItems}
                label="Raça"
                onValueChange={(value) => onBreedSelect(value)}
                value={draft.breed_id}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                items={entryTypeItems}
                label="Tipo de entrada"
                onValueChange={(value) =>
                  setDraft((current) => ({
                    ...current,
                    entry_type: value,
                  }))
                }
                value={draft.entry_type}
              />
              <Field>
                <FieldLabel htmlFor="animal-entry-date">
                  Data de entrada
                </FieldLabel>
                <Input
                  id="animal-entry-date"
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      entry_date: event.target.value,
                    }))
                  }
                  required
                  type="date"
                  value={draft.entry_date}
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                items={ageRangeItems}
                label="Idade em meses"
                onValueChange={(value) =>
                  setDraft((current) => ({
                    ...current,
                    age_range: value,
                  }))
                }
                value={draft.age_range}
              />
              <SelectField
                items={healthStatusItems}
                label="Status de saúde"
                onValueChange={(value) =>
                  setDraft((current) => ({
                    ...current,
                    health_status: value,
                  }))
                }
                value={draft.health_status}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="animal-weight">
                  Peso de entrada em kg
                </FieldLabel>
                <Input
                  id="animal-weight"
                  min="0.01"
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      weight_kg: event.target.value,
                    }))
                  }
                  required
                  step="0.01"
                  type="number"
                  value={draft.weight_kg}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="animal-price-per-kg">
                  Preço por kg vivo
                </FieldLabel>
                <CurrencyInput
                  id="animal-price-per-kg"
                  onChange={(value) =>
                    setDraft((current) => ({
                      ...current,
                      price_per_kg: value,
                    }))
                  }
                  placeholder="R$ 0,00"
                  required
                  value={draft.price_per_kg}
                />
              </Field>
            </div>
          </FieldGroup>
          <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-sm text-muted-foreground">
              Custo inicial: {formatCurrency(initialCost)}
            </div>
            <Button disabled={!canWrite || isPending} type="submit">
              {isPending ? (
                <LoaderCircleIcon data-icon="inline-start" />
              ) : (
                <PlusIcon data-icon="inline-start" />
              )}
              Cadastrar
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
