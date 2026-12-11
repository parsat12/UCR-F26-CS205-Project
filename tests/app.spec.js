import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('wellnessGuest', '1'))
})

async function navigate(page, name) {
  await page.getByRole('navigation').getByRole('button', { name, exact: true }).click()
}

async function importBackup(page, data) {
  await navigate(page, 'Data Management')
  await page.getByLabel('JSON backup').fill(JSON.stringify(data))
  page.once('dialog', dialog => dialog.accept())
  await page.getByRole('button', { name: 'Import Data', exact: true }).click()
}

test('mood journal, keyboard navigation, persistence and safe text rendering', async ({ page }) => {
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Save how I feel' })).toBeDisabled()
  await page.getByRole('button', { name: '4 Good', exact: true }).focus()
  await page.keyboard.press('Enter')
  await page.getByLabel('Journal note').fill('<img src=x onerror="window.injected=true"> Felt rested.')
  await page.getByRole('button', { name: 'Save how I feel' }).click()
  await expect(page.getByRole('status')).toHaveText('Mood and journal note saved.')
  await page.reload()
  await navigate(page, 'History')
  await expect(page.getByText('<img src=x onerror="window.injected=true"> Felt rested.')).toBeVisible()
  expect(await page.evaluate(() => window.injected)).toBeUndefined()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  page.once('dialog', dialog => dialog.dismiss())
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(page.getByText('Mood: 4')).toBeVisible()
  page.once('dialog', dialog => dialog.accept())
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(page.getByText('No history yet.', { exact: false })).toBeVisible()
  expect(errors).toEqual([])
})

test('sleep, water and exercise create, edit, delete and reload', async ({ page }) => {
  await page.goto('/')
  await navigate(page, 'Wellness')
  const sleep = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Sleep tracker', exact: true }) })
  const water = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Water tracker', exact: true }) })
  const exercise = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Exercise tracker', exact: true }) })
  await sleep.getByLabel('Hours slept').fill('7.5')
  await sleep.getByRole('button', { name: 'Save sleep' }).click()
  await expect(sleep.getByText('7.5 hours · Quality 3/5')).toBeVisible()
  await sleep.getByLabel('Hours slept').fill('8')
  await sleep.getByRole('button', { name: 'Save sleep' }).click()
  await expect(page.getByRole('alert')).toContainText('Only one sleep entry')
  await sleep.getByRole('button', { name: 'Edit sleep', exact: false }).click()
  await sleep.getByLabel('Hours slept').fill('8')
  await sleep.getByRole('button', { name: 'Update sleep' }).click()
  await expect(sleep.getByText('8 hours · Quality 3/5')).toBeVisible()
  await page.getByLabel('Daily goal (mL)').fill('500')
  await page.getByRole('button', { name: 'Save goal' }).click()
  await water.getByRole('button', { name: 'Save water' }).click()
  await water.getByRole('button', { name: 'Save water' }).click()
  await expect(page.getByText('Goal reached for today.')).toBeVisible()
  await water.getByRole('button', { name: 'Edit water', exact: false }).first().click()
  await water.getByLabel('Water amount').fill('100')
  await water.getByRole('button', { name: 'Update water' }).click()
  await expect(page.getByText('150 mL left toward your goal.')).toBeVisible()
  await exercise.getByLabel('Activity').fill('Walking')
  await exercise.getByLabel('Duration').fill('30')
  await exercise.getByRole('button', { name: 'Save exercise' }).click()
  await exercise.getByRole('button', { name: 'Edit exercise', exact: false }).click()
  await exercise.getByLabel('Duration').fill('45')
  await exercise.getByRole('button', { name: 'Update exercise' }).click()
  await page.reload()
  await navigate(page, 'Wellness')
  await expect(exercise.getByText('Walking · 45 minutes')).toBeVisible()
  await expect(sleep.getByText('8 hours · Quality 3/5')).toBeVisible()
  await expect(page.getByLabel('Daily goal (mL)')).toHaveValue('500')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  for (const kind of ['sleep', 'water', 'exercise']) {
    page.once('dialog', dialog => dialog.accept())
    await page.getByRole('button', { name: `Delete ${kind}`, exact: false }).first().click()
  }
  await expect(sleep.getByText('No sleep entries yet.')).toBeVisible()
  await expect(exercise.getByText('No exercise entries yet.')).toBeVisible()
})

