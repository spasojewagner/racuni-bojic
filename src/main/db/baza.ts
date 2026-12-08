// Konekcija na SQLite. SQLite je preveden u WebAssembly (node-sqlite3-wasm), pa radi u
// Electron-u 22 (Node 16) bez native modula koje bi trebalo prevoditi na Windows-u.
// Electron 22 je poslednji koji radi na Windows-u 7, 8 i 8.1 (računar gazdinstva ima 8.1).
// Ovaj SQLite ne podržava WAL, pa baza radi u klasičnom režimu sa dnevnikom (journal).
import { Database } from 'node-sqlite3-wasm'
import { closeSync, existsSync, openSync, readSync, rmSync } from 'node:fs'
import { MIGRACIJE } from './migracije'

export type Baza = Database
type Vrednost = string | number | bigint | null | Uint8Array
type Parametri = Record<string, Vrednost>

export function otvoriBazu(putanja: string): Baza {
  const db = new Database(putanja)
  db.exec('PRAGMA foreign_keys = ON')
  return db
}

/** Baze iz verzije 1.0 (Electron 44) su u WAL režimu (bajt 18 zaglavlja je 2). */
export function jeWalBaza(putanja: string): boolean {
  if (!existsSync(putanja)) return false
  const fd = openSync(putanja, 'r')
  try {
    const zaglavlje = Buffer.alloc(20)
    if (readSync(fd, zaglavlje, 0, 20, 0) < 20) return false
    return zaglavlje.toString('latin1', 0, 16) === 'SQLite format 3\0' && zaglavlje[18] === 2
  } finally {
    closeSync(fd)
  }
}

/**
 * Prebacuje WAL bazu u klasičan režim. Uz isključivo zaključavanje ovaj SQLite može da pročita
 * WAL bazu, a `journal_mode = DELETE` prvo prepiše sve iz WAL fajla u bazu (i posle pada programa).
 */
export function izWalUKlasican(putanja: string): void {
  const db = new Database(putanja)
  try {
    db.exec('PRAGMA locking_mode = EXCLUSIVE')
    const r = db.get('PRAGMA journal_mode = DELETE') as { journal_mode: string } | null
    if (r?.journal_mode !== 'delete') throw new Error('Baza nije mogla da pređe u klasičan režim.')
  } finally {
    db.close()
  }
  rmSync(`${putanja}-shm`, { force: true })
}

export function verzijaSeme(db: Baza): number {
  return Number((db.get('PRAGMA user_version') as { user_version: number }).user_version)
}

export function trebaMigracija(db: Baza): boolean {
  return verzijaSeme(db) < MIGRACIJE.length
}

/** Pokreće migracije koje još nisu izvršene, svaku u svojoj transakciji. */
export function migriraj(db: Baza): void {
  for (let v = verzijaSeme(db); v < MIGRACIJE.length; v++) {
    uTransakciji(db, () => {
      db.exec(MIGRACIJE[v])
      db.exec(`PRAGMA user_version = ${v + 1}`)
    })
  }
}

/** Sve ili ništa: ako bilo šta pukne, baza ostaje kakva je bila. */
export function uTransakciji<T>(db: Baza, posao: () => T): T {
  db.exec('BEGIN IMMEDIATE')
  try {
    const rezultat = posao()
    db.exec('COMMIT')
    return rezultat
  } catch (greska) {
    db.exec('ROLLBACK')
    throw greska
  }
}

/** Upiti pišu `:naziv`, a ovaj SQLite traži ključ sa istim prefiksom: { ':naziv': … }. */
function vezi(parametri: Parametri): Record<string, Vrednost> | undefined {
  const kljucevi = Object.keys(parametri)
  if (kljucevi.length === 0) return undefined
  const vezani: Record<string, Vrednost> = {}
  for (const k of kljucevi) vezani[`:${k}`] = parametri[k]
  return vezani
}

export function jedan<T>(db: Baza, sql: string, parametri: Parametri = {}): T | undefined {
  return (db.get(sql, vezi(parametri)) ?? undefined) as T | undefined
}

export function svi<T>(db: Baza, sql: string, parametri: Parametri = {}): T[] {
  return db.all(sql, vezi(parametri)) as T[]
}

export function izvrsi(
  db: Baza,
  sql: string,
  parametri: Parametri = {}
): { promena: number; noviId: number } {
  const r = db.run(sql, vezi(parametri))
  return { promena: Number(r.changes), noviId: Number(r.lastInsertRowid) }
}

/** Dosledna kopija cele baze dok je otvorena. Fajl `odrediste` ne sme da postoji. */
export function kopirajBazu(db: Baza, odrediste: string): void {
  db.run('VACUUM INTO ?', [odrediste])
}
