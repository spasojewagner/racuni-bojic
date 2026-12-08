// Demo u browseru nema diska; baza.ts uvozi ove funkcije samo za prelazak sa WAL baze (Electron).
const nema = (): never => {
  throw new Error('Nema diska u browseru.')
}
export const closeSync = nema
export const openSync = nema
export const readSync = nema
export const rmSync = nema
export const existsSync = (): boolean => false
