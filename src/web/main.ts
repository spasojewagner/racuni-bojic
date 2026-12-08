// Ulaz za demo u browseru (Vercel): sql.js baza, iste migracije i početni podaci, pa isti ekrani.
import initSqlJs from 'sql.js'
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url'
import { Database, obrisiDemoBazu, postaviSqlJs } from './sqlite'
import { migriraj } from '../main/db/baza'
import type { Baza } from '../main/db/baza'
import { upisiPocetnePodatke } from '../main/db/pocetniPodaci'
import { napraviApi } from './api'

postaviSqlJs(await initSqlJs({ locateFile: () => wasmUrl }))
const baza = new Database()
baza.exec('PRAGMA foreign_keys = ON')
migriraj(baza as unknown as Baza)
upisiPocetnePodatke(baza as unknown as Baza, new Date().getFullYear())
baza.sacuvaj()
window.api = napraviApi(baza)

if (!location.hash.startsWith('#/stampa/')) {
  const traka = document.createElement('div')
  traka.className = 'demo-traka'
  traka.innerHTML =
    'Demo u browseru: podaci ostaju samo u ovom browseru. <button type="button">Počni ispočetka</button>'
  traka.querySelector('button')!.onclick = () => {
    obrisiDemoBazu()
    location.reload()
  }
  document.body.append(traka)
}

await import('../renderer/src/main')
