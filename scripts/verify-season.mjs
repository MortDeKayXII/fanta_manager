import { chromium } from 'playwright'
import path from 'node:path'

const BASE = 'http://localhost:5183/fanta_manager/'

const run = async () => {
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })

  await page.goto(BASE)
  await page.waitForSelector('text=FantaDraft Assistant')

  // Draft side still works
  await page.getByRole('heading', { name: 'Draft', exact: true }).click()
  await page.waitForURL('**/draft/live')
  await page.screenshot({ path: 'shots/league-draft-live.png' })

  // Season side
  await page.goto(BASE)
  await page.getByRole('heading', { name: 'Stagione', exact: true }).click()
  await page.waitForURL('**/season/analysis')

  await page.locator('nav a', { hasText: 'Giocatori' }).click()
  await page.waitForURL('**/season/players')
  await page.setInputFiles(
    'input[type=file]',
    path.resolve('season_inputs_tips/Carmy Mantra 26_27.xlsx'),
  )
  await page.waitForSelector('text=2 · Associa le colonne')
  await page.click('text=Aggiorna il database')
  await page.waitForSelector('text=2 · Database attuale')
  await page.screenshot({ path: 'shots/league-players-db.png' })

  await page.locator('nav a', { hasText: 'Giornate' }).click()
  await page.waitForURL('**/season/matchdays')
  await page.setInputFiles(
    'input[type=file]',
    path.resolve(
      'season_inputs_tips/Voti_Fantacalcio_Stagione_2026_27_Giornata_16.xlsx',
    ),
  )
  await page.waitForSelector('text=Numero giornata')
  await page.click('text=/Importa giornata/')
  await page.waitForSelector('text=Giornata 16')

  // Leagues: create a league, import the roster file, mark my team.
  await page.locator('nav a', { hasText: 'Leghe' }).click()
  await page.waitForURL('**/season/leagues')
  await page.fill('input[placeholder="Nome nuova lega"]', 'Fanta Pepe')
  await page.click('text=Crea lega')
  await page.waitForSelector('text=Importa le rose')
  await page.screenshot({ path: 'shots/league-leagues-created.png' })

  await page.setInputFiles(
    'input[type=file]',
    path.resolve('season_inputs_tips/fanta-pepe-rosters-1798623405183.xlsx'),
  )
  await page.waitForSelector('text=squadre importate')
  await page.screenshot({ path: 'shots/league-roster-imported.png' })

  // Expand the first team and mark it as mine.
  const firstTeamHeader = page.locator('text=Pepinho City').first()
  await firstTeamHeader.click()
  await page.waitForTimeout(200)
  await page.screenshot({ path: 'shots/league-team-expanded.png' })

  const starBtn = page.locator('button[title="Segna come la tua squadra"]').first()
  await starBtn.click()
  await page.waitForTimeout(200)
  await page.screenshot({ path: 'shots/league-team-mine.png' })

  await page.locator('nav a', { hasText: 'Analisi' }).click()
  await page.waitForURL('**/season/analysis')
  await page.waitForTimeout(500)
  await page.screenshot({ path: 'shots/league-analysis.png', fullPage: true })

  console.log('ERRORS:', errors)
  await browser.close()
}

run().catch((e) => {
  console.error(e)
  process.exit(1)
})
