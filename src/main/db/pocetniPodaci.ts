// Podaci za prvo pokretanje: gazdinstvo sa ručnog računa, proizvodi iz Excel otpremnice
// i brojači koji nastavljaju papirnu numeraciju (poslednji račun 228/26, otpremnica 004/26).
// Bez opisa ispod naziva i sa napomenom „PG Bojić MD nije u sistemu PDV-a.“, kako je gazdinstvo tražilo.
import { type Baza, izvrsi, jedan, uTransakciji } from './baza'

const PROIZVODI: [naziv: string, jm: string, cenaPara: number][] = [
  ['Mladi kajmak', 'kg', 120000],
  ['Stari kajmak', 'kg', 120000],
  ['Mladi sir', 'kg', 35000],
  ['Zreli sir', 'kg', 50000],
  ['Sitan sir', 'kg', 30000]
]

export function upisiPocetnePodatke(db: Baza, godina: number): void {
  const postoji = jedan<{ n: number }>(db, 'SELECT COUNT(*) AS n FROM podesavanja')
  if (postoji && postoji.n > 0) return

  uTransakciji(db, () => {
    izvrsi(
      db,
      `INSERT INTO podesavanja (id, naziv, opis, mesto, tekuci_racun, napomena_pdv, mesto_izdavanja, broj_primeraka)
       VALUES (1, :naziv, :opis, :mesto, :racun, :napomena, :mesto, 2)`,
      {
        naziv: 'PG Bojić MD',
        opis: '',
        mesto: 'Požega',
        racun: '160-123456-54',
        napomena: 'PG Bojić MD nije u sistemu PDV-a.'
      }
    )
    for (const [naziv, jm, cenaPara] of PROIZVODI) {
      izvrsi(db, 'INSERT INTO proizvodi (naziv, jm, cena_para) VALUES (:naziv, :jm, :cena)', {
        naziv,
        jm,
        cena: cenaPara
      })
    }
    izvrsi(db, `INSERT INTO kupci (naziv, mesto) VALUES ('SZR „Primer“', 'Požega')`)
    if (godina === 2026) {
      izvrsi(
        db,
        "INSERT INTO brojaci (tip, godina, pocetni) VALUES ('RACUN', 2026, 229), ('OTPREMNICA', 2026, 5)"
      )
    }
  })
}
