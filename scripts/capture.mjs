import { chromium, expect } from '@playwright/test'
import { mkdirSync, writeFileSync, copyFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
for (const folder of ['branding', 'mascots', 'screenshots', 'demos'])
  mkdirSync('assets/' + folder, { recursive: true })
mkdirSync('.local/frames', { recursive: true })
mkdirSync('apps/docs/public', { recursive: true })
const browser = await chromium.launch({ channel: process.env.AGENTIFY_CHROMIUM_CHANNEL })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 840 } })
  await page.goto('http://localhost:5173/')
  const shot = async (name) =>
    page.screenshot({ path: 'assets/screenshots/' + name + '.png', animations: 'disabled' })
  const button = (id) => page.locator('[data-agent="' + id + '"]')
  await page.locator('.launch').waitFor()
  await shot('store')
  await page.locator('.launch').click()
  await shot('chat')
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 1320, height: 960 })
  await button('customize').click()
  await page.locator('[data-choice=boo]').waitFor()
  await shot('customize')
  await page.getByRole('button', { name: 'Close dialog' }).click()
  await page.setViewportSize({ width: 1160, height: 760 })
  let frame = 0
  async function record(count) {
    for (let i = 0; i < count; i++) {
      await page.waitForTimeout(115)
      await page.screenshot({ path: '.local/frames/' + String(frame++).padStart(3, '0') + '.png' })
    }
  }
  const tip = page.locator('.tip')
  await record(5)
  await page.locator('[data-flow=create-product]').click()
  await expect(tip).toContainText('Open Products')
  await record(10)
  await shot('guide')
  await button('products').click()
  await expect(tip).toContainText('Choose New')
  await record(9)
  await button('new-product').click()
  await expect(tip).toContainText('Name your product')
  await record(6)
  for (const [id, value] of [
    ['product-name', 'Pine desk'],
    ['price', '240'],
  ]) {
    for (const key of value) {
      await button(id).pressSequentially(key)
      await record(1)
    }
    await page.keyboard.press('Tab')
    await record(8)
  }
  await button('save-product').click()
  await expect(page.getByText('Pine desk')).toBeVisible()
  await record(12)
  execFileSync('python', ['scripts/gif.py', String(frame)])
  await page.goto('about:blank')
  await page.addScriptTag({ path: 'packages/sdk/dist/agentify.min.js' })
  const names = ['mimo', 'mochi', 'boo', 'orbit']
  const icons = []
  for (const name of names) {
    const svg = await page.evaluate(async (m) => {
      window.Agentify.init({ mascot: m }).setState('idle')
      await new Promise(requestAnimationFrame)
      return document.querySelector('[data-agentify]').shadowRoot.querySelector('svg').outerHTML
    }, name)
    icons.push(svg)
    writeFileSync(
      'assets/mascots/' + name + '.svg',
      svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '),
    )
  }
  await page.evaluate(() => window.Agentify.init().destroy())
  const icon = icons[0]
  for (const path of [
    'assets/branding/icon.svg',
    'assets/branding/favicon.svg',
    'apps/docs/public/icon.svg',
    'apps/playground/public/mark.svg',
  ])
    copyFileSync('assets/mascots/mimo.svg', path)
  for (const variant of ['logo', 'light', 'dark'])
    writeFileSync(
      'assets/branding/' + variant + '.svg',
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 322 100">${icon.replace('<svg ', '<svg width="100" ')}<text x="106" y="69" font-family="Arial,sans-serif" font-weight="700" font-size="54" letter-spacing="-2" fill="${variant === 'dark' ? '#ffffff' : '#20294a'}">Agentify</text></svg>`,
    )
  async function art(name, height, html) {
    await page.setViewportSize({ width: 1280, height })
    await page.setContent(
      `<style>body{margin:0;background:#f3f3ff;color:#20294a;font:600 32px Arial;display:flex;align-items:center;justify-content:center;height:100vh;gap:64px}svg{display:block;width:182px}div{text-align:center;text-transform:capitalize}h1{font-size:120px;letter-spacing:-7px;margin:0 0 20px}</style>${html}`,
    )
    await page.screenshot({ path: 'assets/branding/' + name + '.png' })
  }
  await art('gallery', 310, icons.map((icon, i) => '<div>' + icon + names[i] + '</div>').join(''))
  await art(
    'social',
    640,
    `<section><h1>Agentify</h1>Interactive guidance for the web</section>${icon.replace('<svg ', '<svg style="width:390px" ')}`,
  )
  copyFileSync('assets/branding/gallery.png', 'apps/docs/public/gallery.png')
  copyFileSync('assets/screenshots/guide.png', 'apps/docs/public/guide.png')
} finally {
  await browser.close()
}
