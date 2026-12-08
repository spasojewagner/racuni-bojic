/** Oznake primeraka za štampu: 1 = original, 2 = original i kopija, 3 = original i dve kopije. */
export function primerciZaStampu(brojPrimeraka: number): string[] {
  return ['ORIGINAL', 'KOPIJA', 'KOPIJA'].slice(0, Math.min(Math.max(brojPrimeraka, 1), 3))
}