test('validated imports, accurate date ranges, export and clear round trip', async ({ page }) => {
  await page.goto('/')
  const data = {
    moodEntries: [
      { id: 1, mood: 2, timestamp: '2024-01-15T20:00:00Z', note: 'First' },
      { id: 2, mood: 4, timestamp: '2024-01-15T21:00:00Z' },
      { id: 3, mood: 5, timestamp: '2024-01-16T20:00:00Z' },
    ],
    sleepEntries: [{ id: 's', date: '2024-01-15', hours: 7.5, quality: 4 }],
    waterEntries: [{ id: 'w', date: '2024-01-15', amount: 500 }],
    exerciseEntries: [{ id: 'e', date: '2024-01-15', activity: 'Walk', minutes: 30 }], waterGoal: 2500,
  }
  await importBackup(page, data)
  await expect(page.getByRole('status').last()).toHaveText('Backup imported successfully.')
  const before = await page.evaluate(() => localStorage.getItem('healthTrackingData'))
  await importBackup(page, { moodEntries: [{ id: 1, mood: 99, timestamp: 'bad' }] })
  await expect(page.getByRole('alert')).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('healthTrackingData'))).toBe(before)
  await navigate(page, 'Statistics')
  await page.getByLabel('Start date').fill('2024-01-15')
  await page.getByLabel('End date').fill('2024-01-16')
  await expect(page.getByText('3.67 / 5', { exact: true })).toBeVisible()
  await expect(page.getByText('7.50 hours', { exact: true })).toBeVisible()
  await expect(page.getByText('500 mL', { exact: true })).toBeVisible()
  await expect(page.getByText('30 minutes', { exact: true })).toBeVisible()
  await page.getByLabel('End date').fill('2024-01-15')
  await expect(page.getByText('3.00 / 5', { exact: true }).first()).toBeVisible()
  await page.getByLabel('Start date').fill('2024-01-17')
  await expect(page.getByRole('alert')).toContainText('Choose a start date')
  await navigate(page, 'Data Management')
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export to JSON File' }).click()
  const download = await downloadPromise
  const stream = await download.createReadStream()
  let backup = ''
  for await (const chunk of stream) backup += chunk
  expect(JSON.parse(backup)).toEqual(JSON.parse(before))
  page.once('dialog', dialog => dialog.accept())
  await page.getByRole('button', { name: 'Clear All Data' }).click()
  expect(JSON.parse(await page.evaluate(() => localStorage.getItem('healthTrackingData'))).moodEntries).toEqual([])
  await page.getByLabel('Choose JSON file').setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(backup) })
  page.once('dialog', dialog => dialog.accept())
  await page.getByRole('button', { name: 'Import Data', exact: true }).click()
  expect(await page.evaluate(() => localStorage.getItem('healthTrackingData'))).toBe(before)
})

test('storage failures are visible and corrupt storage is preserved on startup', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('healthTrackingData', '{broken'))
  await page.goto('/')
  await expect(page.getByRole('alert')).toContainText('Stored data could not be read')
  expect(await page.evaluate(() => localStorage.getItem('healthTrackingData'))).toBe('{broken')
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('Storage full', 'QuotaExceededError') } })
  await page.getByRole('button', { name: '4 Good', exact: true }).click()
  await page.getByRole('button', { name: 'Save how I feel' }).click()
  await expect(page.getByText('Storage full', { exact: true })).toBeVisible()
  await expect(page.getByText('No moods logged yet.', { exact: false })).toBeVisible()
})

test('long notes fit small screens and wellness page has readable layout', async ({ page }, testInfo) => {
  await page.goto('/')
  await page.getByRole('button', { name: '5 Excellent', exact: true }).click()
  await page.getByLabel('Journal note').fill('x'.repeat(2000))
  await page.getByRole('button', { name: 'Save how I feel' }).click()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await navigate(page, 'History')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await navigate(page, 'Wellness')
  await page.screenshot({ path: testInfo.outputPath('wellness.png'), fullPage: true })
})

