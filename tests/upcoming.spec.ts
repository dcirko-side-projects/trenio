import { expect, test } from '@playwright/test'

test('Nadolazeće čuva razdoblje, prikazuje zadatak jednom i prati ponavljanje', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-17T12:00:00Z'))
  await page.goto('/')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button('Nadolazeće').press('Enter')
  await expect(page.getByText('Nema zadataka u sljedećih 7 dana.')).toBeVisible()
  for (const [title, planned, due] of [
    ['Mjesečni računi', '2027-01-01', '2027-01-10'],
    ['Predaja izvještaja', '', '2026-12-24'],
    ['Kupnja poklona', '2026-12-18', '2026-12-27'],
    ['Pregled troškova', '2026-12-17', '2026-12-20'],
  ]) {
    await button('Dodaj zadatak').click()
    await expect(page.getByLabel('Planirano za')).toHaveValue('2026-12-18')
    await page.getByLabel('Naziv zadatka').fill(title)
    await page.getByLabel('Planirano za').fill(planned)
    await page.getByLabel('Krajnji rok').fill(due)
    if (title === 'Kupnja poklona') await page.getByLabel('Ponavljanje', { exact: true }).selectOption('weekly')
    await button('Spremi').click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }
  const names = page.locator('.task-content > span')
  const week = ['Kupnja poklona', 'Pregled troškova', 'Predaja izvještaja']
  await expect(names).toHaveText(week)
  await button('30 dana').click()
  await expect(names).toHaveText([...week, 'Mjesečni računi'])
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.screenshot({ path: `.local/ui-review/upcoming-${test.info().project.name}.png`, fullPage: true, animations: 'disabled' })
  await page.getByText('Mjesečni računi', { exact: true }).click()
  await page.goBack()
  await expect(button('30 dana')).toHaveAttribute('aria-pressed', 'true')
  page.once('dialog', dialog => dialog.accept())
  await button('Dovrši zadatak: Kupnja poklona').click()
  await expect(names).toHaveText(['Pregled troškova', 'Predaja izvještaja', 'Kupnja poklona', 'Mjesečni računi'])
  await button('7 dana').click()
  await expect(names).toHaveText(['Pregled troškova', 'Predaja izvještaja'])
  await button('Danas').click()
  await expect(page.getByText('Pregled troškova', { exact: true })).toBeVisible()
  await expect(page.getByText('Kupnja poklona', { exact: true })).toHaveCount(0)
})
