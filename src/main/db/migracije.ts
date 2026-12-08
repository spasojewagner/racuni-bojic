// Migracije baze. PRAVILO: postojeće migracije se NIKAD ne menjaju —
// svaka izmena šeme je nova stavka na kraju niza (PRAGMA user_version prati dokle se stiglo).

export const MIGRACIJE: string[] = [
  // 1 — početna šema
  `
  CREATE TABLE podesavanja (
    id                    INTEGER PRIMARY KEY CHECK (id = 1),
    naziv                 TEXT NOT NULL DEFAULT '',
    opis                  TEXT NOT NULL DEFAULT '',
    adresa                TEXT NOT NULL DEFAULT '',
    mesto                 TEXT NOT NULL DEFAULT '',
    pib                   TEXT NOT NULL DEFAULT '',
    mb                    TEXT NOT NULL DEFAULT '',
    bpg                   TEXT NOT NULL DEFAULT '',
    tekuci_racun          TEXT NOT NULL DEFAULT '',
    telefon               TEXT NOT NULL DEFAULT '',
    email                 TEXT NOT NULL DEFAULT '',
    izdao                 TEXT NOT NULL DEFAULT '',
    u_sistemu_pdv         INTEGER NOT NULL DEFAULT 0,
    napomena_pdv          TEXT NOT NULL DEFAULT '',
    mesto_izdavanja       TEXT NOT NULL DEFAULT '',
    broj_primeraka        INTEGER NOT NULL DEFAULT 2,
    dodatni_backup_folder TEXT NOT NULL DEFAULT ''
  );

  CREATE TABLE kupci (
    id        INTEGER PRIMARY KEY,
    naziv     TEXT NOT NULL,
    adresa    TEXT NOT NULL DEFAULT '',
    mesto     TEXT NOT NULL DEFAULT '',
    pib       TEXT NOT NULL DEFAULT '',
    mb        TEXT NOT NULL DEFAULT '',
    telefon   TEXT NOT NULL DEFAULT '',
    email     TEXT NOT NULL DEFAULT '',
    napomena  TEXT NOT NULL DEFAULT '',
    aktivan   INTEGER NOT NULL DEFAULT 1,
    kreirano  TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    izmenjeno TEXT
  );

  CREATE TABLE proizvodi (
    id        INTEGER PRIMARY KEY,
    sifra     TEXT NOT NULL DEFAULT '',
    naziv     TEXT NOT NULL,
    jm        TEXT NOT NULL DEFAULT 'kg',
    cena_para INTEGER NOT NULL DEFAULT 0,
    pdv_stopa INTEGER NOT NULL DEFAULT 0,
    aktivan   INTEGER NOT NULL DEFAULT 1,
    kreirano  TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    izmenjeno TEXT
  );

  CREATE TABLE brojaci (
    tip     TEXT NOT NULL,
    godina  INTEGER NOT NULL,
    sledeci INTEGER NOT NULL,
    PRIMARY KEY (tip, godina)
  );

  CREATE TABLE dokumenti (
    id              INTEGER PRIMARY KEY,
    tip             TEXT NOT NULL CHECK (tip IN ('RACUN', 'OTPREMNICA')),
    godina          INTEGER NOT NULL,
    redni_broj      INTEGER NOT NULL,
    broj            TEXT NOT NULL,
    status          TEXT NOT NULL DEFAULT 'IZDAT' CHECK (status IN ('IZDAT', 'STORNIRAN')),
    datum_izdavanja TEXT NOT NULL,
    datum_prometa   TEXT NOT NULL,
    rok_placanja    TEXT,
    mesto_izdavanja TEXT NOT NULL DEFAULT '',
    mesto_isporuke  TEXT NOT NULL DEFAULT '',
    kupac_id        INTEGER REFERENCES kupci(id),
    kupac_snimak    TEXT NOT NULL,
    firma_snimak    TEXT NOT NULL,
    ukupno_para     INTEGER NOT NULL,
    napomena        TEXT NOT NULL DEFAULT '',
    storno_razlog   TEXT NOT NULL DEFAULT '',
    kreirano        TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    izmenjeno       TEXT,
    UNIQUE (tip, godina, redni_broj)
  );
  CREATE INDEX dokumenti_kupac ON dokumenti (kupac_id);

  CREATE TABLE stavke (
    id             INTEGER PRIMARY KEY,
    dokument_id    INTEGER NOT NULL REFERENCES dokumenti(id) ON DELETE CASCADE,
    rb             INTEGER NOT NULL,
    proizvod_id    INTEGER REFERENCES proizvodi(id),
    sifra          TEXT NOT NULL DEFAULT '',
    naziv          TEXT NOT NULL,
    jm             TEXT NOT NULL,
    kolicina       REAL NOT NULL,
    cena_para      INTEGER NOT NULL,
    rabat_procenat REAL NOT NULL DEFAULT 0,
    pdv_stopa      INTEGER NOT NULL DEFAULT 0,
    iznos_para     INTEGER NOT NULL
  );
  CREATE INDEX stavke_dokument ON stavke (dokument_id);
  CREATE INDEX stavke_proizvod ON stavke (proizvod_id);

  -- Svaka izmena dokumenta čuva prethodnu verziju: ništa se ne gubi.
  CREATE TABLE dokument_istorija (
    id          INTEGER PRIMARY KEY,
    dokument_id INTEGER NOT NULL REFERENCES dokumenti(id),
    podaci      TEXT NOT NULL,
    zamenjeno   TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
  );
  CREATE INDEX istorija_dokument ON dokument_istorija (dokument_id);
  `,

  // 2 — na želju gazdinstva: bez „Poljoprivredno gazdinstvo“ ispod naziva, a na dnu
  //     „PG Bojić MD nije u sistemu PDV-a.“ Menja samo tekst koji korisnik nije već promenio.
  `
  UPDATE podesavanja SET opis = ''
   WHERE id = 1 AND opis = 'Poljoprivredno gazdinstvo';
  UPDATE podesavanja SET napomena_pdv = 'PG Bojić MD nije u sistemu PDV-a.'
   WHERE id = 1 AND napomena_pdv = 'Poljoprivredno gazdinstvo nije u sistemu PDV-a.';
  `,

  // 3 — ručni broj i brisanje dokumenata.
  //     brojaci.sledeci postaje brojaci.pocetni: broj od kog godina kreće. Sledeći broj se računa
  //     (veći od početnog i od najvećeg postojećeg), pa posle brisanja poslednjeg dokumenta njegov
  //     broj ponovo dolazi na red. Do sada je tu stajao „poslednji + 1“, pa se vraća na najmanji
  //     postojeći broj (npr. 229 iz papira); ručno preskočen broj iz Podešavanja ostaje.
  //     Obrisani dokument se čuva ceo (JSON sa stavkama i istorijom), da ne nestane bez traga.
  `
  ALTER TABLE brojaci RENAME COLUMN sledeci TO pocetni;
  UPDATE brojaci SET pocetni = (
    SELECT CASE WHEN brojaci.pocetni > MAX(d.redni_broj) + 1 THEN brojaci.pocetni
                ELSE MIN(brojaci.pocetni, MIN(d.redni_broj)) END
      FROM dokumenti d WHERE d.tip = brojaci.tip AND d.godina = brojaci.godina)
   WHERE EXISTS (SELECT 1 FROM dokumenti d WHERE d.tip = brojaci.tip AND d.godina = brojaci.godina);

  CREATE TABLE obrisani_dokumenti (
    id          INTEGER PRIMARY KEY,
    dokument_id INTEGER NOT NULL,
    tip         TEXT NOT NULL,
    godina      INTEGER NOT NULL,
    broj        TEXT NOT NULL,
    podaci      TEXT NOT NULL,
    obrisano    TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
  );
  `
]