test('optional file backup starts only on request and writes updated data', async ({ page }) => {
  await page.addInitScript(() => {
    window.backupWrites = []
    window.pickerCalls = 0
    window.showSaveFilePicker = async () => {
      window.pickerCalls++
      return { name: 'test-backup.json', createWritable: async () => ({
        write: async content => {
          if (window.failBackup) throw new Error('Permission revoked')
          window.backupWrites.push(JSON.parse(content))
        }, close: async () => {},
      }) }
    }
  })
  await page.goto('/')
  expect(await page.evaluate(() => window.pickerCalls)).toBe(0)
  await navigate(page, 'Data Management')
  await page.getByRole('button', { name: 'Set Up File Now' }).click()
  await expect(page.getByText('File: test-backup.json — saved')).toBeVisible()
  await navigate(page, 'Dashboard')
  await page.getByRole('button', { name: '4 Good', exact: true }).click()
  await page.getByRole('button', { name: 'Save how I feel' }).click()
  await expect.poll(() => page.evaluate(() => window.backupWrites.at(-1).moodEntries.length)).toBe(1)
  await page.evaluate(() => { window.failBackup = true })
  await page.getByRole('button', { name: '3 Neutral', exact: true }).click()
  await page.getByRole('button', { name: 'Save how I feel' }).click()
  await navigate(page, 'Data Management')
  await expect(page.getByRole('alert')).toContainText('File backup failed')
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('healthTrackingData')).moodEntries.length)).toBe(2)
})

test('better analytics charts, heatmap and correlation follow the selected range', async ({ page }, testInfo) => {
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/')
  await importBackup(page, {
    moodEntries: [1, 2, 3].map(value => ({ id: value, mood: value, timestamp: `2024-02-0${value}T20:00:00Z` })),
    sleepEntries: [1, 2, 3].map(value => ({ id: `s${value}`, date: `2024-02-0${value}`, hours: value + 5, quality: 3 })),
  })
  await navigate(page, 'Statistics')
  await page.getByLabel('Start date').fill('2024-02-01')
  await page.getByLabel('End date').fill('2024-02-29')
  await expect(page.getByText('Pearson correlation: 1.00', { exact: false })).toBeVisible()
  await expect(page.getByLabel('2024-02-01: Average mood 1.00 from 1 entries', { exact: true })).toBeVisible()
  await expect(page.getByLabel('2024-02-29: No entries', { exact: true })).toBeVisible()
  await page.getByLabel('Chart grouping').selectOption('monthly')
  await page.getByText('View matched days', { exact: true }).click()
  await expect(page.getByRole('columnheader', { name: 'Sleep hours' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.screenshot({ path: testInfo.outputPath('analytics.png'), fullPage: true })
  await page.getByLabel('End date').fill('2024-02-02')
  await expect(page.getByText('Correlation needs at least 3', { exact: false })).toBeVisible()
  await page.getByRole('button', { name: 'This year', exact: true }).click()
  await expect(page.getByText('No mood data to chart in this range.')).toBeVisible()
  expect(errors).toEqual([])
})

test('light and dark mode keep a browser choice separate from tracker data', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/')
  const card = page.getByRole('heading', { name: 'Mood Tracker', exact: true }).locator('..')
  await expect(page.locator('html')).not.toHaveClass(/dark/)
  const themeSwitch = page.getByRole('switch', { name: 'Dark mode', exact: true })
  await themeSwitch.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('html')).toHaveClass(/dark/)
  await expect(themeSwitch).toHaveAttribute('aria-checked', 'true')
  await expect.poll(() => card.evaluate(element => getComputedStyle(element).backgroundColor)).toBe('rgb(15, 23, 42)')
  expect(await page.evaluate(() => localStorage.getItem('wellnessTheme'))).toBe('dark')
  expect(await page.evaluate(() => localStorage.getItem('healthTrackingData') || '')).not.toContain('wellnessTheme')
  await page.reload()
  await expect(page.locator('html')).toHaveClass(/dark/)
  await themeSwitch.click()
  await expect.poll(() => card.evaluate(element => getComputedStyle(element).backgroundColor)).toBe('rgb(255, 255, 255)')
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.evaluate(() => localStorage.removeItem('wellnessTheme'))
  await page.reload()
  await expect(page.locator('html')).toHaveClass(/dark/)
  await page.getByRole('button', { name: 'Sign in / Create account', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Welcome back', exact: true })).toBeVisible()
  await expect(page.getByRole('switch', { name: 'Dark mode', exact: true })).toHaveAttribute('aria-checked', 'true')
})
