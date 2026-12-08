// Gde aplikacija drži podatke. Baza je u AppData (korisnik je ne dira),
// a PDF-ovi i rezervne kopije u Dokumentima, gde ih korisnik lako nađe.
import { app } from 'electron'
import { is } from '@electron-toolkit/utils'
import { join } from 'node:path'

export function folderPodataka(): string {
  return app.getPath('userData')
}

export function putanjaBaze(): string {
  return join(folderPodataka(), 'racuni.db')
}

export function folderDokumenata(): string {
  if (process.env.RACUNI_DOKUMENTI) return process.env.RACUNI_DOKUMENTI
  return join(app.getPath('documents'), is.dev ? 'Računi Bojić (razvoj)' : 'Računi Bojić')
}

export function folderPdf(godina?: number): string {
  const osnova = join(folderDokumenata(), 'PDF')
  return godina ? join(osnova, String(godina)) : osnova
}

export function folderBackup(): string {
  return join(folderDokumenata(), 'Rezervne kopije')
}

export function folderLogova(): string {
  return join(folderPodataka(), 'logovi')
}
