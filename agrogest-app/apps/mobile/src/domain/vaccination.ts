import { parseISODate } from './dates';
import type { Entry, VaccinationAge, VaccinationCounts, VaccinationPayload, VaccinationSex } from './types';

export const VACCINATION_AGES: { key: VaccinationAge; label: string }[] = [
  { key: '0-4', label: '0 a 4 meses' },
  { key: '5-12', label: '5 a 12 meses' },
  { key: '13-24', label: '13 a 24 meses' },
  { key: '25-36', label: '25 a 36 meses' },
  { key: '37+', label: 'Mais de 36 meses' },
];

export const VACCINATION_SEXES: { key: VaccinationSex; label: string }[] = [
  { key: 'macho', label: 'Machos' },
  { key: 'femea', label: 'Fêmeas' },
];

export const MAX_VACCINATION_COUNT = 999999;
export const VACCINE_NAME_LIMIT = 120;
export const VACCINE_BATCH_LIMIT = 80;

export type VaccinationEntry = Extract<Entry, { kind: 'vacinacao' }>;

export interface VaccinationDraft {
  id: string;
  farmId: string;
  occurredAt: string;
  payload: VaccinationPayload;
}

export function emptyVaccinationCounts(): VaccinationCounts {
  return Object.fromEntries(VACCINATION_AGES.map(({ key }) => [key, { macho: 0, femea: 0 }])) as VaccinationCounts;
}

export function vaccinationTotals(counts: VaccinationCounts) {
  let males = 0;
  let females = 0;
  for (const { key } of VACCINATION_AGES) {
    males += counts[key].macho;
    females += counts[key].femea;
  }
  return { males, females, total: males + females };
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= MAX_VACCINATION_COUNT;
}

export function isVaccinationPayload(value: unknown): value is VaccinationPayload {
  if (!record(value) || Object.keys(value).length !== 3 || !record(value.counts)) return false;
  if (typeof value.vaccine !== 'string' || value.vaccine.length > VACCINE_NAME_LIMIT || typeof value.batch !== 'string' || value.batch.length > VACCINE_BATCH_LIMIT) return false;
  const counts = value.counts;
  return Object.keys(counts).length === VACCINATION_AGES.length && VACCINATION_AGES.every(({ key }) => {
    const age = counts[key];
    return record(age) && Object.keys(age).length === VACCINATION_SEXES.length && VACCINATION_SEXES.every((sex) => validCount(age[sex.key]));
  });
}

export function vaccinationError(payload: unknown, occurredAt: string, today: string): string | null {
  if (!parseISODate(occurredAt) || occurredAt > today) return 'Informe uma data válida até hoje.';
  if (!isVaccinationPayload(payload)) return 'Confira a vacina e as quantidades por faixa etária.';
  if (vaccinationTotals(payload.counts).total === 0) return 'Registre pelo menos um animal vacinado.';
  return null;
}

export function vaccinationDraftKey(existingId?: string): string {
  return existingId ? `vaccinationDraft:${existingId}` : 'vaccinationDraft';
}
