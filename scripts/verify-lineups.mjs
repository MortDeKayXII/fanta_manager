import { chromium } from 'playwright'
import path from 'node:path'

const BASE = 'http://localhost:5183/fanta_manager/'

const run = async () => {
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 1280, height: 1200 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })

  await page.goto(BASE, { waitUntil: 'networkidle' })
  console.log('✓ Loaded main page')

  // Go to Season
  await page.click('a:has-text("Stagione")')
  await page.waitForURL(/season\//, { timeout: 10000 })
  console.log('✓ Navigated to season')

  // Go to Giornate (matchdays)
  await page.click('a:has-text("Giornate")')
  await page.waitForSelector('h2:has-text("Importa una giornata")', { timeout: 10000 })
  console.log('✓ On matchdays screen')

  // Try the new formations import UI
  await page.waitForSelector('h2:has-text("Importa formazioni in campo")', { timeout: 5000 })
  console.log('✓ Formations import section found')

  // Try uploading the formations file
  const fileInputs = await page.locator('input[type=file]').all()
  if (fileInputs.length >= 2) {
    await fileInputs[1].setInputFiles(
      path.resolve('season_inputs_tips/fanta-pepe_formazioni_429278_g14.xlsx'),
    )
    await page.waitForSelector('p:has-text("squadre riconosciute")', { timeout: 15000 })
    console.log('✓ Formations parsed')

    // Set gameweek and import
    await page.fill('input[type=number]:nth-of-type(2)', '14')
    await page.click('button:has-text("Importa formazioni")')
    console.log('✓ Formations imported')
  } else {
    console.log('⚠ Could not find second file input')
  }

  await page.screenshot({ path: 'shots/lineup-import.png' })
  console.log('ERRORS:', errors.length > 0 ? errors : '[]')
  await browser.close()
}

run().catch((e) => {
  console.error(e)
  process.exit(1)
})
