import { app, BrowserWindow, shell } from 'electron'
import { join } from 'node:path'
import { mkdirSync } from 'node:fs'
import { electronApp, is, optimizer } from '@electron-toolkit/utils'
import ikona from '../../resources/icon.png?asset'
import {
  type Baza,
  izWalUKlasican,
  jeWalBaza,
  migriraj,
  otvoriBazu,
  trebaMigracija,
  verzijaSeme
} from './db/baza'
import { upisiPocetnePodatke } from './db/pocetniPodaci'
import { registrujIpc } from './ipc'
import { backupAkoDanasNije, napraviBackup, sacuvajWalBazuPreNadogradnje } from './backup'
import { putanjaBaze } from './putanje'
import { zapisiGresku } from './log'

// Podaci za razvoj i za pravu upotrebu su odvojeni (testiranje ne dira prave račune).
app.setPath(
  'userData',
  process.env.RACUNI_PODACI ??
    join(app.getPath('appData'), is.dev ? 'racuni-bojic-razvoj' : 'racuni-bojic')
)

// Polja za datum prikazuju srpski format (17.10.2026.) bez obzira na jezik Windows-a.
app.commandLine.appendSwitch('lang', 'sr')

// Samo jedan prozor programa: dva bi istovremeno pisala u istu bazu.
if (!app.requestSingleInstanceLock()) app.quit()

const preload = join(__dirname, '../preload/index.js')
let db: Baza | null = null
let glavniProzor: BrowserWindow | null = null

function ucitaj(prozor: BrowserWindow, hash = ''): void {
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    prozor.loadURL(process.env['ELECTRON_RENDERER_URL'] + hash)
  } else {
    prozor.loadFile(join(__dirname, '../renderer/index.html'), { hash: hash.replace(/^#/, '') })
  }
}

function napraviGlavniProzor(): void {
  const prozor = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 1000,
    minHeight: 660,
    show: false,
    title: 'Računi — PG Bojić MD',
    autoHideMenuBar: true,
    icon: ikona,
    backgroundColor: '#f4f6f9',
    webPreferences: { preload, sandbox: true }
  })
  prozor.once('ready-to-show', () => {
    prozor.maximize()
    prozor.show()
  })
  prozor.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) shell.openExternal(url)
    return { action: 'deny' }
  })
  // kad se zatvori glavni prozor, zatvaraju se i pregledi za štampu
  prozor.on('close', () => {
    for (const p of BrowserWindow.getAllWindows()) if (p !== prozor) p.close()
  })
  prozor.on('closed', () => {
    glavniProzor = null
  })
  ucitaj(prozor)
  glavniProzor = prozor
}

app.on('second-instance', () => {
  if (glavniProzor) {
    if (glavniProzor.isMinimized()) glavniProzor.restore()
    glavniProzor.focus()
  }
})

app.whenReady().then(async () => {
  electronApp.setAppUserModelId('rs.bojicmd.racuni')
  app.on('browser-window-created', (_, prozor) => optimizer.watchWindowShortcuts(prozor))

  mkdirSync(app.getPath('userData'), { recursive: true })
  // baza iz verzije 1.0 je u WAL režimu: prvo sirova kopija, pa prelazak na klasičan režim
  if (jeWalBaza(putanjaBaze())) {
    await sacuvajWalBazuPreNadogradnje(putanjaBaze())
    izWalUKlasican(putanjaBaze())
  }
  const baza = otvoriBazu(putanjaBaze())
  // pre promene šeme postojeće baze uvek napravi kopiju, pod svojim imenom
  // (kopija pri zatvaranju istog minuta bi je inače zamenila već izmenjenom bazom)
  if (trebaMigracija(baza) && verzijaSeme(baza) > 0) await napraviBackup(baza, 'pre-nadogradnje')
  migriraj(baza)
  upisiPocetnePodatke(baza, new Date().getFullYear())
  db = baza

  registrujIpc(baza, { ucitaj, preload, ikona })
  napraviGlavniProzor()
  backupAkoDanasNije(baza).catch((greska) => zapisiGresku('backup:dnevni', greska))
})

// Pri izlasku: prvo rezervna kopija; baza se zatvara tek kad izlazak zaista krene
// (izlazak može da se otkaže ako na ekranu ima nesačuvan račun).
let kopijaNaIzlazu = false
app.on('before-quit', (e) => {
  if (kopijaNaIzlazu || !db) return
  e.preventDefault()
  napraviBackup(db)
    .catch((greska) => zapisiGresku('backup:izlaz', greska))
    .finally(() => {
      kopijaNaIzlazu = true
      app.quit()
    })
})

app.on('will-quit', () => {
  try {
    db?.close()
  } catch (greska) {
    zapisiGresku('baza:zatvaranje', greska)
  }
  db = null
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
