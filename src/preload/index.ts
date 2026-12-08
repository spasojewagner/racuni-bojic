// Preload: jedina "kapija" ekrana ka main procesu. Ekran ne vidi Node ni bazu,
// samo ove tipizovane funkcije (window.api).
import { contextBridge, ipcRenderer } from 'electron'
import type { Api } from '../shared/tipovi'

type Odgovor<T> = { ok: true; podaci: T } | { ok: false; greska: string }

async function pozovi<T>(kanal: string, ...argumenti: unknown[]): Promise<T> {
  const odgovor = (await ipcRenderer.invoke(kanal, ...argumenti)) as Odgovor<T>
  if (!odgovor.ok) throw new Error(odgovor.greska)
  return odgovor.podaci
}

const api: Api = {
  kupci: {
    lista: () => pozovi('kupci:lista'),
    sacuvaj: (unos) => pozovi('kupci:sacuvaj', unos),
    postaviAktivan: (id, aktivan) => pozovi('kupci:aktivan', id, aktivan)
  },
  proizvodi: {
    lista: () => pozovi('proizvodi:lista'),
    sacuvaj: (unos) => pozovi('proizvodi:sacuvaj', unos),
    postaviAktivan: (id, aktivan) => pozovi('proizvodi:aktivan', id, aktivan)
  },
  dokumenti: {
    lista: (tip, godina) => pozovi('dokumenti:lista', tip, godina),
    godine: (tip) => pozovi('dokumenti:godine', tip),
    procitaj: (id) => pozovi('dokumenti:procitaj', id),
    sledeciBroj: (tip, datum) => pozovi('dokumenti:sledeciBroj', tip, datum),
    sacuvaj: (unos) => pozovi('dokumenti:sacuvaj', unos),
    storniraj: (id, razlog) => pozovi('dokumenti:storniraj', id, razlog),
    obrisi: (id) => pozovi('dokumenti:obrisi', id),
    poslednjaCena: (kupacId, proizvodId) => pozovi('dokumenti:poslednjaCena', kupacId, proizvodId),
    istorija: (id) => pozovi('dokumenti:istorija', id)
  },
  podesavanja: {
    procitaj: () => pozovi('podesavanja:procitaj'),
    sacuvaj: (unos) => pozovi('podesavanja:sacuvaj', unos),
    brojaci: (godina) => pozovi('podesavanja:brojaci', godina),
    postaviBrojac: (tip, godina, sledeci) =>
      pozovi('podesavanja:postaviBrojac', tip, godina, sledeci)
  },
  stampa: {
    otvori: (id) => pozovi('stampa:otvori', id),
    stampaj: () => pozovi('stampa:stampaj'),
    sacuvajPdf: (id) => pozovi('stampa:pdf', id),
    otvoriFolder: () => pozovi('stampa:otvoriFolder'),
    otvoriFajl: (putanja) => pozovi('stampa:otvoriFajl', putanja)
  },
  backup: {
    info: () => pozovi('backup:info'),
    napravi: () => pozovi('backup:napravi'),
    otvoriFolder: () => pozovi('backup:otvoriFolder'),
    izaberiDodatniFolder: () => pozovi('backup:izaberiDodatni'),
    ukloniDodatniFolder: () => pozovi('backup:ukloniDodatni')
  }
}

contextBridge.exposeInMainWorld('api', api)
