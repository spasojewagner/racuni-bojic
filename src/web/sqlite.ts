// Demo u browseru: isti API kao node-sqlite3-wasm (get/all/run/exec), ali preko sql.js,
// pa sav kod baze i upita iz src/main radi bez izmena. Baza se čuva u localStorage.
import type { Database as SqlJsBaza, SqlJsStatic, BindParams } from 'sql.js'

const KLJUC = 'racuni-bojic-demo-baza'
let SQL: SqlJsStatic

export function postaviSqlJs(s: SqlJsStatic): void {
  SQL = s
}

export function obrisiDemoBazu(): void {
  localStorage.removeItem(KLJUC)
}

export class Database {
  private db: SqlJsBaza

  constructor() {
    const sacuvano = localStorage.getItem(KLJUC)
    this.db = new SQL.Database(
      sacuvano ? Uint8Array.from(atob(sacuvano), (c) => c.charCodeAt(0)) : undefined
    )
  }

  exec(sql: string): void {
    this.db.exec(sql)
  }

  all(sql: string, parametri?: BindParams): Record<string, unknown>[] {
    const upit = this.db.prepare(sql)
    try {
      if (parametri) upit.bind(parametri)
      const redovi: Record<string, unknown>[] = []
      while (upit.step()) redovi.push(upit.getAsObject())
      return redovi
    } finally {
      upit.free()
    }
  }

  get(sql: string, parametri?: BindParams): Record<string, unknown> | null {
    return this.all(sql, parametri)[0] ?? null
  }

  run(sql: string, parametri?: BindParams): { changes: number; lastInsertRowid: number } {
    this.db.run(sql, parametri)
    const changes = this.db.getRowsModified()
    const id = this.db.exec('SELECT last_insert_rowid()')[0].values[0][0] as number
    return { changes, lastInsertRowid: id }
  }

  close(): void {}

  /** Upis u localStorage. export() ponovo otvara bazu, pa se foreign_keys mora vratiti. */
  sacuvaj(): void {
    const bajtovi = this.db.export()
    this.db.exec('PRAGMA foreign_keys = ON')
    let s = ''
    for (let i = 0; i < bajtovi.length; i += 0x8000)
      s += String.fromCharCode(...bajtovi.subarray(i, i + 0x8000))
    localStorage.setItem(KLJUC, btoa(s))
  }
}
