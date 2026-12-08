// Greške se upisuju u fajl, da se vidi šta se desilo kad korisnik javi „neće“.
import { appendFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { folderLogova } from './putanje'

export function zapisiGresku(gde: string, greska: unknown): void {
  const opis = greska instanceof Error ? (greska.stack ?? greska.message) : String(greska)
  console.error(`[${gde}]`, opis)
  try {
    mkdirSync(folderLogova(), { recursive: true })
    appendFileSync(
      join(folderLogova(), 'greske.log'),
      `[${new Date().toISOString()}] ${gde}: ${opis}\n`
    )
  } catch {
    // ako ni log ne može da se upiše, nemamo kome da javimo
  }
}
