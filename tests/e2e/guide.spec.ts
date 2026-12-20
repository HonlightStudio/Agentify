import { test, expect, type Page } from '@playwright/test'
import type { Agentify } from '@agentify/sdk'
declare global {
  interface Window {
    Agentify: typeof Agentify
  }
}
const target = (page: Page, id: string) => page.locator('[data-agent="' + id + '"]')
async function fixture(page: Page) {
  await page.goto('/')
  await page.route('**/plain', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<style>button{display:none!important}</style><a data-agent="catalog" href="#items">Catalog</a><input type=password value="DO-NOT-SEND">',
    }),
  )
  await page.goto('/plain')
  await page.addScriptTag({ path: 'packages/sdk/dist/agentify.min.js' })
  await page.evaluate(() => window.Agentify.init({ endpoint: '/api/agent' }).open())
}
test('standalone, host isolation, real server, dynamic replacement and cleanup', async ({
  page,
}) => {
  await fixture(page)
  await expect(page.locator('.chat')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('.chat')).toHaveCount(0)
  const body = page.waitForRequest('**/api/agent')
  await page.evaluate(() => window.Agentify.init().ask('Catalog'))
  expect((await body).postData()).not.toContain('DO-NOT-SEND')
  await expect(page.locator('.tip')).toContainText('Catalog')
  await target(page, 'catalog').click()
  await page.evaluate(() => {
    const a = window.Agentify.init()
    a.registerFlow({ id: 'local', title: 'Local', steps: [{ target: 'catalog', message: 'Go' }] })
    a.startFlow('local')
  })
  await expect(page.locator('.tip')).toContainText('Go')
  await target(page, 'catalog').evaluate((el) => {
    el.outerHTML = '<a href="#done" data-agent="catalog">Updated</a>'
  })
  await expect
    .poll(() =>
      page.locator('.ring').evaluateAll((nodes) => nodes[0]?.getBoundingClientRect().width),
    )
    .toBeCloseTo((await target(page, 'catalog').boundingBox())!.width + 12, 0)
  await target(page, 'catalog').click()
  await expect(page.locator('.tip')).toHaveCount(0)
  await page.evaluate(() => window.Agentify.init().destroy())
  await expect(page.locator('[data-agentify]')).toHaveCount(0)
})
test('untrusted requests require registered schema and human confirmation', async ({ page }) => {
  await fixture(page)
  let id: unknown = 42
  await page.route('**/api/agent', (r) =>
    r.fulfill({
      json: { type: 'request_tool', name: 'preview', message: 'Open?', parameters: { id } },
    }),
  )
  await page.evaluate(() => {
    window.Agentify.init().registerTool<{ id: string }>({
      name: 'preview',
      description: 'Preview item',
      parameters: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] },
      execute: ({ id }) => {
        document.title = id
      },
    })
  })
  const ask = () => page.evaluate(() => window.Agentify.init().ask('show'))
  await ask()
  await expect(page.locator('.log')).toContainText('Request failed')
  id = 'Approved'
  await ask()
  await page.getByText('Cancel').click()
  await expect(page).not.toHaveTitle('Approved')
  await ask()
  await page.getByText('Confirm').click()
  await expect(page).toHaveTitle('Approved')
})
test('cross-page recovery and validated product submission', async ({ page }) => {
  await page.goto('/')
  await page.locator('[data-flow=create-product]').click()
  const tip = page.locator('.tip')
  await expect(tip).toContainText('Open Products')
  const product = target(page, 'products')
  expect((await page.locator('.ring').boundingBox())!.x).toBeCloseTo(
    (await product.boundingBox())!.x - 6,
    0,
  )
  await product.click()
  await expect(tip).toContainText('Choose New')
  await page.reload()
  await expect(tip).toContainText('Choose New')
  await target(page, 'orders').click()
  await expect(tip).toContainText('Open Products to continue.')
  await product.click()
  await expect(tip).toContainText('Choose New')
  await target(page, 'new-product').click()
  await expect(tip).toContainText('Name your product')
  await target(page, 'save-product').click()
  expect(
    await target(page, 'product-name').evaluate(
      (e) => (e as HTMLInputElement).validity.valueMissing,
    ),
  ).toBe(true)
  await target(page, 'product-name').fill('Pine desk')
  await page.keyboard.press('Tab')
  await expect(tip).toContainText('Enter a price')
  await target(page, 'price').fill('20')
  await page.keyboard.press('Tab')
  await expect(tip).toContainText('Save the product')
  await target(page, 'save-product').click()
  await expect(tip).toHaveCount(0)
  await expect(page.getByText('Pine desk')).toBeVisible()
})
test('mobile RTL, reduced motion, dark theme and modal', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 })
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
  await page.goto('/')
  await page.locator('[data-flow=open-modal]').click()
  await expect(page.locator('.tip')).toContainText('Click Invite')
  const box = (await page.locator('.tip').boundingBox())!
  expect(box.x + box.width).toBeLessThan(390)
  await target(page, 'invite').click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await fixture(page)
  await page.evaluate(() =>
    window.Agentify.init({ language: 'fa', mascot: 'boo' }).setState('success'),
  )
  await expect(page.locator('.dark[dir=rtl] .chat')).toBeVisible()
  await expect(page.locator('svg[data-preset=boo] .float')).toHaveCSS('animation-name', 'none')
})
test('find order continues from Customers without advancing or restarting', async ({ page }) => {
  await page.goto('/')
  await page.locator('[data-flow=find-order]').click()
  const tip = page.locator('.tip')
  await expect(tip).toContainText('Open Orders')
  await target(page, 'orders').click()
  await expect(tip).toContainText('Search for 1048')
  await target(page, 'customers').click()
  await expect(tip).toContainText('Open Orders to continue.')
  await expect(tip).toContainText('2 / 3')
  await expect(tip.getByText('Retry')).toHaveCount(0)
  await page.reload()
  await expect(tip).toContainText('Open Orders to continue.')
  const orders = target(page, 'orders')
  expect((await page.locator('.ring').boundingBox())!.y).toBeCloseTo(
    (await orders.boundingBox())!.y - 6,
    0,
  )
  await target(page, 'products').click()
  await expect(tip).toContainText('Open Orders to continue.')
  await orders.click()
  await expect(tip).toContainText('Search for 1048')
  await expect(tip).toContainText('2 / 3')
})

test('editor guide uses intermediate links without replaying form events', async ({ page }) => {
  await page.goto('/')
  await page.locator('[data-flow=create-product]').click()
  const tip = page.locator('.tip')
  await expect(tip).toContainText('Open Products')
  await target(page, 'products').click()
  await expect(tip).toContainText('Choose New')
  await target(page, 'new-product').click()
  await expect(tip).toContainText('Name your product')
  await target(page, 'customers').click()
  await expect(tip).toContainText('Open Products to continue.')
  await target(page, 'products').click()
  await expect(tip).toContainText(/Open New product to continue/i)
  await target(page, 'new-product').click()
  await expect(tip).toContainText('Name your product')
  await expect(tip).toContainText('3 / 5')
})
