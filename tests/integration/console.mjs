import { chromium, expect } from '@playwright/test'
import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { setTimeout as delay } from 'node:timers/promises'
import { createServer } from 'node:net'
async function port() {
  const s = createServer().listen(0, '127.0.0.1')
  await once(s, 'listening')
  const result = s.address().port
  s.close()
  return result
}
const api = 'http://127.0.0.1:' + (await port()),
  uiPort = await port(),
  ui = 'http://127.0.0.1:' + uiPort
const key = randomBytes(32).toString('base64url'),
  secret = randomBytes(32).toString('hex')
const headers = { Authorization: 'Bearer ' + key }
const service = spawn(
  'dotnet',
  ['server/src/Agentify.Server/bin/Debug/net10.0/Agentify.Server.dll', '--urls', api],
  {
    env: {
      ...process.env,
      AGENTIFY_CONSOLE_PORT: String(uiPort),
      AGENTIFY_CONSOLE_TOKEN: key,
      AGENTIFY_AI_API_KEY: secret,
      AGENTIFY_AI_MODEL: '',
      AGENTIFY_AI_PROVIDER: 'demo',
      AGENTIFY_MANIFEST: '',
      AGENTIFY_ALLOWED_ORIGINS: 'http://localhost:5173',
      Agent__RequestsPerMinute: '30',
      Agent__TimeoutSeconds: '25',
      Agent__ContextChars: '16000',
    },
    stdio: 'inherit',
  },
)
let browser
try {
  for (let i = 0; i < 100; i++) {
    if (service.exitCode !== null) throw Error('Server stopped')
    try {
      if ((await fetch(api + '/health')).ok) break
    } catch {}
    await delay(120)
  }
  const state = ui + '/api/state'
  assert.equal((await fetch(api + '/api/state')).status, 404)
  assert.equal((await fetch(state)).status, 401)
  assert.equal(
    (await fetch(state, { headers: { ...headers, Origin: 'https://example.invalid' } })).status,
    403,
  )
  assert.equal((await fetch(ui)).headers.get('cache-control'), 'no-store')
  const save = (edit) =>
    fetch(ui + '/api/settings', {
      method: 'PUT',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ revision: 0, timeoutSeconds: 15, contextChars: 2000, ...edit }),
    })
  assert.equal((await save({ timeoutSeconds: 0 })).status, 400)
  assert.equal((await save({ provider: 'changed' })).status, 400)
  const payload = {
    message: 'Private synthetic text',
    language: 'en',
    route: '/private-test',
    elements: [],
    tools: [],
    status: 'idle',
    flows: [],
    history: [],
  }
  for (let i = 0; i < 16; i++) {
    const query =
      i % 4 === 1
        ? { ...payload, elements: [{ id: 'p', role: 'link', enabled: true, name: 'Synthetic' }] }
        : i % 4 === 2
          ? { ...payload, flows: [{ id: 'trial', title: 'Synthetic' }] }
          : payload
    const result = await fetch(api + '/api/agent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(i % 6 ? query : {}),
    })
    assert.equal(result.status, i % 6 ? 200 : 400)
  }
  const body = await (await fetch(state, { headers })).text()
  for (const value of [secret, key, payload.message, payload.route])
    assert(!body.includes(value), 'private content in console')
  assert.equal(JSON.parse(body).events.length, 16)
  browser = await chromium.launch()
  const page = await browser.newPage({
    viewport: { width: 1360, height: 940 },
    colorScheme: 'light',
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error' && !e.text().includes('401')) errors.push(e.text())
  })
  await page.goto(ui)
  const click = (id) => page.locator('#' + id).click()
  const login = async (value) => {
    await page.fill('#key', value)
    await page.locator('#login button').click()
  }
  await login('wrong')
  await expect(page.locator('#notice')).toBeVisible()
  await login(key)
  await expect(page.locator('#stats')).toContainText('81.3%')
  await expect(page.locator('#rows tr')).toHaveCount(5)
  if (process.env.CAPTURE_CONSOLE)
    await page.screenshot({ path: 'assets/screenshots/console-fa.png' })
  await click('lang')
  await expect(page.locator('#title')).toHaveText('Overview')
  if (process.env.CAPTURE_CONSOLE) await page.screenshot({ path: 'assets/screenshots/console.png' })
  await click('more')
  await click('next')
  await expect(page.locator('#rows tr')).toHaveCount(4)
  await page.selectOption('#status', 'failed')
  await expect(page.locator('#rows tr')).toHaveCount(3)
  const download = page.waitForEvent('download')
  await click('download')
  const exportFile = await download
  assert.equal(JSON.parse(await readFile(await exportFile.path(), 'utf8')).events.length, 3)
  await page.click('[data-tab=settings]')
  await page.fill('#timeout', '12')
  await click('save')
  await expect(page.locator('#notice')).toContainText('Limits updated')
  assert.equal((await save({})).status, 409)
  const updated = await (await fetch(state, { headers })).json()
  assert.equal(updated.timeoutSeconds, 12)
  assert.equal(updated.events[0].kind, 'settings')
  await page.setViewportSize({ width: 375, height: 812 })
  await click('lang')
  if (process.env.CAPTURE_CONSOLE)
    await page.screenshot({ path: '.local/console-mobile.png', fullPage: true })
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await click('lock')
  await expect(page.locator('#login')).toBeVisible()
  assert(await page.evaluate(() => !localStorage.length && !sessionStorage.length))
  assert.deepEqual(errors, [])
  for (let i = 0; i < 12; i++) await fetch(state)
  assert.equal((await fetch(state)).status, 429)
  assert.equal((await fetch(state, { headers })).status, 200)
  console.log('Console security, reports, settings, exports, RTL and mobile checks passed')
} finally {
  await browser?.close()
  if (service.exitCode === null) {
    const exited = once(service, 'exit')
    service.kill()
    await exited
  }
}
