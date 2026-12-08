// Jedina vrata između ekrana i baze. Svaki ulaz prolazi Zod proveru,
// a greške se vraćaju kao razumljive poruke (ekran ih prikazuje korisniku).
import { BrowserWindow, dialog, ipcMain, shell, type IpcMainInvokeEvent } from 'electron'
import { resolve, sep } from 'node:path'
import { z } from 'zod'
import {
  Datum,
  Godina,
  Id,
  BrojacSema,
  DokumentUnosSema,
  KupacUnosSema,
  PodesavanjaSema,
  porukaGreske,
  ProizvodUnosSema,
  StornoSema,
  TipSema
} from '../shared/seme'
import { godinaIzDatuma } from '../shared/dokument'
import type { Baza } from './db/baza'
import { listaKupaca, postaviAktivanKupac, sacuvajKupca } from './repo/kupci'
import { listaProizvoda, postaviAktivanProizvod, sacuvajProizvod } from './repo/proizvodi'
import {
  brojaci,
  postaviBrojac,
  postaviDodatniBackupFolder,
  procitajPodesavanja,
  sacuvajPodesavanja
} from './repo/podesavanja'
import {
  godineDokumenata,
  istorijaDokumenta,
  listaDokumenata,
  obrisiDokument,
  poslednjaCena,
  procitajDokument,
  sacuvajDokument,
  sledeciBroj,
  stornirajDokument
} from './repo/dokumenti'
import { backupInfo, napraviBackup } from './backup'
import { otvoriPregled, sacuvajPdf, skloniPdf, stampaj, type Ucitaj } from './stampa'
import { folderBackup, folderDokumenata, folderPdf } from './putanje'
import { zapisiGresku } from './log'

type Rukovalac = (e: IpcMainInvokeEvent, ...argumenti: never[]) => unknown

function obradi(kanal: string, rukovalac: Rukovalac): void {
  ipcMain.handle(kanal, async (e, ...argumenti) => {
    try {
      return {
        ok: true,
        podaci: await (rukovalac as (e: IpcMainInvokeEvent, ...a: unknown[]) => unknown)(
          e,
          ...argumenti
        )
      }
    } catch (greska) {
      zapisiGresku(kanal, greska)
      return { ok: false, greska: porukaGreske(greska) }
    }
  })
}

async function otvoriFolder(folder: string): Promise<void> {
  const { mkdir } = await import('node:fs/promises')
  await mkdir(folder, { recursive: true })
  const greska = await shell.openPath(folder)
  if (greska) throw new Error(`Folder nije mogao da se otvori: ${greska}`)
}

export interface IpcKontekst {
  ucitaj: Ucitaj
  preload: string
  ikona: string
}

