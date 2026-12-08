// Pregled za štampu, štampa i PDF arhiva.
// Isti Chromium crta i ekran i papir, pa PDF izgleda tačno kao odštampan račun.
import { BrowserWindow, type WebContents } from 'electron'
import { existsSync } from 'node:fs'
import { mkdir, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { TipDokumenta } from '../shared/tipovi'
import { danasISO } from '../shared/novac'
import type { Baza } from './db/baza'
import { procitajDokument } from './repo/dokumenti'
import { folderPdf } from './putanje'

type ZaPdf = { tip: TipDokumenta; broj: string; godina: number }

/** „Racun-229-26.pdf“, „Otpremnica-005-26.pdf“ */
function imePdf(d: ZaPdf): string {
  return `${d.tip === 'RACUN' ? 'Racun' : 'Otpremnica'}-${d.broj.replace('/', '-')}.pdf`
}

/**
 * PDF obrisanog dokumenta (ili sa starim brojem) ide u podfolder „Obrisani“, da u arhivi
 * ne ostane račun koga više nema u programu.
 */
export async function skloniPdf(d: ZaPdf, razlog: string): Promise<void> {
  const izvor = join(folderPdf(d.godina), imePdf(d))
  if (!existsSync(izvor)) return
  const folder = join(folderPdf(d.godina), 'Obrisani')
  await mkdir(folder, { recursive: true })
  const sada = new Date()
  const vreme = `${danasISO(sada)} ${String(sada.getHours()).padStart(2, '0')}${String(sada.getMinutes()).padStart(2, '0')}`
  await rename(izvor, join(folder, imePdf(d).replace(/\.pdf$/, ` (${razlog}, ${vreme}).pdf`)))
}

export type Ucitaj = (prozor: BrowserWindow, hash?: string) => void

export function otvoriPregled(
  id: number,
  roditelj: BrowserWindow | null,
  ucitaj: Ucitaj,
  preload: string,
  ikona: string
): void {
  const prozor = new BrowserWindow({
    width: 1000,
    height: 1000,
    minWidth: 820,
    minHeight: 600,
    show: false,
    title: 'Pregled za štampu',
    autoHideMenuBar: true,
    icon: ikona,
    backgroundColor: '#e6e8ec',
    ...(roditelj ? { parent: roditelj } : {}),
    webPreferences: { preload, sandbox: true }
  })
  prozor.once('ready-to-show', () => prozor.show())
  ucitaj(prozor, `#/stampa/${id}`)
}

export function stampaj(wc: WebContents): Promise<void> {
  return new Promise((resolve, reject) => {
    wc.print({ printBackground: true }, (uspeh, razlog) => {
      if (uspeh || razlog === 'cancelled') resolve()
      else reject(new Error(`Štampa nije uspela (${razlog}). Proverite da li je štampač uključen.`))
    })
  })
}

/** Snima PDF dokumenta u Dokumenti › Računi Bojić › PDF › godina i vraća putanju. */
export async function sacuvajPdf(db: Baza, wc: WebContents, id: number): Promise<string> {
  const d = procitajDokument(db, id)
  const pdf = await wc.printToPDF({ preferCSSPageSize: true, printBackground: true })
  const folder = folderPdf(d.godina)
  await mkdir(folder, { recursive: true })
  const fajl = join(folder, imePdf(d))
  await writeFile(fajl, pdf)
  return fajl
}
