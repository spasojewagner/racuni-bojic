# Računi Bojić

Desktop aplikacija za Windows za PG Bojić MD: kupci, proizvodi, računi i otpremnice, štampa sa logom i PDF arhiva.
Radi bez interneta, a svi podaci su u jednom SQLite fajlu.

**Radi na Windows-u 8.1, 10 i 11 (64-bit).** Računar gazdinstva ima Windows 8.1, pa je program na Electron-u 22,
poslednjem koji podržava Windows 7/8/8.1. Kad gazdinstvo pređe na Windows 10/11, može da se pređe na noviji Electron
(tada se vraća i `node:sqlite`; baza ostaje ista).

## Demo u browseru

Isti ekrani rade i u browseru (`npm run build:win` za Windows, `npm run build:web` za demo, Vercel ga gradi sam iz `vercel.json`).
U demu je baza SQLite preko sql.js i čuva se u browseru (`src/web`); sav kod baze i upita iz `src/main` je isti.
Podaci u repou su probni (tekući račun i kupac nisu pravi).

## Pokretanje

U VS Code-u: **Terminal → Run Build Task** (Ctrl+Shift+B). Zadatak „Pokreni aplikaciju“ uradi `npm install`, pa `npm run dev`.

Iz terminala:

```bash
npm install
npm run dev
```

Potreban je Node.js 22.12 ili noviji (Vite 8).

## Provera

```bash
npm test            # 58 testova: obračun, iznos slovima, PIB i tekući račun, baza (numeracija, izmena, storno, nadogradnja)
npm run typecheck
```

## Setup.exe za prijatelja

```bash
npm run build:win   # → dist/Racuni-Bojic-Setup-1.2.0.exe
```

Instalira se dvoklikom i pravi prečicu „Računi Bojić“ na desktopu. Pošto instalacija nije potpisana, Windows prvi put kaže
„Nepoznat izdavač“: kliknite „Više informacija“, pa „Ipak pokreni“. Nova verzija se instalira preko stare, podaci ostaju.

## Gde su podaci

| Šta             | Gde                                                                                                      |
| --------------- | -------------------------------------------------------------------------------------------------------- |
| Baza            | `%APPDATA%\racuni-bojic\racuni.db` (u razvoju `racuni-bojic-razvoj`, da testiranje ne dira prave račune) |
| PDF dokumenti   | `Dokumenti\Računi Bojić\PDF\2026\Racun-229-26.pdf` (u razvoju „Računi Bojić (razvoj)“)                   |
| Rezervne kopije | `Dokumenti\Računi Bojić\Rezervne kopije`: pri svakom zatvaranju i jednom dnevno, čuva se poslednjih 30   |
| Log grešaka     | `%APPDATA%\racuni-bojic\logovi\greske.log`                                                               |

## Struktura

| Folder             | Šta je unutra                                                                     |
| ------------------ | --------------------------------------------------------------------------------- |
| `src/main`         | main proces: baza (`db/`), upiti (`repo/`), IPC, štampa i PDF, rezervne kopije    |
| `src/preload`      | `window.api`, jedina veza ekrana sa main procesom                                 |
| `src/renderer/src` | React ekrani (`ekrani/`), delovi (`komponente/`), šablon za štampu (`stampa/`)    |
| `src/shared`       | tipovi, Zod šeme, obračun u parama, iznos slovima, provera PIB-a i tekućeg računa |
| `tests`            | Vitest testovi                                                                    |

## Odluke koje čuvaju tačnost

- **SQLite u WebAssembly-ju (`node-sqlite3-wasm`).** Nema native modula, pa `npm install` na Windows-u ništa ne kompajlira,
  a isti kod radi i u testovima (Node) i u programu (Electron 22, Node 16). Ovaj SQLite nema WAL, pa baza radi sa
  klasičnim dnevnikom (journal). Baza iz verzije 1.0 (WAL) se pri prvom pokretanju sama prebaci, uz sirovu kopiju
  `racuni-…-pre-nadogradnje-wal.db`. Rezervne kopije se prave sa `VACUUM INTO`.
- **Novac u parama** (ceo broj). 1,005 kg × 100,00 din je 100,50, a ne 100,49.
- **Snimak podataka.** Dokument čuva kopiju kupca i gazdinstva iz trenutka čuvanja; kasnije promene ne menjaju stare račune.
- **Broj** se sam popuni sledećim slobodnim, a može da se upiše i ručno (i kod izmene). Sledeći broj se računa:
  veći od početnog broja godine (`brojaci.pocetni`, 229 i 005 nastavljaju papir) i od najvećeg postojećeg.
  Isti broj ne može dva puta u godini (`UNIQUE` + jasna poruka ko ga već ima).
- **Izmena računa** zadržava broj; prethodna verzija ide u `dokument_istorija` i vidi se u programu.
- **Storno ili brisanje.** Storniran dokument ostaje u spisku sa brojem; obrisan nestaje, a njegov broj postaje
  slobodan. Obrisan dokument se ceo čuva u tabeli `obrisani_dokumenti` (JSON sa stavkama i istorijom), a njegov PDF
  ide u `PDF\<godina>\Obrisani`. Kupci i proizvodi se arhiviraju, ne brišu.
- **Svaki ulaz u main proces prolazi Zod proveru**, sa porukama na srpskom.
- **Migracije** su u `src/main/db/migracije.ts`: nova izmena šeme je nova stavka na kraju niza (`PRAGMA user_version`).
  Pre migracije postojeće baze program sam pravi rezervnu kopiju `racuni-…-pre-nadogradnje.db`, koja se ne briše sa starima.

## Sledeći koraci (nije urađeno)

- PDV i rabat u formi računa: baza i šablon ih već podržavaju, treba samo dodati kolone u formu.
- Izveštaj prometa po kupcu i mesecu, sa izvozom u Excel za knjigovođu.
- IPS QR kod na računu, da kupac plati skeniranjem u m-bankingu.
- Pravne napomene (PDV, fiskalizacija, e-otpremnice) potvrditi sa knjigovođom.
- Electron 22 više ne dobija bezbednosne zakrpe. Program ne otvara sajtove i radi bez interneta, pa je rizik mali,
  ali pri prelasku računara na Windows 10/11 treba preći na noviji Electron.