export function registrujIpc(db: Baza, k: IpcKontekst): void {
  // Kupci
  obradi('kupci:lista', () => listaKupaca(db))
  obradi('kupci:sacuvaj', (_e, unos: unknown) => sacuvajKupca(db, KupacUnosSema.parse(unos)))
  obradi('kupci:aktivan', (_e, id: unknown, aktivan: unknown) =>
    postaviAktivanKupac(db, Id.parse(id), z.boolean().parse(aktivan))
  )

  // Proizvodi
  obradi('proizvodi:lista', () => listaProizvoda(db))
  obradi('proizvodi:sacuvaj', (_e, unos: unknown) =>
    sacuvajProizvod(db, ProizvodUnosSema.parse(unos))
  )
  obradi('proizvodi:aktivan', (_e, id: unknown, aktivan: unknown) =>
    postaviAktivanProizvod(db, Id.parse(id), z.boolean().parse(aktivan))
  )

  // Računi i otpremnice
  obradi('dokumenti:lista', (_e, tip: unknown, godina: unknown) =>
    listaDokumenata(db, TipSema.parse(tip), Godina.parse(godina))
  )
  obradi('dokumenti:godine', (_e, tip: unknown) => godineDokumenata(db, TipSema.parse(tip)))
  obradi('dokumenti:procitaj', (_e, id: unknown) => procitajDokument(db, Id.parse(id)))
  obradi(
    'dokumenti:sledeciBroj',
    (_e, tip: unknown, datum: unknown) =>
      sledeciBroj(db, TipSema.parse(tip), godinaIzDatuma(Datum.parse(datum))).broj
  )
  obradi('dokumenti:sacuvaj', async (_e, unos: unknown) => {
    const u = DokumentUnosSema.parse(unos)
    const stari = u.id ? procitajDokument(db, u.id) : null
    const d = sacuvajDokument(db, u)
    // promenjen broj: PDF sa starim brojem ne sme da ostane u arhivi
    if (stari && stari.broj !== d.broj)
      await skloniPdf(stari, `stari broj, sada ${d.broj.replace('/', '-')}`).catch((g) =>
        zapisiGresku('pdf:stari-broj', g)
      )
    return d
  })
  obradi('dokumenti:storniraj', (_e, id: unknown, razlog: unknown) => {
    const s = StornoSema.parse({ id, razlog })
    return stornirajDokument(db, s.id, s.razlog)
  })
  obradi('dokumenti:obrisi', async (_e, id: unknown) => {
    const d = obrisiDokument(db, Id.parse(id))
    await skloniPdf(d, 'obrisan').catch((g) => zapisiGresku('pdf:obrisan', g))
    return d
  })
  obradi('dokumenti:poslednjaCena', (_e, kupacId: unknown, proizvodId: unknown) =>
    poslednjaCena(db, Id.parse(kupacId), Id.parse(proizvodId))
  )
  obradi('dokumenti:istorija', (_e, id: unknown) => istorijaDokumenta(db, Id.parse(id)))

  // Podešavanja
  obradi('podesavanja:procitaj', () => procitajPodesavanja(db))
  obradi('podesavanja:sacuvaj', (_e, unos: unknown) =>
    sacuvajPodesavanja(db, PodesavanjaSema.parse(unos))
  )
  obradi('podesavanja:brojaci', (_e, godina: unknown) => brojaci(db, Godina.parse(godina)))
  obradi('podesavanja:postaviBrojac', (_e, tip: unknown, godina: unknown, sledeci: unknown) => {
    const b = BrojacSema.parse({ tip, godina, sledeci })
    postaviBrojac(db, b.tip, b.godina, b.sledeci)
    return brojaci(db, b.godina)
  })

  // Štampa
  obradi('stampa:otvori', (e, id: unknown) =>
    otvoriPregled(
      Id.parse(id),
      BrowserWindow.fromWebContents(e.sender),
      k.ucitaj,
      k.preload,
      k.ikona
    )
  )
  obradi('stampa:stampaj', (e) => stampaj(e.sender))
  obradi('stampa:pdf', (e, id: unknown) => sacuvajPdf(db, e.sender, Id.parse(id)))
  obradi('stampa:otvoriFolder', () => otvoriFolder(folderPdf()))
  obradi('stampa:otvoriFajl', async (_e, putanja: unknown) => {
    // dozvoljeno samo otvaranje fajlova koje je program sam napravio
    const p = resolve(z.string().parse(putanja))
    if (!p.startsWith(resolve(folderDokumenata()) + sep))
      throw new Error('Taj fajl ne može da se otvori.')
    const greska = await shell.openPath(p)
    if (greska) throw new Error(`Fajl nije mogao da se otvori: ${greska}`)
  })

  // Rezervne kopije
  obradi('backup:info', () => backupInfo(db))
  obradi('backup:napravi', () => napraviBackup(db))
  obradi('backup:otvoriFolder', () => otvoriFolder(folderBackup()))
  obradi('backup:izaberiDodatni', async (e) => {
    const prozor = BrowserWindow.fromWebContents(e.sender)
    const opcije = {
      title: 'Izaberite folder za dodatnu kopiju (USB ili OneDrive)',
      properties: ['openDirectory', 'createDirectory'] as ('openDirectory' | 'createDirectory')[]
    }
    const izbor = prozor
      ? await dialog.showOpenDialog(prozor, opcije)
      : await dialog.showOpenDialog(opcije)
    if (izbor.canceled || !izbor.filePaths[0]) return null
    postaviDodatniBackupFolder(db, izbor.filePaths[0])
    return izbor.filePaths[0]
  })
  obradi('backup:ukloniDodatni', () => postaviDodatniBackupFolder(db, ''))
}
