// Iznos slovima na srpskom (latinica): 1200000 para → "Dvanaest hiljada dinara i 00/100".

const JEDINICE_M = ['', 'jedan', 'dva', 'tri', 'četiri', 'pet', 'šest', 'sedam', 'osam', 'devet']
const JEDINICE_Z = ['', 'jedna', 'dve', 'tri', 'četiri', 'pet', 'šest', 'sedam', 'osam', 'devet']
const NAEST = [
  'deset',
  'jedanaest',
  'dvanaest',
  'trinaest',
  'četrnaest',
  'petnaest',
  'šesnaest',
  'sedamnaest',
  'osamnaest',
  'devetnaest'
]
const DESETICE = [
  '',
  '',
  'dvadeset',
  'trideset',
  'četrdeset',
  'pedeset',
  'šezdeset',
  'sedamdeset',
  'osamdeset',
  'devedeset'
]
const STOTINE = [
  '',
  'sto',
  'dvesta',
  'trista',
  'četiristo',
  'petsto',
  'šeststo',
  'sedamsto',
  'osamsto',
  'devetsto'
]

function triCifre(n: number, zenskiRod: boolean): string {
  const s = Math.floor(n / 100)
  const d = Math.floor((n % 100) / 10)
  const j = n % 10
  const reci: string[] = []
  if (s) reci.push(STOTINE[s])
  if (d === 1) {
    reci.push(NAEST[j])
  } else {
    if (d) reci.push(DESETICE[d])
    if (j) reci.push((zenskiRod ? JEDINICE_Z : JEDINICE_M)[j])
  }
  return reci.join(' ')
}

/** Oblik imenice po poslednje dve cifre: 1 hiljada, 2–4 hiljade, 5+ i 11–14 hiljada. */
function oblik(n: number, jedan: string, dvaDoCetiri: string, ostalo: string): string {
  const d2 = n % 100
  const d1 = n % 10
  if (d2 >= 11 && d2 <= 14) return ostalo
  if (d1 === 1) return jedan
  if (d1 >= 2 && d1 <= 4) return dvaDoCetiri
  return ostalo
}

/** 12000 → "dvanaest hiljada" */
export function brojSlovima(n: number): string {
  if (n === 0) return 'nula'
  const delovi: string[] = []
  const milijarde = Math.floor(n / 1e9)
  const milioni = Math.floor((n % 1e9) / 1e6)
  const hiljade = Math.floor((n % 1e6) / 1e3)
  const ostatak = n % 1e3
  if (milijarde) {
    delovi.push(
      `${triCifre(milijarde, true)} ${oblik(milijarde, 'milijarda', 'milijarde', 'milijardi')}`
    )
  }
  if (milioni)
    delovi.push(`${triCifre(milioni, false)} ${oblik(milioni, 'milion', 'miliona', 'miliona')}`)
  if (hiljade === 1) delovi.push('hiljadu')
  else if (hiljade)
    delovi.push(`${triCifre(hiljade, true)} ${oblik(hiljade, 'hiljada', 'hiljade', 'hiljada')}`)
  if (ostatak) delovi.push(triCifre(ostatak, false))
  return delovi.join(' ')
}

/** 1200000 (para) → "Dvanaest hiljada dinara i 00/100" */
export function iznosSlovima(para: number): string {
  const abs = Math.abs(para)
  const dinari = Math.floor(abs / 100)
  const p = String(abs % 100).padStart(2, '0')
  const dinarRec = oblik(dinari, 'dinar', 'dinara', 'dinara')
  const tekst = `${para < 0 ? 'minus ' : ''}${brojSlovima(dinari)} ${dinarRec} i ${p}/100`
  return tekst.charAt(0).toUpperCase() + tekst.slice(1)
}
