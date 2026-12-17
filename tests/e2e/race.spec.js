import { expect, test } from '@playwright/test'

for (const mobile of [false, true]) {
  test(`live race tracks real loads, shipments, and restarts on ${mobile ? 'mobile with reduced motion' : 'desktop'}`, async ({ page }, testInfo) => {
    await page.setViewportSize(mobile ? { width: 390, height: 844 } : { width: 1440, height: 1200 })
    if (mobile) await page.emulateMedia({ reducedMotion: 'reduce' })
    // Exercise the seasonal theme as well as the standard race palette.
    await page.clock.setFixedTime(new Date(2026, 11, 17, 12))
    const response = await page.request.post('/api/teams', { data: { name: 'Racer', teamName: `Race ${mobile ? 'Mobile' : 'Desktop'}` } })
    expect(response.ok()).toBe(true)
    const { team, session: { playerId } } = await response.json()
    const endpoint = `/api/teams/${team.code}`
    const start = await page.request.post(`${endpoint}/start`, { data: { playerId, totalCarriages: 2, parcelsPerCarriage: 1, lineCount: 1 } })
    expect(start.ok()).toBe(true)
    const { team: started } = await start.json()

    await page.goto('/admin')
    await page.getByRole('link', { name: 'Live race' }).click()
    await expect(page).toHaveURL(/\/race$/)
    await page.getByLabel('Password').fill('TheConductorIsHere')
    await page.getByRole('button', { name: 'Enter', exact: true }).click()
    const lane = page.getByTestId(`race-team-${team.code}`)
    const progress = lane.getByRole('progressbar')
    const car = lane.locator('.race-car-position')
    await expect(progress).toHaveAttribute('aria-valuenow', '0')
    const before = await car.boundingBox()
    const graph = page.getByTestId(`race-graph-${team.code}`)
    const pathBefore = await graph.getAttribute('d')
    const line = started.game.lines[0]
    for (let index = 0; index < line.carriages.length; index += 1) {
      const loaded = await page.request.post(`${endpoint}/load`, { data: {
        playerId, lineId: line.id, carriageId: line.carriages[index].id, parcelId: line.parcelPool[index],
      } })
      expect(loaded.ok()).toBe(true)
      await expect(progress).toHaveAttribute('aria-valuenow', String((index + 1) * 50))
    }
    await expect.poll(async () => (await car.boundingBox()).x).toBeGreaterThan(before.x + 40)
    await expect(car).toHaveCSS('transition-duration', mobile ? '0s' : '0.9s')

    const shipped = await page.request.post(`${endpoint}/play`, { data: { playerId, lineId: line.id } })
    expect(shipped.ok()).toBe(true)
    await expect(page.getByTestId(`race-score-${team.code}`)).toHaveText('2')
    await expect(lane).toContainText('completed')
    await expect(progress).toHaveAttribute('aria-valuenow', '100')
    await expect(graph).not.toHaveAttribute('d', pathBefore)
    await expect(page.getByRole('img', { name: /All teams: shipped parcel/ })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    const viewportWidth = page.viewportSize().width
    for (const element of [lane, car, lane.locator('.race-score'), page.getByRole('heading', { name: 'Score timeline' })]) {
      const box = await element.boundingBox()
      expect(box.x).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width).toBeLessThanOrEqual(viewportWidth)
    }
    await expect(lane.getByRole('heading')).toHaveCSS('color', 'rgb(228, 236, 247)')
    await page.waitForTimeout(1000)
    await page.screenshot({ path: testInfo.outputPath('live-race.png'), fullPage: true })

    const restarted = await page.request.post(`${endpoint}/restart`, { data: { playerId } })
    expect(restarted.ok()).toBe(true)
    await expect(progress).toHaveAttribute('aria-valuenow', '0')
    await expect(page.getByTestId(`race-score-${team.code}`)).toHaveText('0')
  })
}
