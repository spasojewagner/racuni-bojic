// Tipovi koje dele main proces, preload i ekrani.
// Novac je UVEK u parama (ceo broj): 1.000,00 din = 100000.

export type TipDokumenta = 'RACUN' | 'OTPREMNICA'
export type StatusDokumenta = 'IZDAT' | 'STORNIRAN'

export interface Kupac {
  id: number
  naziv: string
  adresa: string
  mesto: string
  pib: string
  mb: string
  telefon: string
  email: string
  napomena: string
  aktivan: boolean
}
export type KupacUnos = Omit<Kupac, 'id' | 'aktivan'> & { id?: number }

export interface Proizvod {
  id: number
  sifra: string
  naziv: string
  jm: string
  cenaPara: number
  pdvStopa: number
  aktivan: boolean
}
export type ProizvodUnos = Omit<Proizvod, 'id' | 'aktivan'> & { id?: number }

export interface Podesavanja {
  naziv: string
  opis: string
  adresa: string
  mesto: string
  pib: string
  mb: string
  bpg: string
  tekuciRacun: string
  telefon: string
  email: string
  izdao: string
  uSistemuPdv: boolean
  napomenaPdv: string
  mestoIzdavanja: string
  brojPrimeraka: number
  dodatniBackupFolder: string
}

/** Podaci gazdinstva kakvi su bili u trenutku čuvanja dokumenta. */
export type FirmaSnimak = Pick<
  Podesavanja,
  | 'naziv'
  | 'opis'
  | 'adresa'
  | 'mesto'
  | 'pib'
  | 'mb'
  | 'bpg'
  | 'tekuciRacun'
  | 'telefon'
  | 'email'
  | 'izdao'
  | 'uSistemuPdv'
  | 'napomenaPdv'
>

/** Podaci kupca kakvi su bili u trenutku čuvanja dokumenta. */
export type KupacSnimak = Pick<Kupac, 'naziv' | 'adresa' | 'mesto' | 'pib' | 'mb'>

export interface StavkaUnos {
  proizvodId: number | null
  sifra: string
  naziv: string
  jm: string
  kolicina: number
  cenaPara: number
  rabatProcenat: number
  pdvStopa: number
}

export interface Stavka extends StavkaUnos {
  rb: number
  iznosPara: number
}

export interface DokumentUnos {
  id?: number
  tip: TipDokumenta
  /** Redni broj (230 za 230/26). Bez njega nov dokument dobija sledeći slobodan. */
  redniBroj?: number
  kupacId: number
  datumIzdavanja: string
  datumPrometa: string
  rokPlacanja: string | null
  mestoIzdavanja: string
  mestoIsporuke: string
  napomena: string
  stavke: StavkaUnos[]
}

/** Red u listi dokumenata. */
export interface DokumentRed {
  id: number
  tip: TipDokumenta
  broj: string
  redniBroj: number
  godina: number
  status: StatusDokumenta
  datumIzdavanja: string
  kupacId: number | null
  kupacNaziv: string
  ukupnoPara: number
  izmenjeno: string | null
}

export interface Dokument extends DokumentRed {
  datumPrometa: string
  rokPlacanja: string | null
  mestoIzdavanja: string
  mestoIsporuke: string
  napomena: string
  stornoRazlog: string
  kreirano: string
  kupac: KupacSnimak
  firma: FirmaSnimak
  stavke: Stavka[]
  brojIzmena: number
}

export interface IstorijaRed {
  id: number
  zamenjeno: string
  ukupnoPara: number
  kupacNaziv: string
  brojStavki: number
  datumIzdavanja: string
}

export interface Brojac {
  tip: TipDokumenta
  godina: number
  sledeci: number
  poslednjiIzdat: number | null
}

export interface BackupInfo {
  folder: string
  poslednji: string | null
  dodatniFolder: string
}

/** Sve što ekrani smeju da traže od main procesa (window.api). */
export interface Api {
  kupci: {
    lista(): Promise<Kupac[]>
    sacuvaj(unos: KupacUnos): Promise<Kupac>
    postaviAktivan(id: number, aktivan: boolean): Promise<void>
  }
  proizvodi: {
    lista(): Promise<Proizvod[]>
    sacuvaj(unos: ProizvodUnos): Promise<Proizvod>
    postaviAktivan(id: number, aktivan: boolean): Promise<void>
  }
  dokumenti: {
    lista(tip: TipDokumenta, godina: number): Promise<DokumentRed[]>
    godine(tip: TipDokumenta): Promise<number[]>
    procitaj(id: number): Promise<Dokument>
    sledeciBroj(tip: TipDokumenta, datumIzdavanja: string): Promise<string>
    sacuvaj(unos: DokumentUnos): Promise<Dokument>
    storniraj(id: number, razlog: string): Promise<Dokument>
    obrisi(id: number): Promise<Dokument>
    poslednjaCena(kupacId: number, proizvodId: number): Promise<number | null>
    istorija(id: number): Promise<IstorijaRed[]>
  }
  podesavanja: {
    procitaj(): Promise<Podesavanja>
    sacuvaj(unos: Podesavanja): Promise<Podesavanja>
    brojaci(godina: number): Promise<Brojac[]>
    postaviBrojac(tip: TipDokumenta, godina: number, sledeci: number): Promise<Brojac[]>
  }
  stampa: {
    otvori(id: number): Promise<void>
    stampaj(): Promise<void>
    sacuvajPdf(id: number): Promise<string>
    otvoriFolder(): Promise<void>
    otvoriFajl(putanja: string): Promise<void>
  }
  backup: {
    info(): Promise<BackupInfo>
    napravi(): Promise<string>
    otvoriFolder(): Promise<void>
    izaberiDodatniFolder(): Promise<string | null>
    ukloniDodatniFolder(): Promise<void>
  }
}
