import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

// Smoke tests run against a built frontend with the backend relay stubbed,
// so they need no backend, no Freighter extension and no Testnet funds.
// Run them with `npm run test:e2e:smoke`.

const state = {
  demo: '10000000000',
  testnet: '0',
  entries: [],
  passkey: false,
  round: null,
  paused: false,
  walletEnabled: true,
  linkedWallet: null,
  transfers: [],
  deposit: null,
  withdrawal: null,
}

async function stubBackend(page: Page) {
  await page.route('**/api/casino*', (route) => route.fulfill({ json: { state } }))
}

async function expectNoBlockingViolations(page: Page) {
  // Entrance fades would otherwise make axe measure contrast at partial opacity.
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every(
        (animation) =>
          animation.playState !== 'running' ||
          !Number.isFinite(Number(animation.effect?.getComputedTiming().endTime)),
      ),
  )
  const { violations } = await new AxeBuilder({ page }).analyze()
  const blocking = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
  expect(blocking.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`)).toEqual([])
}

test.describe('smoke @smoke', () => {
  test.beforeEach(async ({ page }) => {
    await stubBackend(page)
  })

  test('lobby loads with the game catalog and the Testnet notice', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Game lobby' })).toBeVisible()
    await expect(page.getByRole('button', { name: '1000.00 XLM demo balance' })).toBeVisible()
    await expect(page.locator('.game-card')).toHaveCount(9)
    await expect(page.locator('footer').getByRole('note')).toContainText(
      'Testnet only, no real money.',
    )
  })

  test('wallet screen renders while Freighter is disconnected', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('banner').getByRole('button', { name: 'Wallet' }).click()
    const wallet = page.getByRole('dialog', { name: 'Stellar wallet' })
    await expect(wallet.getByRole('heading', { name: 'Wallet' })).toBeVisible()
    await expect(wallet.getByRole('note')).toContainText('Testnet only, no real money.')
    await expect(wallet.getByText('Demo balance')).toBeVisible()
    await expect(wallet.getByText('Testnet balance')).toBeVisible()
    await expect(wallet.getByRole('button', { name: 'Connect Freighter' })).toBeEnabled()
    // Nothing can be signed until a wallet is connected and eligibility is confirmed.
    await expect(wallet.getByRole('button', { name: 'Deposit Testnet XLM' })).toBeDisabled()
    await page.keyboard.press('Escape')
    await expect(wallet).toBeHidden()
  })

  test('lobby, wallet and a game table have no serious accessibility violations', async ({
    page,
  }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Game lobby' })).toBeVisible()
    await expectNoBlockingViolations(page)

    await page.getByRole('banner').getByRole('button', { name: 'Wallet' }).click()
    await expect(page.getByRole('dialog', { name: 'Stellar wallet' })).toBeVisible()
    await expectNoBlockingViolations(page)
    await page.keyboard.press('Escape')

    await page.getByRole('button', { name: /^Dice / }).click()
    await expect(page.getByRole('dialog', { name: 'Dice' })).toBeVisible()
    await expectNoBlockingViolations(page)
  })
})
