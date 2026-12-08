// Fajl baze: prelazak sa verzije 1.0 (WAL, node:sqlite) i rezervna kopija (VACUUM INTO).
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, test } from 'vitest'
import {
  izWalUKlasican,
  jeWalBaza,
  jedan,
  kopirajBazu,
  migriraj,
  otvoriBazu,
  verzijaSeme
} from '../src/main/db/baza'
import { upisiPocetnePodatke } from '../src/main/db/pocetniPodaci'
import { MIGRACIJE } from '../src/main/db/migracije'
import { sacuvajKupca } from '../src/main/repo/kupci'

// node:sqlite (kojim je radila verzija 1.0) postoji samo u novijem Node-u
const imaNodeSqlite = (() => {
  try {
    createRequire(import.meta.url)('node:sqlite')
    return true
  } catch {
    return false
  }
})()

let folder = ''
afterEach(() => {
  if (folder) rmSync(folder, { recursive: true, force: true })
  folder = ''
})

/** Baza kakvu je ostavila verzija 1.0: WAL režim, šema v1. `pad`: program pao pre zatvaranja. */
function bazaVerzije10(pad: boolean): string {
  folder = mkdtempSync(join(tmpdir(), 'racuni-wal-'))
  const fajl = join(folder, 'racuni.db')
  const skripta = `
    const { DatabaseSync } = require('node:sqlite')
    const db = new DatabaseSync(process.argv[1])
    db.exec('PRAGMA journal_mode = WAL; PRAGMA wal_autocheckpoint = 0')
    db.exec(process.argv[2])
    db.exec('PRAGMA user_version = 1')
    db.exec("INSERT INTO podesavanja (id, naziv) VALUES (1, 'PG Bojić MD')")
    for (let i = 1; i <= 30; i++) db.prepare('INSERT INTO kupci (naziv) VALUES (?)').run('Kupac ' + i)
    if (process.argv[3] !== 'pad') db.close()
    process.exit(0)`
  execFileSync(process.execPath, ['-e', skripta, fajl, MIGRACIJE[0], pad ? 'pad' : 'cisto'], {
    stdio: 'ignore'
  })
  return fajl
}

describe('baza iz verzije 1.0 (WAL)', () => {
  test.skipIf(!imaNodeSqlite).each([false, true])(
    'prelazi u klasičan režim bez gubitka podataka (pad programa: %s)',
    (pad) => {
      const fajl = bazaVerzije10(pad)
      expect(jeWalBaza(fajl)).toBe(true)
      if (pad) expect(existsSync(`${fajl}-wal`)).toBe(true)

      izWalUKlasican(fajl)
      expect(jeWalBaza(fajl)).toBe(false)

      const db = otvoriBazu(fajl)
      expect(jedan<{ n: number }>(db, 'SELECT COUNT(*) AS n FROM kupci')?.n).toBe(30)
      expect(verzijaSeme(db)).toBe(1)
      migriraj(db)
      expect(verzijaSeme(db)).toBe(MIGRACIJE.length)
      sacuvajKupca(db, {
        naziv: 'Posle nadogradnje',
        adresa: '',
        mesto: 'Požega',
        pib: '',
        mb: '',
        telefon: '',
        email: '',
        napomena: ''
      })
      expect(jedan<{ n: number }>(db, 'SELECT COUNT(*) AS n FROM kupci')?.n).toBe(31)
      db.close()
    }
  )

  test('nova baza nije WAL', () => {
    folder = mkdtempSync(join(tmpdir(), 'racuni-nova-'))
    const fajl = join(folder, 'racuni.db')
    expect(jeWalBaza(fajl)).toBe(false)
    const db = otvoriBazu(fajl)
    migriraj(db)
    upisiPocetnePodatke(db, 2026)
    db.close()
    expect(jeWalBaza(fajl)).toBe(false)
  })
})

describe('rezervna kopija', () => {
  test('VACUUM INTO pravi ispravnu kopiju otvorene baze', () => {
    folder = mkdtempSync(join(tmpdir(), 'racuni-kopija-'))
    const db = otvoriBazu(join(folder, 'racuni.db'))
    migriraj(db)
    upisiPocetnePodatke(db, 2026)
    const kopija = join(folder, 'kopija.db')
    kopirajBazu(db, kopija)
    db.close()

    const k = otvoriBazu(kopija)
    expect(jedan<{ integrity_check: string }>(k, 'PRAGMA integrity_check')?.integrity_check).toBe(
      'ok'
    )
    expect(verzijaSeme(k)).toBe(MIGRACIJE.length)
    expect(jedan<{ naziv: string }>(k, 'SELECT naziv FROM podesavanja')?.naziv).toBe('PG Bojić MD')
    k.close()
  })
})
