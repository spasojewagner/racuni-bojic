// Rezervne kopije baze: pri svakom zatvaranju programa i jednom dnevno.
// Koristi SQLite VACUUM INTO (ispravna kopija i dok je baza otvorena).
import { existsSync } from 'node:fs'
import { copyFile, mkdir, readdir, rename, rm, stat } from 'node:fs/promises'
import { join } from 'node:path'
import type { BackupInfo } from '../shared/tipovi'
import { danasISO } from '../shared/novac'
import { type Baza, kopirajBazu } from './db/baza'
import { procitajPodesavanja } from './repo/podesavanja'
import { folderBackup } from './putanje'
import { zapisiGresku } from './log'

const ZADRZI = 30
const OBRAZAC = /^racuni-\d{4}-\d{2}-\d{2}-\d{4}\.db$/

function oznakaVremena(d = new Date()): string {
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  return `${danasISO(d)}-${hh}${mm}`
}

async function obrisiStare(folder: string): Promise<void> {
  const fajlovi = (await readdir(folder)).filter((f) => OBRAZAC.test(f)).sort()
  for (const f of fajlovi.slice(0, -ZADRZI)) await rm(join(folder, f), { force: true })
}

/** Sa `oznakom` (npr. „pre-nadogradnje“) kopija dobija posebno ime: ne zamenjuje je
 *  obična kopija napravljena istog minuta i ne briše se sa starima. */
export async function napraviBackup(db: Baza, oznaka = ''): Promise<string> {
  const folder = folderBackup()
  await mkdir(folder, { recursive: true })
  const ime = `racuni-${oznakaVremena()}${oznaka ? `-${oznaka}` : ''}.db`
  const fajl = join(folder, ime)
  // VACUUM INTO piše samo u nov fajl: prvo privremeni, pa zameni (i kopiju istog minuta)
  const privremeni = `${fajl}.tmp`
  await rm(privremeni, { force: true })
  kopirajBazu(db, privremeni)
  await rename(privremeni, fajl)
  await obrisiStare(folder)

  const dodatni = procitajPodesavanja(db).dodatniBackupFolder
  if (dodatni) {
    try {
      await copyFile(fajl, join(dodatni, ime))
      await obrisiStare(dodatni)
    } catch (greska) {
      // USB nije ubačen ili folder ne postoji: glavna kopija je ipak napravljena
      zapisiGresku('backup:dodatni-folder', greska)
    }
  }
  return fajl
}

/** Sirova kopija fajla baze iz verzije 1.0 (i njenog WAL fajla) pre prelaska na klasičan režim. */
export async function sacuvajWalBazuPreNadogradnje(putanja: string): Promise<void> {
  const folder = folderBackup()
  await mkdir(folder, { recursive: true })
  const ime = `racuni-${oznakaVremena()}-pre-nadogradnje-wal.db`
  await copyFile(putanja, join(folder, ime))
  const wal = `${putanja}-wal`
  if (existsSync(wal) && (await stat(wal)).size > 0) await copyFile(wal, join(folder, `${ime}-wal`))
}

export async function backupAkoDanasNije(db: Baza): Promise<void> {
  const folder = folderBackup()
  await mkdir(folder, { recursive: true })
  const danas = `racuni-${danasISO()}`
  const ima = (await readdir(folder)).some((f) => f.startsWith(danas))
  if (!ima) await napraviBackup(db)
}

export async function backupInfo(db: Baza): Promise<BackupInfo> {
  const folder = folderBackup()
  let poslednji: string | null = null
  try {
    const fajlovi = (await readdir(folder)).filter((f) => OBRAZAC.test(f)).sort()
    const zadnji = fajlovi.at(-1)
    if (zadnji) {
      const s = await stat(join(folder, zadnji))
      const d = s.mtime
      poslednji = `${danasISO(d)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
    }
  } catch {
    poslednji = null
  }
  return { folder, poslednji, dodatniFolder: procitajPodesavanja(db).dodatniBackupFolder }
}
