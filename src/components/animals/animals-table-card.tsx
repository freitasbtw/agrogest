import { BeefIcon, PencilIcon, SearchIcon, Trash2Icon } from "lucide-react"

import { ConfirmAction } from "@/components/confirm-action"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { EmptyState } from "@/components/ui/empty-state"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  animalHealthStatusLabels,
  animalLotEntryTypeLabels,
  animalSpeciesLabels,
} from "@/lib/schemas/agro"
import type { Animal } from "@/lib/supabase/database.types"

import {
  ageRangeLabel,
  displayDia,
  formatCurrency,
  formatDate,
  formatInteger,
  formatWeight,
  statusVariant,
} from "./helpers"
import { PaginationControls } from "./pagination-controls"

type AnimalsTableCardProps = {
  animals: Animal[]
  visibleAnimals: Animal[]
  filteredCount: number
  search: string
  onSearchChange: (value: string) => void
  currentPage: number
  onPageChange: (page: number) => void
  farmNameById: Map<string, string>
  breedName: (breedId: string | null | undefined) => string
  onEdit: (animal: Animal) => void
  onDelete: (animal: Animal) => void
}

export function AnimalsTableCard({
  animals,
  visibleAnimals,
  filteredCount,
  search,
  onSearchChange,
  currentPage,
  onPageChange,
  farmNameById,
  breedName,
  onEdit,
  onDelete,
}: AnimalsTableCardProps) {
  return (
    <Card className="order-1 min-w-0 xl:order-2">
      <CardHeader>
        <CardTitle>Animais individuais</CardTitle>
        <CardDescription>
          {formatInteger(animals.length)} animais cadastrados.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="relative max-w-xs">
          <SearchIcon aria-hidden="true" className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input
            className="pl-8"
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar por tag, DIA, especie..."
            type="search"
            value={search}
          />
        </div>
        <div className="overflow-x-auto">
          <Table className="min-w-[720px]">
            <TableHeader>
              <TableRow>
                <TableHead>Animal</TableHead>
                <TableHead>Fazenda</TableHead>
                <TableHead>Entrada</TableHead>
                <TableHead>Perfil</TableHead>
                <TableHead className="hidden md:table-cell">Documentos</TableHead>
                <TableHead className="text-right">Peso / Custo</TableHead>
                <TableHead className="w-20" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {animals.length > 0 ? (
                visibleAnimals.map((animal) => (
                  <TableRow key={animal.id}>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <span className="font-medium">
                          {displayDia(animal.dia)}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {animal.tag}
                        </span>
                        <Badge variant={statusVariant(animal.health_status)}>
                          {animalHealthStatusLabels[animal.health_status]}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell>
                      {animal.farm_id
                        ? farmNameById.get(animal.farm_id) ?? "Fazenda removida"
                        : "Sem vinculo"}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <Badge variant="secondary">
                          {animalLotEntryTypeLabels[animal.entry_type]}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {formatDate(animal.entry_date)}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <span>{animalSpeciesLabels[animal.species]}</span>
                        <span className="text-xs text-muted-foreground">
                          {breedName(animal.breed_id)}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {ageRangeLabel(animal.age_range)}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <div className="flex flex-col gap-1">
                        <span>{animal.gta ?? "GTA pendente"}</span>
                        <span className="text-xs text-muted-foreground">
                          NF {animal.invoice_number ?? "pendente"}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex flex-col gap-1">
                        <span>{formatWeight(animal.weight_kg)}</span>
                        <span>{formatCurrency(animal.initial_cost)}</span>
                        <span className="text-xs text-muted-foreground">
                          {formatCurrency(animal.price_per_kg)}/kg
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          onClick={() => onEdit(animal)}
                          size="icon"
                          title="Editar"
                          variant="ghost"
                        >
                          <PencilIcon aria-hidden="true" className="size-4" />
                        </Button>
                        <ConfirmAction
                          confirmLabel="Remover"
                          description={`O animal ${displayDia(animal.dia)} sera removido do cadastro.`}
                          onConfirm={() => onDelete(animal)}
                          title="Remover animal?"
                        >
                          <Button
                            size="icon"
                            title="Remover"
                            variant="ghost"
                          >
                            <Trash2Icon aria-hidden="true" className="size-4 text-destructive" />
                          </Button>
                        </ConfirmAction>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell className="text-center" colSpan={7}>
                    <EmptyState
                      description={search ? "Tente uma busca mais ampla ou limpe o filtro." : "Cadastre o primeiro animal no formulario ao lado."}
                      icon={BeefIcon}
                      title={search ? `Nenhum resultado para "${search}"` : "Nenhum animal cadastrado"}
                    />
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
        <PaginationControls
          currentPage={currentPage}
          onPageChange={onPageChange}
          totalItems={filteredCount}
        />
      </CardContent>
    </Card>
  )
}
