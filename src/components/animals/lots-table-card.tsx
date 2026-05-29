import { LayersIcon, PencilIcon, SearchIcon, Trash2Icon } from "lucide-react"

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
  animalLotSexLabels,
  animalSpeciesLabels,
} from "@/lib/schemas/agro"
import type { AnimalLot } from "@/lib/supabase/database.types"

import {
  ageRangeLabel,
  formatCurrency,
  formatDate,
  formatInteger,
  formatWeight,
  statusVariant,
} from "./helpers"
import { PaginationControls } from "./pagination-controls"

type LotsTableCardProps = {
  lots: AnimalLot[]
  visibleLots: AnimalLot[]
  totalLotAnimals: number
  filteredCount: number
  search: string
  onSearchChange: (value: string) => void
  currentPage: number
  onPageChange: (page: number) => void
  farmNameById: Map<string, string>
  breedName: (breedId: string | null | undefined) => string
  onEdit: (lot: AnimalLot) => void
  onDelete: (lot: AnimalLot) => void
}

export function LotsTableCard({
  lots,
  visibleLots,
  totalLotAnimals,
  filteredCount,
  search,
  onSearchChange,
  currentPage,
  onPageChange,
  farmNameById,
  breedName,
  onEdit,
  onDelete,
}: LotsTableCardProps) {
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>Lotes de animais</CardTitle>
        <CardDescription>
          {lots.length} lotes, {formatInteger(totalLotAnimals)} animais
          em saldo.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="relative max-w-xs">
          <SearchIcon aria-hidden="true" className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input
            className="pl-8"
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar por nome, fazenda, especie..."
            type="search"
            value={search}
          />
        </div>
        <div className="overflow-x-auto">
          <Table className="min-w-[780px]">
            <TableHeader>
              <TableRow>
                <TableHead>Lote</TableHead>
                <TableHead>Entrada</TableHead>
                <TableHead>Perfil</TableHead>
                <TableHead className="hidden md:table-cell">Documentos</TableHead>
                <TableHead className="text-right">Peso medio</TableHead>
                <TableHead className="text-right">Saldo</TableHead>
                <TableHead className="text-right">Custo</TableHead>
                <TableHead className="w-20" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {lots.length > 0 ? (
                visibleLots.map((lot) => (
                  <TableRow key={lot.id}>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <span className="font-medium">{lot.name}</span>
                        <span className="text-xs text-muted-foreground">
                          {breedName(lot.breed_id)}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {lot.farm_id
                            ? farmNameById.get(lot.farm_id) ?? "Fazenda removida"
                            : "Sem vinculo"}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <Badge variant="secondary">
                          {animalLotEntryTypeLabels[lot.entry_type]}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {formatDate(lot.entry_date)}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <span>{animalSpeciesLabels[lot.species]}</span>
                        <span className="text-xs text-muted-foreground">
                          {animalLotSexLabels[lot.sex]} /{" "}
                          {ageRangeLabel(lot.age_range)}
                        </span>
                        <Badge variant={statusVariant(lot.health_status)}>
                          {animalHealthStatusLabels[lot.health_status]}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <div className="flex flex-col gap-1">
                        <span>{lot.gta ?? "GTA pendente"}</span>
                        <span className="text-xs text-muted-foreground">
                          NF {lot.invoice_number ?? "pendente"}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      {formatWeight(lot.entry_weight_kg)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex flex-col gap-1">
                        <span>{formatInteger(lot.quantity)}</span>
                        <span className="text-xs text-muted-foreground">
                          inicial {formatInteger(lot.initial_quantity)}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex flex-col gap-1">
                        <span>{formatCurrency(lot.initial_cost)}</span>
                        <span className="text-xs text-muted-foreground">
                          {formatCurrency(lot.price_per_kg)}/kg
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          onClick={() => onEdit(lot)}
                          size="icon"
                          title="Editar"
                          variant="ghost"
                        >
                          <PencilIcon aria-hidden="true" className="size-4" />
                        </Button>
                        <ConfirmAction
                          confirmLabel="Remover"
                          description={`O lote "${lot.name}" sera removido do cadastro.`}
                          onConfirm={() => onDelete(lot)}
                          title="Remover lote?"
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
                  <TableCell className="text-center" colSpan={8}>
                    <EmptyState
                      description={search ? "Tente uma busca mais ampla ou limpe o filtro." : "Cadastre o primeiro lote no formulario ao lado."}
                      icon={LayersIcon}
                      title={search ? `Nenhum resultado para "${search}"` : "Nenhum lote cadastrado"}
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
