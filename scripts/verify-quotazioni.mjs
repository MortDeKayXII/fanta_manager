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

  await page.goto(BASE + 'season/players')
  await page.waitForSelector('text=1 · Importa la lista giocatori')
  await page.setInputFiles(
    'input[type=file]',
    path.resolve('season_inputs_tips/Quotazioni_Fantacalcio_Stagione_2026_27.xlsx'),
  )
  await page.waitForSelector('text=2 · Associa le colonne')
  await page.screenshot({ path: 'shots/quotazioni-mapping.png' })

  // Dump the auto-guessed mapping for the key fields.
  const mapping = await page.evaluate(() => {
    const selects = [...document.querySelectorAll('select')]
    return selects.map((s) => ({ col: s.closest('label')?.querySelector('span')?.textContent, value: s.value }))
  })
  console.log('MAPPING:', JSON.stringify(mapping, null, 2))

  await page.click('text=Aggiorna il database')
  await page.waitForSelector('text=2 · Database attuale')
  await page.screenshot({ path: 'shots/quotazioni-db.png' })

  console.log('ERRORS:', errors)
  await browser.close()
}

run().catch((e) => {
  console.error(e)
  process.exit(1)
})
