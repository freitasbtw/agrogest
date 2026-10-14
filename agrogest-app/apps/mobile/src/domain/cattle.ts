/** Uma arroba de carcaça = 15 kg. */
export const KG_PER_ARROBA = 15;

export function carcassArrobas(carcassKg: number): number {
  return carcassKg / KG_PER_ARROBA;
}

/** Receita bruta pelo preço negociado por @ de carcaça (RN-11). */
export function saleGrossCents(carcassKg: number, pricePerArrobaCents: number): number {
  return Math.round((carcassKg * pricePerArrobaCents) / KG_PER_ARROBA);
}
