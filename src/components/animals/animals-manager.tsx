"use client"

import { ActivityIcon, BeefIcon, CheckIcon, LoaderCircleIcon } from "lucide-react"

import { SelectField } from "@/components/shared/select-field"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { CurrencyInput } from "@/components/ui/currency-input"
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
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import {
  ageRangeItems,
  cultureItems,
  entryTypeItems,
  healthStatusItems,
  noBreedValue,
  sexItems,
  speciesItems,
} from "@/components/animals/constants"
import { AnimalForm } from "@/components/animals/animal-form"
import { AnimalsTableCard } from "@/components/animals/animals-table-card"
import { LotForm } from "@/components/animals/lot-form"
import { LotsTableCard } from "@/components/animals/lots-table-card"
import {
  useAnimalsManager,
  type AnimalsManagerProps,
} from "@/components/animals/use-animals-manager"

export function AnimalsManager(props: AnimalsManagerProps) {
  const {
    router,
    canWrite,
    mode,
    handleModeChange,
    animals,
    lots,
    animalDraft,
    setAnimalDraft,
    lotDraft,
    setLotDraft,
    farmDraft,
    setFarmDraft,
    breedDraft,
    setBreedDraft,
    editingAnimal,
    setEditingAnimal,
    editingLot,
    setEditingLot,
    editAnimalDraft,
    setEditAnimalDraft,
    editLotDraft,
    setEditLotDraft,
    error,
    farmError,
    breedError,
    isFarmDialogOpen,
    setIsFarmDialogOpen,
    closeFarmDialog,
    isBreedDialogOpen,
    setIsBreedDialogOpen,
    closeBreedDialog,
    setAnimalPage,
    setLotPage,
    animalSearch,
    setAnimalSearch,
    lotSearch,
    setLotSearch,
    isAnimalPending,
    isLotPending,
    isFarmPending,
    isBreedPending,
    isSavingAnimal,
    isSavingLot,
    isCompletionDialogOpen,
    setIsCompletionDialogOpen,
    farmNameById,
    breedName,
    animalBreedItems,
    lotBreedItems,
    editAnimalBreedItems,
    editLotBreedItems,
    farmItems,
    totalLotAnimals,
    animalInitialCost,
    lotInitialCost,
    filteredAnimals,
    filteredLots,
    safeAnimalPage,
    safeLotPage,
    visibleAnimals,
    visibleLots,
    handleFarmSelect,
    handleBreedSelect,
    handleFarmSubmit,
    handleBreedSubmit,
    handleAnimalSubmit,
    handleLotSubmit,
    handleSaveAnimal,
    handleSaveLot,
    deleteAnimal,
    deleteLot,
    startEditAnimal,
    startEditLot,
  } = useAnimalsManager(props)

  return (
    <div className="flex flex-col gap-5">
      <Tabs value={mode} onValueChange={handleModeChange}>
        <TabsList className="w-full justify-stretch sm:w-fit">
          <TabsTrigger className="flex-1 px-3 sm:flex-none" value="single">
            <BeefIcon data-icon="inline-start" />
            Animal unico
          </TabsTrigger>
          <TabsTrigger className="flex-1 px-3 sm:flex-none" value="lot">
            <ActivityIcon data-icon="inline-start" />
            Lote
          </TabsTrigger>
        </TabsList>

        <TabsContent value="single">
          <div className="grid gap-5 xl:grid-cols-[minmax(320px,420px)_1fr]">
            <AnimalForm
              breedItems={animalBreedItems}
              canWrite={canWrite}
              draft={animalDraft}
              error={mode === "single" ? error : null}
              farmItems={farmItems}
              initialCost={animalInitialCost}
              isPending={isAnimalPending}
              onBreedSelect={(value) =>
                handleBreedSelect("animal", animalDraft.species, value)
              }
              onFarmSelect={(value) => handleFarmSelect("animal", value)}
              onSubmit={handleAnimalSubmit}
              setDraft={setAnimalDraft}
            />

            <AnimalsTableCard
              animals={animals}
              breedName={breedName}
              currentPage={safeAnimalPage}
              farmNameById={farmNameById}
              filteredCount={filteredAnimals.length}
              onDelete={deleteAnimal}
              onEdit={startEditAnimal}
              onPageChange={setAnimalPage}
              onSearchChange={(value) => {
                setAnimalSearch(value)
                setAnimalPage(1)
              }}
              search={animalSearch}
              visibleAnimals={visibleAnimals}
            />
          </div>
        </TabsContent>

        <TabsContent value="lot">
          <div className="grid gap-5 xl:grid-cols-[minmax(320px,420px)_1fr]">
            <div className="order-2 flex flex-col gap-5 xl:order-1">
              <LotForm
                breedItems={lotBreedItems}
                canWrite={canWrite}
                draft={lotDraft}
                error={mode === "lot" ? error : null}
                farmItems={farmItems}
                initialCost={lotInitialCost}
                isPending={isLotPending}
                onBreedSelect={(value) =>
                  handleBreedSelect("lot", lotDraft.species, value)
                }
                onFarmSelect={(value) => handleFarmSelect("lot", value)}
                onSubmit={handleLotSubmit}
                setDraft={setLotDraft}
              />
            </div>

            <div className="order-1 flex flex-col gap-5 xl:order-2">
              <LotsTableCard
                breedName={breedName}
                currentPage={safeLotPage}
                farmNameById={farmNameById}
                filteredCount={filteredLots.length}
                lots={lots}
                onDelete={deleteLot}
                onEdit={startEditLot}
                onPageChange={setLotPage}
                onSearchChange={(value) => {
                  setLotSearch(value)
                  setLotPage(1)
                }}
                search={lotSearch}
                totalLotAnimals={totalLotAnimals}
                visibleLots={visibleLots}
              />
            </div>
          </div>
        </TabsContent>
      </Tabs>

      <Dialog
        onOpenChange={(open) => {
          if (open) {
            setIsFarmDialogOpen(true)
          } else {
            closeFarmDialog()
          }
        }}
        open={isFarmDialogOpen}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Criar fazenda</DialogTitle>
          </DialogHeader>
          <form className="flex flex-col gap-5" onSubmit={handleFarmSubmit}>
            {farmError && (
              <Alert variant="destructive">
                <AlertTitle>Erro no cadastro</AlertTitle>
                <AlertDescription>{farmError}</AlertDescription>
              </Alert>
            )}
            <FieldGroup>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="quick-farm-name">Nome</FieldLabel>
                  <Input
                    id="quick-farm-name"
                    maxLength={120}
                    onChange={(event) =>
                      setFarmDraft((current) => ({
                        ...current,
                        name: event.target.value,
                      }))
                    }
                    required
                    value={farmDraft.name}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="quick-farm-location">
                    Localizacao
                  </FieldLabel>
                  <Input
                    id="quick-farm-location"
                    maxLength={160}
                    onChange={(event) =>
                      setFarmDraft((current) => ({
                        ...current,
                        location: event.target.value,
                      }))
                    }
                    required
                    value={farmDraft.location}
                  />
                </Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="quick-farm-area">
                    Area em hectares
                  </FieldLabel>
                  <Input
                    id="quick-farm-area"
                    min="0"
                    onChange={(event) =>
                      setFarmDraft((current) => ({
                        ...current,
                        area_hectares: event.target.value,
                      }))
                    }
                    required
                    step="0.01"
                    type="number"
                    value={farmDraft.area_hectares}
                  />
                </Field>
                <SelectField
                  items={cultureItems}
                  label="Atividade principal"
                  onValueChange={(value) =>
                    setFarmDraft((current) => ({
                      ...current,
                      culture_type: value,
                    }))
                  }
                  value={farmDraft.culture_type}
                />
              </div>
            </FieldGroup>
            <DialogFooter>
              <DialogClose disabled={isFarmPending}>Cancelar</DialogClose>
              <Button disabled={!canWrite || isFarmPending} type="submit">
                {isFarmPending ? (
                  <LoaderCircleIcon data-icon="inline-start" />
                ) : (
                  <CheckIcon data-icon="inline-start" />
                )}
                Salvar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        onOpenChange={(open) => {
          if (open) {
            setIsBreedDialogOpen(true)
          } else {
            closeBreedDialog()
          }
        }}
        open={isBreedDialogOpen}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Criar raca</DialogTitle>
          </DialogHeader>
          <form className="flex flex-col gap-5" onSubmit={handleBreedSubmit}>
            {breedError && (
              <Alert variant="destructive">
                <AlertTitle>Erro no cadastro</AlertTitle>
                <AlertDescription>{breedError}</AlertDescription>
              </Alert>
            )}
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="quick-breed-name">Nome da raca</FieldLabel>
                <Input
                  id="quick-breed-name"
                  maxLength={80}
                  onChange={(event) =>
                    setBreedDraft((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                  required
                  value={breedDraft.name}
                />
              </Field>
              <SelectField
                items={speciesItems}
                label="Especie"
                onValueChange={(value) =>
                  setBreedDraft((current) => ({
                    ...current,
                    species: value,
                  }))
                }
                value={breedDraft.species}
              />
            </FieldGroup>
            <DialogFooter>
              <DialogClose disabled={isBreedPending}>Cancelar</DialogClose>
              <Button disabled={!canWrite || isBreedPending} type="submit">
                {isBreedPending ? (
                  <LoaderCircleIcon data-icon="inline-start" />
                ) : (
                  <CheckIcon data-icon="inline-start" />
                )}
                Salvar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        onOpenChange={setIsCompletionDialogOpen}
        open={isCompletionDialogOpen}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Onboarding concluido</DialogTitle>
          </DialogHeader>
          <div className="rounded-lg border bg-primary/5 p-4">
            <div className="flex items-start gap-3">
              <CheckIcon
                aria-hidden="true"
                className="mt-0.5 size-5 shrink-0 text-primary"
              />
              <div className="min-w-0">
                <p className="text-sm font-medium">
                  Parabens, sua base inicial esta pronta.
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Agora o AgroGest ja tem uma fazenda e o primeiro rebanho para
                  acompanhar o ciclo no dashboard.
                </p>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              onClick={() => setIsCompletionDialogOpen(false)}
              variant="outline"
            >
              Continuar cadastrando
            </Button>
            <Button onClick={() => router.push("/dashboard")}>
              Ver dashboard
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Animal Dialog */}
      <Dialog
        onOpenChange={(open) => { if (!open) setEditingAnimal(null) }}
        open={editingAnimal !== null}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar animal</DialogTitle>
          </DialogHeader>
          <FieldGroup>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel>DIA</FieldLabel>
                <Input
                  maxLength={80}
                  onChange={(e) => setEditAnimalDraft((d) => ({ ...d, dia: e.target.value }))}
                  value={editAnimalDraft.dia}
                />
              </Field>
              <Field>
                <FieldLabel>Identificacao</FieldLabel>
                <Input
                  maxLength={80}
                  onChange={(e) => setEditAnimalDraft((d) => ({ ...d, tag: e.target.value }))}
                  required
                  value={editAnimalDraft.tag}
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel>GTA</FieldLabel>
                <Input
                  maxLength={80}
                  onChange={(e) => setEditAnimalDraft((d) => ({ ...d, gta: e.target.value }))}
                  value={editAnimalDraft.gta}
                />
              </Field>
              <Field>
                <FieldLabel>Nota Fiscal</FieldLabel>
                <Input
                  maxLength={80}
                  onChange={(e) => setEditAnimalDraft((d) => ({ ...d, invoice_number: e.target.value }))}
                  value={editAnimalDraft.invoice_number}
                />
              </Field>
            </div>
            <SelectField
              items={farmItems}
              label="Fazenda"
              onValueChange={(value) => handleFarmSelect("edit-animal", value)}
              value={editAnimalDraft.farm_id}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                items={speciesItems}
                label="Especie"
                onValueChange={(value) =>
                  setEditAnimalDraft((d) => ({ ...d, breed_id: noBreedValue, species: value }))
                }
                value={editAnimalDraft.species}
              />
              <SelectField
                items={editAnimalBreedItems}
                label="Raca"
                onValueChange={(value) =>
                  handleBreedSelect("edit-animal", editAnimalDraft.species, value)
                }
                value={editAnimalDraft.breed_id}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                items={entryTypeItems}
                label="Tipo de entrada"
                onValueChange={(value) => setEditAnimalDraft((d) => ({ ...d, entry_type: value }))}
                value={editAnimalDraft.entry_type}
              />
              <Field>
                <FieldLabel>Data de entrada</FieldLabel>
                <Input
                  onChange={(e) => setEditAnimalDraft((d) => ({ ...d, entry_date: e.target.value }))}
                  required
                  type="date"
                  value={editAnimalDraft.entry_date}
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                items={ageRangeItems}
                label="Idade em meses"
                onValueChange={(value) => setEditAnimalDraft((d) => ({ ...d, age_range: value }))}
                value={editAnimalDraft.age_range}
              />
              <SelectField
                items={healthStatusItems}
                label="Status de saude"
                onValueChange={(value) => setEditAnimalDraft((d) => ({ ...d, health_status: value }))}
                value={editAnimalDraft.health_status}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel>Peso de entrada em kg</FieldLabel>
                <Input
                  min="0.01"
                  onChange={(e) => setEditAnimalDraft((d) => ({ ...d, weight_kg: e.target.value }))}
                  required
                  step="0.01"
                  type="number"
                  value={editAnimalDraft.weight_kg}
                />
              </Field>
              <Field>
                <FieldLabel>Preco por kg vivo</FieldLabel>
                <CurrencyInput
                  onChange={(value) => setEditAnimalDraft((d) => ({ ...d, price_per_kg: value }))}
                  placeholder="R$ 0,00"
                  required
                  value={editAnimalDraft.price_per_kg}
                />
              </Field>
            </div>
          </FieldGroup>
          <DialogFooter>
            <DialogClose disabled={isSavingAnimal}>Cancelar</DialogClose>
            <Button disabled={!canWrite || isSavingAnimal} onClick={handleSaveAnimal}>
              {isSavingAnimal ? (
                <LoaderCircleIcon data-icon="inline-start" />
              ) : (
                <CheckIcon data-icon="inline-start" />
              )}
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Lot Dialog */}
      <Dialog
        onOpenChange={(open) => { if (!open) setEditingLot(null) }}
        open={editingLot !== null}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar lote</DialogTitle>
          </DialogHeader>
          <FieldGroup>
            <Field>
              <FieldLabel>Identificacao do lote</FieldLabel>
              <Input
                maxLength={80}
                onChange={(e) => setEditLotDraft((d) => ({ ...d, name: e.target.value }))}
                required
                value={editLotDraft.name}
              />
            </Field>
            <SelectField
              items={farmItems}
              label="Fazenda"
              onValueChange={(value) => handleFarmSelect("edit-lot", value)}
              value={editLotDraft.farm_id}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel>GTA</FieldLabel>
                <Input
                  maxLength={80}
                  onChange={(e) => setEditLotDraft((d) => ({ ...d, gta: e.target.value }))}
                  value={editLotDraft.gta}
                />
              </Field>
              <Field>
                <FieldLabel>Nota Fiscal</FieldLabel>
                <Input
                  maxLength={80}
                  onChange={(e) => setEditLotDraft((d) => ({ ...d, invoice_number: e.target.value }))}
                  value={editLotDraft.invoice_number}
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                items={speciesItems}
                label="Especie"
                onValueChange={(value) =>
                  setEditLotDraft((d) => ({ ...d, breed_id: noBreedValue, species: value }))
                }
                value={editLotDraft.species}
              />
              <SelectField
                items={editLotBreedItems}
                label="Raca"
                onValueChange={(value) =>
                  handleBreedSelect("edit-lot", editLotDraft.species, value)
                }
                value={editLotDraft.breed_id}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                items={sexItems}
                label="Sexo do lote"
                onValueChange={(value) => setEditLotDraft((d) => ({ ...d, sex: value }))}
                value={editLotDraft.sex}
              />
              <SelectField
                items={ageRangeItems}
                label="Idade em meses"
                onValueChange={(value) => setEditLotDraft((d) => ({ ...d, age_range: value }))}
                value={editLotDraft.age_range}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                items={entryTypeItems}
                label="Tipo de entrada"
                onValueChange={(value) => setEditLotDraft((d) => ({ ...d, entry_type: value }))}
                value={editLotDraft.entry_type}
              />
              <Field>
                <FieldLabel>Data de entrada</FieldLabel>
                <Input
                  onChange={(e) => setEditLotDraft((d) => ({ ...d, entry_date: e.target.value }))}
                  required
                  type="date"
                  value={editLotDraft.entry_date}
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel>Peso medio de entrada em kg</FieldLabel>
                <Input
                  min="0.01"
                  onChange={(e) => setEditLotDraft((d) => ({ ...d, entry_weight_kg: e.target.value }))}
                  required
                  step="0.01"
                  type="number"
                  value={editLotDraft.entry_weight_kg}
                />
              </Field>
              <Field>
                <FieldLabel>Preco por kg vivo</FieldLabel>
                <CurrencyInput
                  onChange={(value) => setEditLotDraft((d) => ({ ...d, price_per_kg: value }))}
                  placeholder="R$ 0,00"
                  required
                  value={editLotDraft.price_per_kg}
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                items={healthStatusItems}
                label="Status de saude"
                onValueChange={(value) => setEditLotDraft((d) => ({ ...d, health_status: value }))}
                value={editLotDraft.health_status}
              />
              <Field>
                <FieldLabel>Quantidade de animais</FieldLabel>
                <Input
                  min="0"
                  onChange={(e) => setEditLotDraft((d) => ({ ...d, quantity: e.target.value }))}
                  required
                  step="1"
                  type="number"
                  value={editLotDraft.quantity}
                />
              </Field>
            </div>
          </FieldGroup>
          <DialogFooter>
            <DialogClose disabled={isSavingLot}>Cancelar</DialogClose>
            <Button disabled={!canWrite || isSavingLot} onClick={handleSaveLot}>
              {isSavingLot ? (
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
