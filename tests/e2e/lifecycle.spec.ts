import { test, expect } from '@playwright/test'

test('script attributes, custom art, gated steps, retry and teardown', async ({ page }) => {
  await page.route('**/sdk.js', (r) =>
    r.fulfill({ path: 'packages/sdk/dist/agentify.min.js', contentType: 'text/javascript' }),
  )
  await page.route('**/auto', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<script src="/sdk.js" data-auto data-language="fa"></script><button data-agent="step">Ready</button>',
    }),
  )
  await page.goto('/auto')
  await expect(page.locator('.ui')).toHaveAttribute('dir', 'rtl')
  await page.evaluate(() => {
    const a = window.Agentify.init({
      language: 'en',
      mascot: { assets: { idle: '/rest.svg', thinking: '/busy.svg' } },
    })
    a.setState('thinking')
  })
  await expect(page.locator('.launch img')).toHaveAttribute('src', '/busy.svg')
  await page.evaluate(() => {
    const a = window.Agentify.init({ mascot: false })
    a.registerFlow({
      id: 'trial',
      title: 'Trial',
      steps: [
        { target: 'later', message: 'Read this', waitFor: 'next', timeout: 1200 },
        {
          target: 'step',
          message: 'Waiting for approval',
          complete: () => document.body.dataset.ready === 'yes',
        },
      ],
    })
    a.startFlow('trial')
  })
  const tip = page.locator('.tip')
  await expect(tip).toContainText('Let’s find the next step.')
  await tip.getByText('Retry').click()
  await page.evaluate(() =>
    document.body.insertAdjacentHTML('beforeend', '<button data-agent="later">Continue</button>'),
  )
  await tip.getByText('Next').click()
  await tip.getByText('Pause').click()
  await expect(page.locator('.ring')).toHaveCount(0)
  await tip.getByText('Resume').click()
  await expect(tip).toContainText('Waiting for approval')
  await page.getByText('Ready').click()
  await expect(tip).toBeVisible()
  await page.evaluate(() => (document.body.dataset.ready = 'yes'))
  await expect(tip).toHaveCount(0)
  expect(await page.evaluate(() => sessionStorage.getItem('agentify.step'))).toBeNull()
  await expect(page.locator('.launch')).toHaveText('?')
})
test('streamed explanations are plain text and cannot inject DOM', async ({ page }) => {
  await page.route('**/api/agent', (r) =>
    r.fulfill({ contentType: 'text/plain', body: '<img src=x onerror=alert()> Hello' }),
  )
  await page.goto('/')
  await page.locator('[data-agent=customize]').click()
  await page.locator('#server').check()
  await page.getByRole('button', { name: 'Close dialog' }).click()
  await page.locator('.launch').click()
  await page.locator('.chat input').fill('hello')
  await page.keyboard.press('Enter')
  await expect(page.locator('.log')).toContainText('<img src=x')
  await expect(page.locator('.log img')).toHaveCount(0)
})
